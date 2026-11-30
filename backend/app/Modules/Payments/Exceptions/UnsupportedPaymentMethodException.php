<?php

declare(strict_types=1);

namespace App\Modules\Payments\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class UnsupportedPaymentMethodException extends DomainException
{
    public function __construct(
        private readonly string $method,
        private readonly string $gateway,
    ) {
        parent::__construct("Payment method [{$method}] is not supported by [{$gateway}].");
    }

    public function errorCode(): string
    {
        return 'unsupported_payment_method';
    }

    public function status(): int
    {
        return 422;
    }

    public function details(): array
    {
        return ['method' => $this->method, 'gateway' => $this->gateway];
    }
}
