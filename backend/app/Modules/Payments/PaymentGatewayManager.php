<?php

declare(strict_types=1);

namespace App\Modules\Payments;

use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use Illuminate\Container\Container;
use InvalidArgumentException;

/** Resolves the configured driver from config/payments.php at call time. */
final class PaymentGatewayManager
{
    public function __construct(private readonly Container $container)
    {
    }

    public function driver(?string $name = null): PaymentGatewayInterface
    {
        $name ??= (string) config('payments.default', 'simulated');
        $config = config("payments.drivers.{$name}");

        if (! is_array($config) || ! isset($config['class'])) {
            throw new InvalidArgumentException("Payment driver [{$name}] is not configured.");
        }

        $driver = $this->container->make($config['class']);

        if (! $driver instanceof PaymentGatewayInterface) {
            throw new InvalidArgumentException("Payment driver [{$name}] must implement PaymentGatewayInterface.");
        }

        return $driver;
    }

    public function available(): array
    {
        return array_keys((array) config('payments.drivers', []));
    }
}
