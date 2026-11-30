<?php

declare(strict_types=1);

namespace App\Http\Controllers\Concerns;

use App\Modules\Cart\Data\CartContext;
use App\Modules\Cart\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

trait ResolvesCart
{
    /** A header wins over the cookie so non-browser clients are supported. */
    private function resolveCart(Request $request, CartService $service): CartContext
    {
        $token = $request->header((string) config('cart.token_header'))
            ?: $request->cookie((string) config('cart.cookie_name'));

        return $service->resolve($request->user(), is_string($token) ? $token : null);
    }

    /** Return the guest token to the client on every cart/checkout response. */
    private function withCart(JsonResponse $response, CartContext $context, array $meta = []): JsonResponse
    {
        if ($context->token !== null) {
            $response->headers->set((string) config('cart.token_header'), $context->token);
            Cookie::queue(
                (string) config('cart.cookie_name'),
                $context->token,
                (int) config('cart.guest_ttl_days', 30) * 1440,
            );
        }

        if ($meta !== []) {
            $data = $response->getData(true);
            $response->setData(array_merge($data, ['meta' => array_merge($data['meta'] ?? [], $meta)]));
        }

        return $response;
    }
}
