<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Services;

use App\Modules\Catalog\Contracts\ProductRepositoryInterface;
use App\Modules\Catalog\Data\ProductData;
use Illuminate\Support\Collection;

final class ProductService
{
    public function __construct(private readonly ProductRepositoryInterface $products)
    {
    }

    /** @return Collection<int, ProductData> */
    public function list(): Collection
    {
        return $this->products->allActive()->map(ProductData::fromModel(...));
    }
}
