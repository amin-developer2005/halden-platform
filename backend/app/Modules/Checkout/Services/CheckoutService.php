<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Services;

use App\Models\Order;
use App\Modules\Cart\Contracts\CartRepositoryInterface;
use App\Modules\Cart\Data\CartContext;
use App\Modules\Cart\Exceptions\EmptyCartException;
use App\Modules\Cart\Exceptions\InsufficientStockException;
use App\Modules\Cart\Services\CartService;
use App\Modules\Catalog\Contracts\ProductRepositoryInterface;
use App\Modules\Checkout\Contracts\OrderRepositoryInterface;
use App\Modules\Checkout\Data\CheckoutSession;
use App\Modules\Checkout\Data\CustomerData;
use App\Modules\Checkout\Exceptions\PaymentDeclinedException;
use App\Modules\Checkout\Exceptions\StaleCheckoutException;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\Data\PaymentDetails;
use App\Modules\Payments\Data\PaymentIntent;
use App\Modules\Payments\Exceptions\UnsupportedPaymentMethodException;
use App\Modules\Payments\PaymentGatewayManager;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Orchestrates the three demo checkout steps:
 *   prepare -> payment intent -> confirm order.
 *
 * Business rules (stock, totals, cart ownership) are delegated to CartService
 * and the repositories; this class coordinates transactions and payments.
 */
final class CheckoutService
{
    public function __construct(
        private readonly CartService $cart,
        private readonly CartRepositoryInterface $cartRepository,
        private readonly ProductRepositoryInterface $products,
        private readonly OrderRepositoryInterface $orders,
        private readonly PaymentGatewayManager $gateways,
    ) {
    }

    /** Step 1: validate the cart and freeze a priced snapshot. */
    public function prepare(CartContext $context, CustomerData $customer, string $method): CheckoutSession
    {
        $snapshot = $this->cart->snapshot($context);

        if ($snapshot->itemCount === 0) {
            throw new EmptyCartException();
        }

        $this->cart->assertAvailable($context->cart);

        $gateway = $this->gateways->driver();

        if (! $gateway->supports($method)) {
            throw new UnsupportedPaymentMethodException($method, $gateway->name());
        }

        $session = new CheckoutSession(
            id: 'co_'.Str::lower(Str::random(18)),
            cartKey: $context->ownerKey(),
            customer: $customer,
            snapshot: $snapshot,
            paymentMethod: $method,
            expiresAt: Date::now()->addMinutes(30)->toImmutable(),
        );

        $this->store($session);

        return $session;
    }

    /** Step 2: ask the configured gateway for a payment intent. */
    public function createIntent(string $checkoutId, CartContext $context): PaymentIntent
    {
        $session = $this->session($checkoutId, $context);
        $gateway = $this->gateways->driver();

        $intent = $gateway->createIntent(new PaymentDetails(
            amount: $session->snapshot->subtotal,
            checkoutId: $session->id,
            customerName: $session->customer->name,
            customerEmail: $session->customer->email,
            method: $session->paymentMethod,
        ));

        $this->store($session->withIntent($intent));

        return $intent;
    }

    /**
     * Step 3: final revalidation, simulated capture, order persistence and
     * cart clearing all happen in one transaction.
     */
    public function placeOrder(string $checkoutId, string $intentId, CartContext $context): Order
    {
        $session = $this->session($checkoutId, $context);

        if ($session->intent === null || ! hash_equals($session->intent->id, $intentId)) {
            throw new StaleCheckoutException('payment intent mismatch');
        }

        return DB::transaction(function () use ($session, $context): Order {
            $cart = $this->cartRepository->lock($context->cart->id) ?? $context->cart;
            $freshContext = new CartContext($cart, $context->token, $context->merged);
            $current = $this->cart->snapshot($freshContext);

            if ($current->itemCount === 0) {
                throw new EmptyCartException();
            }

            if (! $current->sameLines($session->snapshot)) {
                throw new StaleCheckoutException('the cart changed after checkout was prepared');
            }

            $productIds = array_map(
                static fn (array $item): int => $item['product_id'],
                $session->snapshot->items,
            );
            $lockedProducts = $this->products->findByIdsForUpdate($productIds);

            foreach ($session->snapshot->items as $item) {
                $product = $lockedProducts->get($item['product_id']);

                if ($product === null || ! $product->is_active || $product->stock < $item['quantity']) {
                    throw new InsufficientStockException(
                        (string) $item['name'],
                        (int) $item['quantity'],
                        $product?->stock ?? 0,
                    );
                }
            }

            $gateway = $this->gateways->driver();
            $payment = $gateway->capture($session->intent);

            if (! $payment->isSuccessful()) {
                throw new PaymentDeclinedException(
                    $payment->failureReason ?? 'The payment was declined.',
                    $payment->gateway,
                );
            }

            // Guarded decrement is a second line of defence against races.
            foreach ($session->snapshot->items as $item) {
                $product = $lockedProducts->get($item['product_id']);

                if (! $this->products->decreaseStock($product, (int) $item['quantity'])) {
                    throw new InsufficientStockException((string) $item['name'], (int) $item['quantity'], $product->stock);
                }
            }

            $order = $this->orders->create(
                $session,
                $payment,
                $cart->user_id !== null ? (int) $cart->user_id : null,
            );

            $this->cart->clear($freshContext);
            Cache::forget($this->cacheKey($session->id));

            return $order->load('items');
        });
    }

    /** Exposed for controllers/tests that need the interface type. */
    public function gateway(): PaymentGatewayInterface
    {
        return $this->gateways->driver();
    }

    private function session(string $checkoutId, CartContext $context): CheckoutSession
    {
        $key = $this->cacheKey($checkoutId);
        $data = Cache::get($key);

        if (! is_array($data)) {
            Cache::forget($key);

            throw new StaleCheckoutException('the checkout has expired');
        }

        // Plain-array rehydration works with every cache driver, including
        // the file store when serializable_classes is disabled.
        try {
            $session = CheckoutSession::fromCacheArray($data);
        } catch (\Throwable) {
            Cache::forget($key);

            throw new StaleCheckoutException('the checkout has expired');
        }

        if ($session->expiresAt <= Date::now()) {
            Cache::forget($key);

            throw new StaleCheckoutException('the checkout has expired');
        }

        if (! hash_equals($session->cartKey, $context->ownerKey())) {
            throw new StaleCheckoutException('it belongs to a different cart');
        }

        return $session;
    }

    private function store(CheckoutSession $session): void
    {
        Cache::put($this->cacheKey($session->id), $session->toCacheArray(), $session->expiresAt);
    }

    private function cacheKey(string $checkoutId): string
    {
        return 'checkout:'.$checkoutId;
    }
}
