<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Concerns\ResolvesCart;
use App\Http\Controllers\Controller;
use App\Http\Requests\AddCartItemRequest;
use App\Http\Requests\UpdateCartItemRequest;
use App\Http\Responses\ApiResponse;
use App\Modules\Cart\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CartController extends Controller
{
    use ResolvesCart;

    public function show(Request $request, CartService $service): JsonResponse
    {
        $context = $this->resolveCart($request, $service);

        return $this->withCart(
            ApiResponse::success($service->snapshot($context)->toArray()),
            $context,
        );
    }

    public function add(AddCartItemRequest $request, CartService $service): JsonResponse
    {
        $context = $this->resolveCart($request, $service);
        $validated = $request->validated();

        $snapshot = $service->add(
            $context,
            (string) $validated['product_slug'],
            (int) $validated['quantity'],
        );

        return $this->withCart(
            ApiResponse::success($snapshot->toArray()),
            $context,
            $context->merged ? ['guest_cart_merged' => true] : [],
        );
    }

    public function update(UpdateCartItemRequest $request, CartService $service, int $item): JsonResponse
    {
        $context = $this->resolveCart($request, $service);
        $quantity = (int) $request->validated('quantity');

        return $this->withCart(
            ApiResponse::success($service->updateQuantity($context, $item, $quantity)->toArray()),
            $context,
        );
    }

    public function remove(Request $request, CartService $service, int $item): JsonResponse
    {
        $context = $this->resolveCart($request, $service);

        return $this->withCart(
            ApiResponse::success($service->remove($context, $item)->toArray()),
            $context,
        );
    }
}
