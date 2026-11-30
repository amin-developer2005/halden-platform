<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class PaymentDeclinedException extends DomainException
{
    public function __construct(
        string $reason,
        private readonly string $gateway,
    ) {
        parent::__construct($reason);
    }

    public function errorCode(): string
    {
        return 'payment_declined';
    }

    public function status(): int
    {
        return 402;
    }

    public function details(): array
    {
        return ['gateway' => $this->gateway];
    }
}
