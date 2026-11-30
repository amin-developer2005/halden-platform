<?php

declare(strict_types=1);

namespace App\Models;

use App\Modules\Shared\Money;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'sku', 'slug', 'name', 'finish', 'description',
        'price_minor', 'currency', 'stock', 'image_path', 'is_active',
    ];

    /** @var array<string, string> */
    protected $casts = [
        'price_minor' => 'integer',
        'stock' => 'integer',
        'is_active' => 'boolean',
    ];

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function price(): Money
    {
        return Money::fromMinor($this->price_minor, $this->currency);
    }
}
