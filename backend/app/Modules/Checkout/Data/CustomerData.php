<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Data;

/** Validated customer input passed to checkout and the payment gateway. */
final readonly class CustomerData
{
    public function __construct(
        public string $name,
        public string $email,
        public ?string $phone = null,
        public ?string $addressLine1 = null,
        public ?string $city = null,
        public ?string $postalCode = null,
        public ?string $country = null,
    ) {
    }

    /** @param array<string, mixed> $validated */
    public static function fromArray(array $validated): self
    {
        return new self(
            name: (string) $validated['name'],
            email: (string) $validated['email'],
            phone: isset($validated['phone']) ? (string) $validated['phone'] : null,
            addressLine1: isset($validated['address_line1']) ? (string) $validated['address_line1'] : null,
            city: isset($validated['city']) ? (string) $validated['city'] : null,
            postalCode: isset($validated['postal_code']) ? (string) $validated['postal_code'] : null,
            country: isset($validated['country']) ? strtoupper((string) $validated['country']) : null,
        );
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'address_line1' => $this->addressLine1,
            'city' => $this->city,
            'postal_code' => $this->postalCode,
            'country' => $this->country,
        ];
    }
}
