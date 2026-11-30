<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

final class EdgeCaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductSeeder::class);
    }

    public function test_an_unauthenticated_visitor_cannot_read_a_user_order(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $token = $this->addToCart('halden-arc-wood-cream', 1);
        [$checkoutId] = $this->prepare($token);
        $intentId = $this->useCart($token)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutId])
            ->json('data.id');

        $orderNumber = $this->useCart($token)
            ->postJson('/checkout', ['checkout_id' => $checkoutId, 'payment_intent_id' => $intentId])
            ->assertOk()
            ->json('data.order_number');

        $this->app['auth']->guard()->logout();

        $this->getJson('/orders/'.$orderNumber)
            ->assertStatus(404)
            ->assertJsonPath('error.code', 'not_found');
        $this->getJson('/orders/'.$orderNumber.'?email=')
            ->assertStatus(404);
        $this->getJson('/orders/'.$orderNumber.'?email=ada@example.com')
            ->assertStatus(404);

        $this->actingAs($user)
            ->getJson('/orders/'.$orderNumber)
            ->assertOk()
            ->assertJsonPath('data.order_number', $orderNumber);
    }

    public function test_a_product_priced_in_another_currency_is_rejected(): void
    {
        Product::where('slug', 'halden-arc-wood-cream')->update(['currency' => 'EUR']);

        $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ])->assertStatus(422)
            ->assertJsonPath('error.code', 'currency_mismatch')
            ->assertJsonPath('error.details.cart_currency', 'USD')
            ->assertJsonPath('error.details.product_currency', 'EUR');

        $this->assertDatabaseCount('cart_items', 0);
    }

    public function test_an_expired_guest_cart_is_replaced_with_a_fresh_one(): void
    {
        $add = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ])->assertOk();
        $oldToken = (string) $add->headers->get('X-Cart-Token');

        Cart::where('guest_token', $oldToken)->update(['expires_at' => now()->subDay()]);

        $response = $this->withHeader('X-Cart-Token', $oldToken)
            ->getJson('/cart')
            ->assertOk()
            ->assertJsonPath('data.item_count', 0);

        $newToken = (string) $response->headers->get('X-Cart-Token');
        $this->assertNotSame($oldToken, $newToken);
        $this->assertDatabaseMissing('carts', ['guest_token' => $oldToken]);
    }

    public function test_setting_quantity_to_zero_removes_the_line(): void
    {
        $add = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ])->assertOk();
        $token = (string) $add->headers->get('X-Cart-Token');
        $itemId = $add->json('data.items.0.id');

        $this->withHeader('X-Cart-Token', $token)
            ->patchJson('/cart/items/'.$itemId, ['quantity' => 0])
            ->assertOk()
            ->assertJsonPath('data.item_count', 0);

        $this->assertDatabaseMissing('cart_items', ['id' => $itemId]);
    }

    public function test_repeated_adds_cannot_exceed_total_stock(): void
    {
        Product::where('slug', 'halden-arc-wood-cream')->update(['stock' => 3]);

        $add = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 2,
        ])->assertOk();
        $token = (string) $add->headers->get('X-Cart-Token');

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/cart/add', [
                'product_slug' => 'halden-arc-wood-cream',
                'quantity' => 2,
            ])
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'insufficient_stock')
            ->assertJsonPath('error.details.requested', 4)
            ->assertJsonPath('error.details.available', 3);
    }

    public function test_an_unknown_checkout_id_is_rejected_as_stale(): void
    {
        $token = $this->addToCart('halden-arc-wood-cream', 1);

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/checkout/payment-intent', ['checkout_id' => 'co_doesnotexist'])
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'stale_checkout');
    }

    public function test_seeding_twice_does_not_duplicate_products_or_demo_user(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(2, Product::count());
        $this->assertSame(1, User::where('email', 'test@example.com')->count());
    }

    public function test_a_currency_changed_after_adding_returns_a_domain_error_not_a_500(): void
    {
        $add = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ])->assertOk();
        $token = (string) $add->headers->get('X-Cart-Token');

        Product::where('slug', 'halden-arc-wood-cream')->update(['currency' => 'EUR']);

        $this->withHeader('X-Cart-Token', $token)
            ->getJson('/cart')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'currency_mismatch');

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/checkout/prepare', [
                'name' => 'Ada Lovelace',
                'email' => 'ada@example.com',
                'payment_method' => 'simulated_card',
            ])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'currency_mismatch');
    }

    public function test_an_expired_guest_cart_is_not_merged_on_login(): void
    {
        $add = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ])->assertOk();
        $token = (string) $add->headers->get('X-Cart-Token');

        Cart::where('guest_token', $token)->update(['expires_at' => now()->subDay()]);

        $this->actingAs(User::factory()->create())
            ->withHeader('X-Cart-Token', $token)
            ->postJson('/cart/add', [
                'product_slug' => 'halden-arc-all-black',
                'quantity' => 1,
            ])
            ->assertOk()
            ->assertJsonPath('data.item_count', 1)
            ->assertJsonMissingPath('meta.guest_cart_merged');

        $this->assertDatabaseCount('cart_items', 1);
        $this->assertDatabaseMissing('carts', ['guest_token' => $token]);
    }

    public function test_checkout_survives_the_file_cache_with_object_serialization_disabled(): void
    {
        // Laravel 13's skeleton ships cache.serializable_classes=false.
        // Storing DTO objects in the cache used to make every intent stale.
        config()->set('cache.default', 'file');
        config()->set('cache.stores.file.path', storage_path('framework/cache/data'));

        $token = $this->addToCart('halden-arc-wood-cream', 1);
        [$checkoutId] = $this->prepare($token);

        $intentId = $this->useCart($token)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutId])
            ->assertOk()
            ->assertJsonPath('data.gateway', 'simulated')
            ->json('data.id');

        $this->useCart($token)
            ->postJson('/checkout', ['checkout_id' => $checkoutId, 'payment_intent_id' => $intentId])
            ->assertOk()
            ->assertJsonPath('data.total.minor', 24900);

        Cache::store('file')->flush();
    }

    private function addToCart(string $slug, int $quantity): string
    {
        $response = $this->postJson('/cart/add', [
            'product_slug' => $slug,
            'quantity' => $quantity,
        ])->assertOk();

        return (string) $response->headers->get('X-Cart-Token');
    }

    /** @return array{0: string} */
    private function prepare(string $token): array
    {
        $response = $this->useCart($token)
            ->postJson('/checkout/prepare', [
                'name' => 'Ada Lovelace',
                'email' => 'ada@example.com',
                'payment_method' => 'simulated_card',
            ])
            ->assertOk();

        return [(string) $response->json('data.id')];
    }

    private function useCart(string $token): static
    {
        return $this->withHeader('X-Cart-Token', $token);
    }
}
