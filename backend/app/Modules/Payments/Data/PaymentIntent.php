<?php

declare(strict_types=1);

namespace App\Modules\Payments\Data;

use App\Modules\Payments\Enums\PaymentStatus;
use App\Modules\Shared\Money;

final readonly class PaymentIntent
{
    /**
     * @param  array<string, mixed>  $metadata
     */
    public function __construct(
        public string $id,
        public string $gateway,
        public PaymentStatus $status,
        public ?string $clientSecret,
        public Money $amount,
        public array $metadata = [],
    ) {
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'gateway' => $this->gateway,
            'status' => $this->status->value,
            'client_secret' => $this->clientSecret,
            'amount' => $this->amount->toArray(),
        ];
    }

    /**
     * Cache-safe representation: plain scalars/arrays only. Laravel 13's
     * default `cache.serializable_classes=false` forbids object round-trips
     * through the file cache, so no DTO objects may be cached directly.
     *
     * @return array<string, mixed>
     */
    public function toCacheArray(): array
    {
        return [
            'id' => $this->id,
            'gateway' => $this->gateway,
            'status' => $this->status->value,
            'client_secret' => $this->clientSecret,
            'amount' => $this->amount->toArray(),
            'metadata' => $this->metadata,
        ];
    }

    /** @param array<string, mixed> $data */
    public static function fromCacheArray(array $data): self
    {
        return new self(
            id: (string) $data['id'],
            gateway: (string) $data['gateway'],
            status: PaymentStatus::from((string) $data['status']),
            clientSecret: isset($data['client_secret']) ? (string) $data['client_secret'] : null,
            amount: Money::fromMinor(
                (int) $data['amount']['minor'],
                (string) $data['amount']['currency'],
            ),
            metadata: is_array($data['metadata'] ?? null) ? $data['metadata'] : [],
        );
    }
}
