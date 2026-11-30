<?php

declare(strict_types=1);

namespace App\Modules\Cart\Data;

use App\Models\Cart;

/**
 * Resolved cart plus the credentials needed to find it again. A guest is
 * identified by a high-entropy token; an authenticated user by user id.
 */
final readonly class CartContext
{
    public function __construct(
        public Cart $cart,
        public ?string $token,
        public bool $merged = false,
    ) {
    }

    public function ownerKey(): string
    {
        return $this->cart->user_id !== null
            ? 'user:'.$this->cart->user_id
            : 'guest:'.$this->token;
    }

    public function isGuest(): bool
    {
        return $this->cart->user_id === null;
    }
}
