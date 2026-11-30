<?php

declare(strict_types=1);

namespace App\Modules\Cart\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class CartItemNotFoundException extends DomainException
{
    public function errorCode(): string
    {
        return 'cart_item_not_found';
    }

    public function status(): int
    {
        return 404;
    }
}
