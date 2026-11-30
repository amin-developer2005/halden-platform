<?php

declare(strict_types=1);

namespace App\Modules\Cart\Services;

use App\Models\Cart;
use App\Modules\Cart\Contracts\CartRepositoryInterface;
use App\Modules\Cart\Data\CartContext;
use App\Modules\Cart\Data\CartSnapshot;
use App\Modules\Cart\Exceptions\CartItemNotFoundException;
use App\Modules\Cart\Exceptions\CurrencyMismatchException;
use App\Modules\Cart\Exceptions\EmptyCartException;
use App\Modules\Cart\Exceptions\InsufficientStockException;
use App\Modules\Catalog\Contracts\ProductRepositoryInterface;
use App\Modules\Catalog\Exceptions\ProductNotFoundException;
use App\Modules\Shared\Money;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * All cart rules live here: identity resolution, guest -> user merging,
 * stock validation and money totals. Controllers never touch Eloquent.
 */
final class CartService
{
    public function __construct(
        private readonly CartRepositoryInterface $carts,
        private readonly ProductRepositoryInterface $products,
    ) {
    }

    /**
     * Resolve the current cart. An authenticated request that still carries a
     * guest token adopts that guest's lines, then the guest cart is removed.
     */
    public function resolve(?Authenticatable $user, ?string $guestToken): CartContext
    {
        $currency = (string) config('payments.currency', 'USD');
        $guestToken = $guestToken !== '' ? $guestToken : null;

        if ($user !== null) {
            $userId = (int) $user->getAuthIdentifier();
            $cart = $this->carts->findByUser($userId) ?? $this->carts->createForUser($userId, $currency);
            $merged = false;

            if ($guestToken !== null) {
                $guestCart = $this->carts->findByToken($guestToken);

                if ($guestCart !== null && $guestCart->expires_at?->isPast()) {
                    $this->carts->delete($guestCart);
                    $guestCart = null;
                }

                if ($guestCart !== null && $guestCart->id !== $cart->id) {
                    DB::transaction(function () use ($guestCart, $cart, &$merged): void {
                        $locked = $this->carts->lock($cart->id) ?? $cart;

                        foreach ($guestCart->items as $guestItem) {
                            $product = $this->products->findByIdForUpdate($guestItem->product_id);

                            if ($product === null || $product->currency !== $locked->currency) {
                                continue;
                            }

                            $existing = $locked->items->firstWhere('product_id', $product->id);
                            $wanted = ($existing?->quantity ?? 0) + $guestItem->quantity;
                            $allowed = min($wanted, $product->stock);

                            if ($allowed <= 0) {
                                continue;
                            }

                            if ($existing !== null) {
                                $existing->quantity = $allowed;
                                $existing->save();
                            } else {
                                $this->carts->addItem($locked, $product, $allowed);
                            }
                        }

                        $this->carts->delete($guestCart);
                        $merged = true;
                    });
                }
            }

            $cart->refresh();

            return new CartContext($cart, null, $merged);
        }

        $cart = $guestToken !== null ? $this->carts->findByToken($guestToken) : null;

        if ($cart !== null && $cart->expires_at?->isPast()) {
            $this->carts->delete($cart);
            $cart = null;
        }

        $cart ??= $this->carts->createForGuest(
            Str::random(64),
            $currency,
            (int) config('cart.guest_ttl_days', 30),
        );

        return new CartContext($cart, $cart->guest_token, false);
    }

    public function add(CartContext $context, string $slug, int $quantity): CartSnapshot
    {
        return DB::transaction(function () use ($context, $slug, $quantity): CartSnapshot {
            $cart = $this->carts->lock($context->cart->id) ?? $context->cart;
            $product = $this->products->findBySlugForUpdate($slug);

            if ($product === null) {
                throw new ProductNotFoundException($slug);
            }

            if ($product->currency !== $cart->currency) {
                throw new CurrencyMismatchException($cart->currency, $product->currency, $slug);
            }

            $alreadyInCart = $cart->items->firstWhere('product_id', $product->id)?->quantity ?? 0;
            $requested = $alreadyInCart + $quantity;

            if ($requested > $product->stock) {
                throw new InsufficientStockException($product->name, $requested, $product->stock);
            }

            $this->carts->addItem($cart, $product, $quantity);

            return $this->snapshot(new CartContext($cart, $context->token, $context->merged));
        });
    }

