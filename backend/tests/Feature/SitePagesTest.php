<?php

declare(strict_types=1);

namespace Tests\Feature;

use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** The Laravel-rendered pages must expose the same catalogue as the API. */
final class SitePagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductSeeder::class);
    }

    public function test_home_renders_the_catalogue_and_frontend_client(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('window.HaldenBootstrap', false)
            ->assertSee('halden-arc-wood-cream', false)
            ->assertSee('halden-arc-all-black', false)
            ->assertSee('/cart', false)
            ->assertSee('/halden-api.js', false)
            ->assertSee('/integration.css', false);
    }

    public function test_cart_and_checkout_pages_render_at_clean_urls(): void
    {
        $this->get('/cart')->assertOk()->assertSee('Your bag.', false);
        $this->get('/checkout')->assertOk()->assertSee('checkout-confirmed', false);
        $this->get('/order')->assertOk()->assertSee('order-lookup-form', false);
        $this->get('/cart')->assertDontSee('/cart.html', false);
    }

    public function test_cart_url_negotiates_page_or_json_by_accept_header(): void
    {
        $this->getJson('/cart')->assertOk()->assertJsonPath('data.item_count', 0);
        $this->get('/cart.html')->assertRedirect('/cart');
        $this->get('/checkout.html')->assertRedirect('/checkout');
        $this->get('/order.html')->assertRedirect('/order');
    }

    public function test_page_bootstrap_matches_the_products_endpoint(): void
    {
        $products = $this->getJson('/products')->json('data');

        $this->assertCount(2, $products);
        $this->assertSame(24900, $products[0]['price']['minor']);
        $this->assertSame('USD', $products[0]['price']['currency']);
        $this->get('/')->assertSee($products[1]['slug'], false);
    }
}
