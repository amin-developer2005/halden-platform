<?php

declare(strict_types=1);

namespace App\Modules\Payments\Contracts;

use App\Modules\Payments\Data\PaymentDetails;
use App\Modules\Payments\Data\PaymentIntent;
use App\Modules\Payments\Data\PaymentResult;

/**
 * The seam for future Stripe/PayPal drivers. CheckoutService speaks only to
 * this interface; no payment SDK call appears in the application services.
 */
interface PaymentGatewayInterface
{
    public function name(): string;

    public function supports(string $method): bool;

    public function createIntent(PaymentDetails $details): PaymentIntent;

    public function capture(PaymentIntent $intent): PaymentResult;
}
