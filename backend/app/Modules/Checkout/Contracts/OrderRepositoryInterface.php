<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Contracts;

use App\Models\Order;
use App\Modules\Checkout\Data\CheckoutSession;
use App\Modules\Payments\Data\PaymentResult;

interface OrderRepositoryInterface
{
    /** Creates the order and its immutable line items from a checkout snapshot. */
    public function create(CheckoutSession $session, PaymentResult $payment, ?int $userId): Order;

    public function findByNumber(string $orderNumber): ?Order;
}
