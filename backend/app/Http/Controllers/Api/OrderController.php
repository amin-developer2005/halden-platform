<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Modules\Checkout\Contracts\OrderRepositoryInterface;
use App\Modules\Checkout\Data\OrderData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class OrderController extends Controller
{
    public function show(Request $request, OrderRepositoryInterface $orders, string $order): JsonResponse
    {
        $record = $orders->findByNumber($order);

        if ($record === null) {
            abort(404, 'Order not found.');
        }

        $user = $request->user();

        if ($user !== null) {
            if ((int) $record->user_id !== (int) $user->getAuthIdentifier()) {
                abort(404, 'Order not found.');
            }
        } else {
            $email = $request->query('email');
            $email = is_string($email) ? strtolower(trim($email)) : '';

            // guest_email can be null for user orders: never treat an empty
            // query string as a match, otherwise anyone could read those orders.
            if ($email === '' || $record->guest_email === null
                || ! hash_equals(strtolower($record->guest_email), $email)) {
                abort(404, 'Order not found.');
            }
        }

        return ApiResponse::success(OrderData::fromModel($record)->toArray());
    }
}
