<?php

declare(strict_types=1);

namespace App\Modules\Cart\Repositories;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Modules\Cart\Contracts\CartRepositoryInterface;
use Illuminate\Support\Facades\Date;

final class EloquentCartRepository implements CartRepositoryInterface
{
    public function findByUser(int $userId): ?Cart
    {
        return Cart::query()->where('user_id', $userId)->first();
    }

    public function findByToken(string $token): ?Cart
    {
        return Cart::query()->where('guest_token', $token)->first();
    }

    public function createForUser(int $userId, string $currency): Cart
    {
        return Cart::create([
            'user_id' => $userId,
            'currency' => $currency,
        ]);
    }

    public function createForGuest(string $token, string $currency, int $ttlDays): Cart
    {
        return Cart::create([
            'guest_token' => $token,
            'currency' => $currency,
            'expires_at' => Date::now()->addDays($ttlDays),
        ]);
    }

    public function lock(int $cartId): ?Cart
    {
        return Cart::query()->whereKey($cartId)->lockForUpdate()->first();
    }

    public function findItem(int $cartId, int $itemId): ?CartItem
    {
        return CartItem::query()
            ->whereKey($itemId)
            ->where('cart_id', $cartId)
            ->first();
    }

    public function addItem(Cart $cart, Product $product, int $quantity): CartItem
    {
        $item = CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('product_id', $product->id)
            ->first();

        if ($item !== null) {
            $item->quantity += $quantity;
            $item->save();

            return $item;
        }

        return CartItem::create([
            'cart_id' => $cart->id,
            'product_id' => $product->id,
            'quantity' => $quantity,
            'unit_price_minor' => $product->price_minor,
            'currency' => $cart->currency,
        ]);
    }

    public function setItemQuantity(CartItem $item, int $quantity): void
    {
        $item->quantity = $quantity;
        $item->save();
    }

    public function deleteItem(CartItem $item): void
    {
        $item->delete();
    }

    public function clearItems(Cart $cart): void
    {
        $cart->items()->delete();
    }

    public function delete(Cart $cart): void
    {
        $cart->delete();
    }
}
