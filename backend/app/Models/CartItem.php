<?php

declare(strict_types=1);

namespace App\Models;

use App\Modules\Shared\Money;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CartItem extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'cart_id', 'product_id', 'quantity', 'unit_price_minor', 'currency',
    ];

    /** @var array<string, string> */
    protected $casts = [
        'cart_id' => 'integer',
        'product_id' => 'integer',
        'quantity' => 'integer',
        'unit_price_minor' => 'integer',
    ];

    public function cart(): BelongsTo
    {
        return $this->belongsTo(Cart::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function unitPrice(): Money
    {
        return Money::fromMinor($this->unit_price_minor, $this->currency);
    }

    public function lineTotal(): Money
    {
        return $this->unitPrice()->multiply($this->quantity);
    }
}
