<?php

declare(strict_types=1);

namespace App\Modules\Cart\Contracts;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;

interface CartRepositoryInterface
{
    public function findByUser(int $userId): ?Cart;

    public function findByToken(string $token): ?Cart;

    public function createForUser(int $userId, string $currency): Cart;

    public function createForGuest(string $token, string $currency, int $ttlDays): Cart;

    /** Row-level lock used while mutating a cart. */
    public function lock(int $cartId): ?Cart;

    /** Item lookup is always scoped to a cart to prevent id-based tampering. */
    public function findItem(int $cartId, int $itemId): ?CartItem;

    public function addItem(Cart $cart, Product $product, int $quantity): CartItem;

    public function setItemQuantity(CartItem $item, int $quantity): void;

    public function deleteItem(CartItem $item): void;

    public function clearItems(Cart $cart): void;

    public function delete(Cart $cart): void;
}
