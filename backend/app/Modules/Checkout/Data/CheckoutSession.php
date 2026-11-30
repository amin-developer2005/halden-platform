<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Data;

use App\Modules\Cart\Data\CartSnapshot;
use App\Modules\Payments\Data\PaymentIntent;
use App\Modules\Shared\Money;
use DateTimeImmutable;
use DateTimeInterface;

/**
 * Short-lived state for the multi-step flow: prepare -> intent -> confirm.
 * Stored in the cache, never trusted from the client except by id.
 */
final readonly class CheckoutSession
{
    public function __construct(
        public string $id,
        public string $cartKey,
        public CustomerData $customer,
        public CartSnapshot $snapshot,
        public string $paymentMethod,
        public DateTimeInterface $expiresAt,
        public ?PaymentIntent $intent = null,
    ) {
    }

    public function withIntent(PaymentIntent $intent): self
    {
        return new self(
            id: $this->id,
            cartKey: $this->cartKey,
            customer: $this->customer,
            snapshot: $this->snapshot,
            paymentMethod: $this->paymentMethod,
            expiresAt: $this->expiresAt,
            intent: $intent,
        );
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'expires_at' => $this->expiresAt->format(DATE_ATOM),
            'customer' => $this->customer->toArray(),
            'summary' => $this->snapshot->toArray(),
            'payment_method' => $this->paymentMethod,
            'payment_intent' => $this->intent?->toArray(),
        ];
    }

    /**
     * Cache representation with no object instances: the file cache must work
     * with Laravel 13's `cache.serializable_classes=false` default.
     *
     * @return array<string, mixed>
     */
    public function toCacheArray(): array
    {
        return [
            'id' => $this->id,
            'cart_key' => $this->cartKey,
            'customer' => $this->customer->toArray(),
            'snapshot' => $this->snapshot->toArray(),
            'payment_method' => $this->paymentMethod,
            'expires_at' => $this->expiresAt->getTimestamp(),
            'intent' => $this->intent?->toCacheArray(),
        ];
    }

    /** @param array<string, mixed> $data */
    public static function fromCacheArray(array $data): self
    {
        $snapshotData = $data['snapshot'];
        $snapshot = new CartSnapshot(
            items: $snapshotData['items'],
            subtotal: Money::fromMinor(
                (int) $snapshotData['subtotal']['minor'],
                (string) $snapshotData['subtotal']['currency'],
            ),
            itemCount: (int) $snapshotData['item_count'],
            cartToken: isset($snapshotData['cart_token']) ? (string) $snapshotData['cart_token'] : null,
            ownerType: (string) $snapshotData['owner_type'],
        );

        $intentData = $data['intent'] ?? null;

        return new self(
            id: (string) $data['id'],
            cartKey: (string) $data['cart_key'],
            customer: CustomerData::fromArray($data['customer']),
            snapshot: $snapshot,
            paymentMethod: (string) $data['payment_method'],
            expiresAt: (new DateTimeImmutable())->setTimestamp((int) $data['expires_at']),
            intent: is_array($intentData) ? PaymentIntent::fromCacheArray($intentData) : null,
        );
    }
}
