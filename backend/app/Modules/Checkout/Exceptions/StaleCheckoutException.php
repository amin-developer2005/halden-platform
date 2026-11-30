<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class StaleCheckoutException extends DomainException
{
    public function __construct(private readonly string $reason)
    {
        parent::__construct('This checkout can no longer be completed: '.$reason.'.');
    }

    public function errorCode(): string
    {
        return 'stale_checkout';
    }

    public function status(): int
    {
        return 409;
    }

    public function details(): array
    {
        return ['reason' => $this->reason];
    }
}
