<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use InvalidArgumentException;

/**
 * Money is always held as an integer number of minor units (cents).
 * Floats are used only when rendering a string for humans, never in
 * arithmetic, so 249.00 + 249.00 can never become 497.99999.
 */
final readonly class Money
{
    private function __construct(
        public int $minor,
        public string $currency,
    ) {
    }

    public static function fromMinor(int $minor, string $currency = 'USD'): self
    {
        return new self($minor, strtoupper($currency));
    }

    public static function zero(string $currency = 'USD'): self
    {
        return self::fromMinor(0, $currency);
    }

    public function add(self $other): self
    {
        $this->assertSameCurrency($other);

        return new self($this->minor + $other->minor, $this->currency);
    }

    public function multiply(int $factor): self
    {
        return new self($this->minor * $factor, $this->currency);
    }

    public function format(): string
    {
        $sign = $this->minor < 0 ? '-' : '';
        $absolute = abs($this->minor);

        return $sign.intdiv($absolute, 100).'.'.str_pad((string) ($absolute % 100), 2, '0', STR_PAD_LEFT);
    }

    /**
     * @return array{minor: int, amount: string, currency: string}
     */
    public function toArray(): array
    {
        return [
            'minor' => $this->minor,
            'amount' => $this->format(),
            'currency' => $this->currency,
        ];
    }

    private function assertSameCurrency(self $other): void
    {
        if ($this->currency !== $other->currency) {
            throw new InvalidArgumentException('Cannot combine amounts in different currencies.');
        }
    }
}