    public function updateQuantity(CartContext $context, int $itemId, int $quantity): CartSnapshot
    {
        return DB::transaction(function () use ($context, $itemId, $quantity): CartSnapshot {
            $cart = $this->carts->lock($context->cart->id) ?? $context->cart;
            $item = $this->carts->findItem($cart->id, $itemId);

            if ($item === null) {
                throw new CartItemNotFoundException();
            }

            if ($quantity === 0) {
                $this->carts->deleteItem($item);
            } else {
                $product = $this->products->findByIdForUpdate($item->product_id);

                if ($product === null) {
                    throw new ProductNotFoundException((string) $item->product_id);
                }

                if ($product->currency !== $cart->currency) {
                    throw new CurrencyMismatchException($cart->currency, $product->currency, $product->slug);
                }

                if ($quantity > $product->stock) {
                    throw new InsufficientStockException($product->name, $quantity, $product->stock);
                }

                $this->carts->setItemQuantity($item, $quantity);
            }

            return $this->snapshot(new CartContext($cart->fresh(), $context->token, $context->merged));
        });
    }

    public function remove(CartContext $context, int $itemId): CartSnapshot
    {
        return DB::transaction(function () use ($context, $itemId): CartSnapshot {
            $cart = $this->carts->lock($context->cart->id) ?? $context->cart;
            $item = $this->carts->findItem($cart->id, $itemId);

            if ($item === null) {
                throw new CartItemNotFoundException();
            }

            $this->carts->deleteItem($item);

            return $this->snapshot(new CartContext($cart->fresh(), $context->token, $context->merged));
        });
    }

    public function snapshot(CartContext $context): CartSnapshot
    {
        // Force a refresh: a freshly inserted/removed line may predate the
        // in-memory relation loaded earlier in the same request.
        $cart = $context->cart->load('items.product');
        $subtotal = Money::zero($cart->currency);
        $items = [];
        $itemCount = 0;

        foreach ($cart->items as $item) {
            $product = $item->product;

            if ($product === null) {
                continue;
            }

            // A product currency changed after the line was added must fail
            // loudly, never mix currencies inside one subtotal.
            if ($item->currency !== $cart->currency || $product->currency !== $cart->currency) {
                throw new CurrencyMismatchException($cart->currency, $item->currency, $product->slug);
            }

            $lineTotal = $item->lineTotal();
            $subtotal = $subtotal->add($lineTotal);
            $itemCount += $item->quantity;

            $items[] = [
                'id' => $item->id,
                'product_id' => $product->id,
                'sku' => $product->sku,
                'slug' => $product->slug,
                'name' => $product->name,
                'finish' => $product->finish,
                'image_path' => $product->image_path,
                'unit_price' => $item->unitPrice()->toArray(),
                'quantity' => $item->quantity,
                'line_total' => $lineTotal->toArray(),
                'in_stock' => $product->is_active && $product->stock >= $item->quantity,
            ];
        }

        return new CartSnapshot(
            items: $items,
            subtotal: $subtotal,
            itemCount: $itemCount,
            cartToken: $context->token,
            ownerType: $context->isGuest() ? 'guest' : 'user',
        );
    }

    /** Re-check every line immediately before payment or order creation. */
    public function assertAvailable(Cart $cart): void
    {
        foreach ($cart->load('items.product')->items as $item) {
            $product = $item->product;

            if ($product === null) {
                throw new ProductNotFoundException((string) $item->product_id);
            }

            if ($item->currency !== $cart->currency || $product->currency !== $cart->currency) {
                throw new CurrencyMismatchException($cart->currency, $item->currency, $product->slug);
            }

            if (! $product->is_active || $product->stock < $item->quantity) {
                throw new InsufficientStockException($product->name, $item->quantity, $product->stock);
            }
        }
    }

    public function clear(CartContext $context): void
    {
        $this->carts->clearItems($context->cart);
    }
}
