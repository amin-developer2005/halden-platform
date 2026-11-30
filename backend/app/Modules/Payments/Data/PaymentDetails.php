<?php

declare(strict_types=1);

namespace App\Modules\Payments\Data;

use App\Modules\Shared\Money;

/** Everything a gateway needs to create an intent. No cart/Eloquent leakage. */
final readonly class PaymentDetails
{
    public function __construct(
        public Money $amount,
        public string $checkoutId,
        public string $customerName,
        public string $customerEmail,
        public string $method,
    ) {
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'checkout_id' => $this->checkoutId,
            'amount' => $this->amount->toArray(),
            'customer_name' => $this->customerName,
            'customer_email' => $this->customerEmail,
            'method' => $this->method,
        ];
    }
}
