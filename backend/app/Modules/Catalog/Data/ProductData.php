<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Data;

use App\Models\Product;

/**
 * Public representation of a product. Exact stock counts and internal ids
 * of inventory records are deliberately not exposed.
 */
final readonly class ProductData
{
    public function __construct(
        public int $id,
        public string $sku,
        public string $slug,
        public string $name,
        public string $finish,
        public string $description,
        public array $price,
        public bool $inStock,
        public ?string $imagePath,
    ) {
    }

    public static function fromModel(Product $product): self
    {
        return new self(
            id: $product->id,
            sku: $product->sku,
            slug: $product->slug,
            name: $product->name,
            finish: $product->finish,
            description: $product->description,
            price: $product->price()->toArray(),
            inStock: $product->stock > 0,
            imagePath: $product->image_path,
        );
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'sku' => $this->sku,
            'slug' => $this->slug,
            'name' => $this->name,
            'finish' => $this->finish,
            'description' => $this->description,
            'price' => $this->price,
            'in_stock' => $this->inStock,
            'image_path' => $this->imagePath,
        ];
    }
}
