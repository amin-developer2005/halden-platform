<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Modules\Catalog\Data\ProductData;
use App\Modules\Catalog\Services\ProductService;
use Illuminate\Http\JsonResponse;

final class ProductController extends Controller
{
    public function index(ProductService $service): JsonResponse
    {
        $products = $service->list();

        return ApiResponse::success(
            $products->map(static fn (ProductData $product): array => $product->toArray())->all(),
            ['count' => $products->count()],
        );
    }
}
