<?php

declare(strict_types=1);

return [
    'guest_ttl_days' => (int) env('CART_GUEST_TTL_DAYS', 30),
    'token_header' => 'X-Cart-Token',
    'cookie_name' => 'halden_cart',
];
