<?php

declare(strict_types=1);

return [
    /*
    |--------------------------------------------------------------------------
    | Default currency
    |--------------------------------------------------------------------------
    |
    | All prices are stored as integer minor units. The Halden Arc is sold in
    | USD on the current site; change this only when the owner confirms a
    | different currency (historical rows keep their own currency column).
    |
    */
    'currency' => env('PAYMENT_CURRENCY', 'USD'),

    /*
    |--------------------------------------------------------------------------
    | Default payment driver
    |--------------------------------------------------------------------------
    |
    | Only the simulated driver exists in this demo. A real Stripe/PayPal
    | driver can be registered below and selected with PAYMENT_DRIVER without
    | touching controllers, services or repositories.
    |
    */
    'default' => env('PAYMENT_DRIVER', 'simulated'),

    /*
    | Demo switch: force the simulated gateway to decline a capture. Used by
    | the test suite and by manual demos of the failure path.
    */
    'simulate_decline' => env('PAYMENT_SIMULATE_DECLINE', false),

    'drivers' => [
        'simulated' => [
            'class' => \App\Modules\Payments\Drivers\SimulatedPaymentGateway::class,
            'methods' => ['simulated_card'],
            'label' => 'Simulated (demo, no real transactions)',
        ],

        // Future drivers, e.g.:
        // 'stripe' => [
        //     'class' => \App\Modules\Payments\Drivers\StripePaymentGateway::class,
        //     'methods' => ['card'],
        //     'label' => 'Stripe',
        // ],
    ],
];
