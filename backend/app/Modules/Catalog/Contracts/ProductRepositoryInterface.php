<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Contracts;

use App\Models\Product;
use Illuminate\Support\Collection;

interface ProductRepositoryInterface
{
    /** @return Collection<int, Product> */
    public function allActive(): Collection;

    public function findBySlug(string $slug): ?Product;

    public function findBySlugForUpdate(string $slug): ?Product;

    public function findByIdForUpdate(int $id): ?Product;

    /**
     * Locked rows keyed by product id, used by checkout for race-safe stock.
     *
     * @param  list<int>  $ids
     * @return Collection<int, Product>
     */
    public function findByIdsForUpdate(array $ids): Collection;

    /**
     * Conditional decrement: true only when enough stock was available.
     */
    public function decreaseStock(Product $product, int $quantity): bool;
}
