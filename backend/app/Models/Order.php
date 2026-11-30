<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'order_number', 'user_id', 'customer_name', 'guest_email',
        'status', 'currency', 'subtotal_minor', 'total_minor',
        'payment_gateway', 'payment_reference', 'payment_status',
        'payment_method', 'placed_at',
    ];

    /** @var array<string, string> */
    protected $casts = [
        'subtotal_minor' => 'integer',
        'total_minor' => 'integer',
        'placed_at' => 'immutable_datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
