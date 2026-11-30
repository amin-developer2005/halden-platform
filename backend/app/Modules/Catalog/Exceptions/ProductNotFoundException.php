<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class ProductNotFoundException extends DomainException
{
    public function __construct(private readonly string $slug)
    {
        parent::__construct("Product [{$slug}] is not available.");
    }

    public function errorCode(): string
    {
        return 'product_not_found';
    }

    public function status(): int
    {
        return 404;
    }

    public function details(): array
    {
        return ['product_slug' => $this->slug];
    }
}
