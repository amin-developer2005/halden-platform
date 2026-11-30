<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Product;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class CheckoutApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductSeeder::class);
    }

    public function test_the_three_step_checkout_places_an_order_and_clears_the_cart(): void
    {
        $token = $this->addToCart('halden-arc-wood-cream', 1);
        [$checkoutId] = $this->prepare($token);

        $intent = $this->useCart($token)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutId])
            ->assertOk()
            ->assertJsonPath('data.gateway', 'simulated')
            ->assertJsonPath('data.status', 'requires_confirmation');

        $order = $this->useCart($token)
            ->postJson('/checkout', [
                'checkout_id' => $checkoutId,
                'payment_intent_id' => $intent->json('data.id'),
            ])
            ->assertOk()
            ->assertJsonPath('data.payment.simulated', true)
            ->assertJsonPath('data.payment.status', 'captured')
            ->assertJsonPath('data.total.minor', 24900)
            ->assertJsonPath('data.items.0.finish', 'Wood & Cream');

        $orderNumber = (string) $order->json('data.order_number');
        $this->assertStringStartsWith('HDN-', $orderNumber);
        $this->assertSame(24, Product::where('slug', 'halden-arc-wood-cream')->value('stock'));

        $this->useCart($token)->getJson('/cart')->assertOk()->assertJsonPath('data.item_count', 0);

        $this->getJson('/orders/'.$orderNumber.'?email=ada@example.com')
            ->assertOk()
            ->assertJsonPath('data.order_number', $orderNumber);
    }

    public function test_a_declined_payment_keeps_the_cart_and_the_stock(): void
    {
        config()->set('payments.simulate_decline', true);

        $token = $this->addToCart('halden-arc-wood-cream', 2);
        [$checkoutId] = $this->prepare($token);
        $intentId = $this->useCart($token)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutId])
            ->assertOk()
            ->json('data.id');

        $this->useCart($token)
            ->postJson('/checkout', [
                'checkout_id' => $checkoutId,
                'payment_intent_id' => $intentId,
            ])
            ->assertStatus(402)
            ->assertJsonPath('error.code', 'payment_declined')
            ->assertJsonPath('error.details.gateway', 'simulated');

        $this->assertDatabaseCount('orders', 0);
        $this->assertSame(25, Product::where('slug', 'halden-arc-wood-cream')->value('stock'));
        $this->useCart($token)->getJson('/cart')->assertOk()->assertJsonPath('data.item_count', 2);
    }

    public function test_stock_is_rechecked_at_confirmation_and_only_one_order_succeeds(): void
    {
        $tokenA = $this->addToCart('halden-arc-wood-cream', 1);
        $tokenB = $this->addToCart('halden-arc-wood-cream', 1);

        [$checkoutA] = $this->prepare($tokenA);
        $intentA = $this->useCart($tokenA)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutA])
            ->json('data.id');

        [$checkoutB] = $this->prepare($tokenB);
        $intentB = $this->useCart($tokenB)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutB])
            ->json('data.id');

        // Both prepared while stock was plentiful; stock is now exhausted.
        Product::where('slug', 'halden-arc-wood-cream')->update(['stock' => 1]);

        $this->useCart($tokenA)
            ->postJson('/checkout', ['checkout_id' => $checkoutA, 'payment_intent_id' => $intentA])
            ->assertOk();

        $this->useCart($tokenB)
            ->postJson('/checkout', ['checkout_id' => $checkoutB, 'payment_intent_id' => $intentB])
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'insufficient_stock');

        $this->assertDatabaseCount('orders', 1);
        $this->assertSame(0, Product::where('slug', 'halden-arc-wood-cream')->value('stock'));
    }

    public function test_a_cart_change_after_preparation_invalidates_the_checkout(): void
    {
        $token = $this->addToCart('halden-arc-wood-cream', 1);
        [$checkoutId] = $this->prepare($token);
        $intentId = $this->useCart($token)
            ->postJson('/checkout/payment-intent', ['checkout_id' => $checkoutId])
            ->json('data.id');

        $this->useCart($token)->postJson('/cart/add', [
            'product_slug' => 'halden-arc-all-black',
            'quantity' => 1,
        ])->assertOk();

        $this->useCart($token)
            ->postJson('/checkout', ['checkout_id' => $checkoutId, 'payment_intent_id' => $intentId])
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'stale_checkout')
            ->assertJsonPath('error.details.reason', 'the cart changed after checkout was prepared');

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_an_unsupported_payment_method_is_rejected_before_any_intent_exists(): void
    {
        $token = $this->addToCart('halden-arc-wood-cream', 1);

        $this->useCart($token)
            ->postJson('/checkout/prepare', $this->customerPayload(['payment_method' => 'bitcoin']))
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'unsupported_payment_method');
    }

    private function addToCart(string $slug, int $quantity): string
    {
        $response = $this->postJson('/cart/add', [
            'product_slug' => $slug,
            'quantity' => $quantity,
        ])->assertOk();

        return (string) $response->headers->get('X-Cart-Token');
    }

    /** @param array<string, mixed> $overrides */
    private function prepare(string $token, array $overrides = []): array
    {
        $response = $this->useCart($token)
            ->postJson('/checkout/prepare', $this->customerPayload($overrides))
            ->assertOk();

        return [(string) $response->json('data.id'), $response];
    }

    /** @param array<string, mixed> $overrides */
    private function customerPayload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Ada Lovelace',
            'email' => 'ada@example.com',
            'payment_method' => 'simulated_card',
        ], $overrides);
    }

    private function useCart(string $token): static
    {
        return $this->withHeader('X-Cart-Token', $token);
    }
}
