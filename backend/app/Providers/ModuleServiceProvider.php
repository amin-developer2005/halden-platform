<?php

declare(strict_types=1);

namespace App\Providers;

use App\Modules\Catalog\Contracts\ProductRepositoryInterface;
use App\Modules\Catalog\Repositories\EloquentProductRepository;
use App\Modules\Cart\Contracts\CartRepositoryInterface;
use App\Modules\Cart\Repositories\EloquentCartRepository;
use App\Modules\Checkout\Contracts\OrderRepositoryInterface;
use App\Modules\Checkout\Repositories\EloquentOrderRepository;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\PaymentGatewayManager;
use Illuminate\Support\ServiceProvider;

/**
 * The only place where interfaces are wired to implementations. Services
 * depend on contracts, so swapping persistence or payment drivers never
 * requires a controller or service change.
 */
final class ModuleServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ProductRepositoryInterface::class, EloquentProductRepository::class);
        $this->app->bind(CartRepositoryInterface::class, EloquentCartRepository::class);
        $this->app->bind(OrderRepositoryInterface::class, EloquentOrderRepository::class);

        $this->app->singleton(PaymentGatewayManager::class);

        $this->app->bind(PaymentGatewayInterface::class, static function ($app): PaymentGatewayInterface {
            return $app->make(PaymentGatewayManager::class)->driver();
        });
    }
}
