<?php

declare(strict_types=1);

namespace App\Modules\Cart\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

/** A cart holds one currency; a product priced in another must not be added. */
final class CurrencyMismatchException extends DomainException
{
    public function __construct(
        private readonly string $cartCurrency,
        private readonly string $productCurrency,
        private readonly string $productSlug,
    ) {
        parent::__construct("Product [{$productSlug}] is priced in {$productCurrency}, but the cart uses {$cartCurrency}.");
    }

    public function errorCode(): string
    {
        return 'currency_mismatch';
    }

    public function status(): int
    {
        return 422;
    }

    public function details(): array
    {
        return [
            'product_slug' => $this->productSlug,
            'cart_currency' => $this->cartCurrency,
            'product_currency' => $this->productCurrency,
        ];
    }
}
