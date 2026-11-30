<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class CartApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductSeeder::class);
    }

    public function test_a_guest_cart_is_persistent_via_the_returned_token(): void
    {
        $first = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 2,
        ]);

        $first->assertOk()
            ->assertJsonPath('data.item_count', 2)
            ->assertJsonPath('data.subtotal.minor', 49800)
            ->assertJsonPath('data.subtotal.amount', '498.00')
            ->assertJsonPath('data.owner_type', 'guest');

        $token = $first->headers->get('X-Cart-Token');
        $this->assertNotEmpty($token);

        $this->withHeader('X-Cart-Token', $token)
            ->getJson('/cart')
            ->assertOk()
            ->assertJsonPath('data.item_count', 2)
            ->assertJsonPath('data.items.0.unit_price.amount', '249.00');
    }

    public function test_subtotals_are_calculated_in_integer_minor_units(): void
    {
        $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 3,
        ])->assertOk()
            ->assertJsonPath('data.subtotal.minor', 74700)
            ->assertJsonPath('data.subtotal.amount', '747.00');
    }

    public function test_adding_beyond_available_stock_is_rejected(): void
    {
        Product::where('slug', 'halden-arc-wood-cream')->update(['stock' => 2]);

        $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 3,
        ])->assertStatus(409)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'insufficient_stock')
            ->assertJsonPath('error.details.available', 2)
            ->assertJsonPath('error.details.requested', 3);
    }

    public function test_invalid_input_uses_the_shared_validation_envelope(): void
    {
        $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 0,
        ])->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonPath('error.details.errors.quantity.0', 'The quantity field must be at least 1.');
    }

    public function test_a_guest_cart_is_merged_into_the_authenticated_cart(): void
    {
        $guest = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ]);
        $token = $guest->headers->get('X-Cart-Token');

        $user = User::factory()->create();

        $this->actingAs($user)
            ->withHeader('X-Cart-Token', $token)
            ->postJson('/cart/add', [
                'product_slug' => 'halden-arc-all-black',
                'quantity' => 2,
            ])
            ->assertOk()
            ->assertJsonPath('meta.guest_cart_merged', true)
            ->assertJsonPath('data.item_count', 3)
            ->assertJsonPath('data.owner_type', 'user');

        $this->assertDatabaseCount('carts', 1);
        $this->assertDatabaseCount('cart_items', 2);
        $this->assertNull($user->cart->guest_token);
    }

    public function test_a_cart_item_from_another_cart_cannot_be_removed(): void
    {
        $mine = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-wood-cream',
            'quantity' => 1,
        ]);
        $myToken = $mine->headers->get('X-Cart-Token');
        $itemId = $mine->json('data.items.0.id');

        $other = $this->postJson('/cart/add', [
            'product_slug' => 'halden-arc-all-black',
            'quantity' => 1,
        ]);
        $otherToken = $other->headers->get('X-Cart-Token');

        $this->withHeader('X-Cart-Token', $otherToken)
            ->deleteJson('/cart/items/'.$itemId)
            ->assertStatus(404)
            ->assertJsonPath('error.code', 'cart_item_not_found');

        $this->assertDatabaseHas('cart_items', ['id' => $itemId]);
        $this->assertSame(1, CartItem::whereKey($itemId)->value('quantity'));
        $this->assertNotEmpty($myToken);
    }
}
