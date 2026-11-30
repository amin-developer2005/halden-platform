<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class AddCartItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'product_slug' => trim((string) $this->input('product_slug')),
        ]);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'product_slug' => ['required', 'string', 'max:120', 'exists:products,slug,is_active,1'],
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ];
    }
}
