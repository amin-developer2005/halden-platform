<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Repositories;

use App\Models\Product;
use App\Modules\Catalog\Contracts\ProductRepositoryInterface;
use Illuminate\Support\Collection;

final class EloquentProductRepository implements ProductRepositoryInterface
{
    public function allActive(): Collection
    {
        return Product::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get();
    }

    public function findBySlug(string $slug): ?Product
    {
        return Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->first();
    }

    public function findBySlugForUpdate(string $slug): ?Product
    {
        return Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->lockForUpdate()
            ->first();
    }

    public function findByIdForUpdate(int $id): ?Product
    {
        return Product::query()
            ->where('id', $id)
            ->where('is_active', true)
            ->lockForUpdate()
            ->first();
    }

    public function findByIdsForUpdate(array $ids): Collection
    {
        return Product::query()
            ->whereIn('id', $ids)
            ->lockForUpdate()
            ->get()
            ->keyBy('id');
    }

    public function decreaseStock(Product $product, int $quantity): bool
    {
        return Product::query()
            ->whereKey($product->id)
            ->where('stock', '>=', $quantity)
            ->decrement('stock', $quantity) > 0;
    }
}
