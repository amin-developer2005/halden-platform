<?php

declare(strict_types=1);

namespace App\Modules\Cart\Exceptions;

use App\Modules\Shared\Exceptions\DomainException;

final class InsufficientStockException extends DomainException
{
    public function __construct(
        private readonly string $productName,
        private readonly int $requested,
        private readonly int $available,
    ) {
        parent::__construct("Only {$available} of [{$productName}] available; {$requested} requested.");
    }

    public function errorCode(): string
    {
        return 'insufficient_stock';
    }

    public function status(): int
    {
        return 409;
    }

    public function details(): array
    {
        return [
            'product' => $this->productName,
            'requested' => $this->requested,
            'available' => $this->available,
        ];
    }
}
