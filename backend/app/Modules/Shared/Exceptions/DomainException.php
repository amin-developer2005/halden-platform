<?php

declare(strict_types=1);

namespace App\Modules\Shared\Exceptions;

use RuntimeException;

/**
 * Base class for expected business-rule failures. The global exception
 * renderer turns these into structured JSON with a stable error code.
 */
abstract class DomainException extends RuntimeException
{
    abstract public function errorCode(): string;

    public function status(): int
    {
        return 400;
    }

    /** @return array<string, mixed> */
    public function details(): array
    {
        return [];
    }
}
