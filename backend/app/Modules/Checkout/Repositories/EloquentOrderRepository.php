<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Repositories;

use App\Models\Order;
use App\Modules\Checkout\Contracts\OrderRepositoryInterface;
use App\Modules\Checkout\Data\CheckoutSession;
use App\Modules\Payments\Data\PaymentResult;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Str;

final class EloquentOrderRepository implements OrderRepositoryInterface
{
    public function create(CheckoutSession $session, PaymentResult $payment, ?int $userId): Order
    {
        $snapshot = $session->snapshot;

        $order = Order::create([
            'order_number' => 'HDN-'.Date::now()->format('Ymd').'-'.Str::upper(Str::random(6)),
            'user_id' => $userId,
            'customer_name' => $session->customer->name,
            'guest_email' => $userId === null ? $session->customer->email : null,
            'status' => 'confirmed',
            'currency' => $snapshot->subtotal->currency,
            'subtotal_minor' => $snapshot->subtotal->minor,
            'total_minor' => $snapshot->subtotal->minor,
            'payment_gateway' => $payment->gateway,
            'payment_reference' => $payment->transactionId,
            'payment_status' => $payment->status->value,
            'payment_method' => $session->paymentMethod,
            'placed_at' => Date::now(),
        ]);

        foreach ($snapshot->items as $item) {
            $order->items()->create([
                'product_id' => $item['product_id'],
                'sku' => $item['sku'],
                'name' => $item['name'],
                'finish' => $item['finish'],
                'quantity' => $item['quantity'],
                'unit_price_minor' => $item['unit_price']['minor'],
                'line_total_minor' => $item['line_total']['minor'],
            ]);
        }

        return $order;
    }

    public function findByNumber(string $orderNumber): ?Order
    {
        return Order::query()->where('order_number', $orderNumber)->first();
    }
}
