<?php

declare(strict_types=1);

namespace App\Modules\Payments\Data;

use App\Modules\Payments\Enums\PaymentStatus;
use App\Modules\Shared\Money;

final readonly class PaymentResult
{
    public function __construct(
        public PaymentStatus $status,
        public string $gateway,
        public ?string $transactionId,
        public ?string $failureReason,
        public Money $amount,
    ) {
    }

    public function isSuccessful(): bool
    {
        return $this->status === PaymentStatus::Captured;
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'status' => $this->status->value,
            'gateway' => $this->gateway,
            'transaction_id' => $this->transactionId,
            'failure_reason' => $this->failureReason,
            'amount' => $this->amount->toArray(),
        ];
    }
}
