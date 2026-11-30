<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\ResolvesCart;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreatePaymentIntentRequest;
use App\Http\Requests\PlaceOrderRequest;
use App\Http\Requests\PrepareCheckoutRequest;
use App\Http\Responses\ApiResponse;
use App\Modules\Cart\Services\CartService;
use App\Modules\Checkout\Data\CustomerData;
use App\Modules\Checkout\Data\OrderData;
use App\Modules\Checkout\Services\CheckoutService;
use Illuminate\Http\JsonResponse;

final class CheckoutController extends Controller
{
    use ResolvesCart;

    /** Step 1 of the demo flow: validate and price the cart. */
    public function prepare(PrepareCheckoutRequest $request, CartService $cartService, CheckoutService $checkout): JsonResponse
    {
        $context = $this->resolveCart($request, $cartService);
        $validated = $request->validated();

        $session = $checkout->prepare(
            $context,
            CustomerData::fromArray($validated),
            (string) $validated['payment_method'],
        );

        return $this->withCart(
            ApiResponse::success($session->toArray(), [
                'next_step' => 'POST /checkout/payment-intent with checkout_id',
            ]),
            $context,
        );
    }

    /** Step 2: create a payment intent through the configured driver. */
    public function paymentIntent(
        CreatePaymentIntentRequest $request,
        CartService $cartService,
        CheckoutService $checkout,
    ): JsonResponse {
        $context = $this->resolveCart($request, $cartService);
        $intent = $checkout->createIntent((string) $request->validated('checkout_id'), $context);

        return $this->withCart(
            ApiResponse::success($intent->toArray(), [
                'next_step' => 'POST /checkout with checkout_id and payment_intent_id',
            ]),
            $context,
        );
    }

    /** Step 3: confirm the simulated payment and place the order. */
    public function store(PlaceOrderRequest $request, CartService $cartService, CheckoutService $checkout): JsonResponse
    {
        $context = $this->resolveCart($request, $cartService);
        $validated = $request->validated();

        $order = $checkout->placeOrder(
            (string) $validated['checkout_id'],
            (string) $validated['payment_intent_id'],
            $context,
        );

        return $this->withCart(
            ApiResponse::success(OrderData::fromModel($order)->toArray(), [
                'message' => 'Order confirmed. This is a simulated payment; no real transaction occurred.',
            ]),
            $context,
        );
    }
}
