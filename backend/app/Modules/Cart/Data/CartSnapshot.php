<?php

declare(strict_types=1);

namespace App\Modules\Cart\Data;

use App\Modules\Shared\Money;

/**
 * Immutable view of a cart at one moment. Checkout stores this snapshot so
 * a later confirmation can detect price or quantity changes.
 */
final readonly class CartSnapshot
{
    /**
     * @param  list<array<string, mixed>>  $items
     */
    public function __construct(
        public array $items,
        public Money $subtotal,
        public int $itemCount,
        public ?string $cartToken,
        public string $ownerType,
    ) {
    }

    public static function empty(?string $token = null): self
    {
        return new self([], Money::zero(), 0, $token, 'guest');
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'items' => $this->items,
            'item_count' => $this->itemCount,
            'subtotal' => $this->subtotal->toArray(),
            'cart_token' => $this->cartToken,
            'owner_type' => $this->ownerType,
        ];
    }

    public function sameLines(self $other): bool
    {
        return $this->lineFingerprint() === $other->lineFingerprint();
    }

    /**
     * @return array<int, array{quantity: int, unit_price_minor: int}>
     */
    private function lineFingerprint(): array
    {
        $lines = [];

        foreach ($this->items as $item) {
            $lines[$item['product_id']] = [
                'quantity' => $item['quantity'],
                'unit_price_minor' => $item['unit_price']['minor'],
            ];
        }

        ksort($lines);

        return $lines;
    }
}
