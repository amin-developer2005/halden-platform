<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Product;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductSeeder::class);
    }

    public function test_it_lists_the_two_real_halden_finishes_with_integer_prices(): void
    {
        $response = $this->getJson('/products');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.count', 2)
            ->assertJsonPath('data.0.slug', 'halden-arc-wood-cream')
            ->assertJsonPath('data.0.name', 'Halden Arc — Wood & Cream')
            ->assertJsonPath('data.0.price.minor', 24900)
            ->assertJsonPath('data.0.price.amount', '249.00')
            ->assertJsonPath('data.1.slug', 'halden-arc-all-black')
            ->assertJsonMissingPath('data.0.stock');
    }

    public function test_inactive_products_are_hidden(): void
    {
        Product::where('slug', 'halden-arc-all-black')->update(['is_active' => false]);

        $this->getJson('/products')
            ->assertOk()
            ->assertJsonPath('meta.count', 1)
            ->assertJsonPath('data.0.slug', 'halden-arc-wood-cream');
    }
}
