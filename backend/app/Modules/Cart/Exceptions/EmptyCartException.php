<?php

declare(strict_types=1);

namespace App\Modules\Cart\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class EmptyCartException extends DomainException
{
    public function __construct()
    {
        parent::__construct('The cart is empty.');
    }

    public function errorCode(): string
    {
        return 'empty_cart';
    }

    public function status(): int
    {
        return 422;
    }
}
