<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

/**
 * Two real Halden Arc finishes only. Copy is verbatim from the approved
 * front-end (.10k/design-package.md). Stock is demo inventory, not a
 * published product claim — replace with a real source before launch.
 */
final class ProductSeeder extends Seeder
{
    public function run(): void
    {
        Product::updateOrCreate(
            ['slug' => 'halden-arc-wood-cream'],
            [
                'sku' => 'ARC-WC',
                'name' => 'Halden Arc — Wood & Cream',
                'finish' => 'Wood & Cream',
                'description' => 'Wood earcups, cream cushions and a dark frame. Arc\'s signature finish brings its own texture to your everyday look.',
                'price_minor' => 24900,
                'currency' => 'USD',
                'stock' => 25,
                'image_path' => '/assets/arc-finish-wood.webp',
                'is_active' => true,
            ],
        );

        Product::updateOrCreate(
            ['slug' => 'halden-arc-all-black'],
            [
                'sku' => 'ARC-AB',
                'name' => 'Halden Arc — All Black',
                'finish' => 'All Black',
                'description' => 'The same Arc in an all-black finish. A different look for the same daily rotation.',
                'price_minor' => 24900,
                'currency' => 'USD',
                'stock' => 25,
                'image_path' => '/assets/arc-finish-black.webp',
                'is_active' => true,
            ],
        );
    }
}
