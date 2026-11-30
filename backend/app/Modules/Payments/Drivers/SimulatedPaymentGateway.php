<?php

declare(strict_types=1);

namespace App\Modules\Payments\Drivers;

use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\Data\PaymentDetails;
use App\Modules\Payments\Data\PaymentIntent;
use App\Modules\Payments\Data\PaymentResult;
use App\Modules\Payments\Enums\PaymentStatus;
use Illuminate\Support\Str;

/**
 * Demo driver: deterministic interface, no network and no real money.
 * Set PAYMENT_SIMULATE_DECLINE=true (or use method "decline") to exercise
 * the failure path in a demo.
 */
final class SimulatedPaymentGateway implements PaymentGatewayInterface
{
    public function name(): string
    {
        return 'simulated';
    }

    public function supports(string $method): bool
    {
        $methods = config('payments.drivers.simulated.methods', ['simulated_card']);

        return in_array($method, $methods, true) || $method === 'decline';
    }

    public function createIntent(PaymentDetails $details): PaymentIntent
    {
        $shouldDecline = (bool) config('payments.simulate_decline', false)
            || $details->method === 'decline';

        return new PaymentIntent(
            id: 'sim_intent_'.Str::lower(Str::random(18)),
            gateway: $this->name(),
            status: PaymentStatus::RequiresConfirmation,
            clientSecret: 'sim_secret_'.Str::random(32),
            amount: $details->amount,
            metadata: ['simulate_decline' => $shouldDecline],
        );
    }

    public function capture(PaymentIntent $intent): PaymentResult
    {
        if (($intent->metadata['simulate_decline'] ?? false) === true) {
            return new PaymentResult(
                status: PaymentStatus::Declined,
                gateway: $this->name(),
                transactionId: null,
                failureReason: 'Simulated decline (no real transaction was attempted).',
                amount: $intent->amount,
            );
        }

        return new PaymentResult(
            status: PaymentStatus::Captured,
            gateway: $this->name(),
            transactionId: 'sim_pay_'.Str::lower(Str::random(18)),
            failureReason: null,
            amount: $intent->amount,
        );
    }
}
