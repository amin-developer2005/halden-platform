<?php

declare(strict_types=1);

namespace App\Modules\Payments\Enums;

enum PaymentStatus: string
{
    case RequiresConfirmation = 'requires_confirmation';
    case Captured = 'captured';
    case Declined = 'declined';
}
