<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class PlaceOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'checkout_id' => ['required', 'string', 'max:60'],
            'payment_intent_id' => ['required', 'string', 'max:120'],
        ];
    }
}
