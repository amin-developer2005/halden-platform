<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Data;

use App\Models\Order;
use App\Modules\Shared\Money;

/** Public order confirmation, including line items. */
final readonly class OrderData
{
    /**
     * @param  list<array<string, mixed>>  $items
     */
    private function __construct(
        public string $orderNumber,
        public string $status,
        public array $items,
        public array $subtotal,
        public array $total,
        public array $payment,
        public ?string $placedAt,
    ) {
    }

    public static function fromModel(Order $order): self
    {
        $currency = $order->currency;

        return new self(
            orderNumber: $order->order_number,
            status: $order->status,
            items: $order->items->map(static fn ($item): array => [
                'sku' => $item->sku,
                'name' => $item->name,
                'finish' => $item->finish,
                'quantity' => $item->quantity,
                'unit_price' => Money::fromMinor($item->unit_price_minor, $currency)->toArray(),
                'line_total' => Money::fromMinor($item->line_total_minor, $currency)->toArray(),
            ])->all(),
            subtotal: Money::fromMinor($order->subtotal_minor, $currency)->toArray(),
            total: Money::fromMinor($order->total_minor, $currency)->toArray(),
            payment: [
                'gateway' => $order->payment_gateway,
                'reference' => $order->payment_reference,
                'status' => $order->payment_status,
                'method' => $order->payment_method,
                'simulated' => $order->payment_gateway === 'simulated',
            ],
            placedAt: $order->placed_at?->format(DATE_ATOM),
        );
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'order_number' => $this->orderNumber,
            'status' => $this->status,
            'items' => $this->items,
            'subtotal' => $this->subtotal,
            'total' => $this->total,
            'payment' => $this->payment,
            'placed_at' => $this->placedAt,
        ];
    }
}
