<?php

declare(strict_types=1);

use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\SiteController;
use App\Http\Responses\ApiResponse;
use App\Modules\Cart\Services\CartService;
use App\Modules\Catalog\Services\ProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
 * These routes deliberately use the `web` middleware group: CSRF protection
 * and sessions are required. Every response is JSON with one shared envelope.
 */

/* Pages rendered by Laravel from resources/views; assets live in public/.
   URLs are clean: a browser gets the page, an API client (Accept: json) gets the
   JSON cart payload from the same /cart URL. */
Route::get('/', [SiteController::class, 'home'])->name('home');

Route::get('/cart', static function (
    Request $request,
    CartController $api,
    SiteController $site,
    CartService $cartService,
    ProductService $catalogService,
) {
    return $request->wantsJson()
        ? $api->show($request, $cartService)
        : $site->cart($catalogService);
})->name('cart.show');

Route::get('/checkout', [SiteController::class, 'checkout'])->name('checkout.page');
Route::get('/order', [SiteController::class, 'order'])->name('order.page');

/* Old static-looking URLs redirect, so no saved link shows .html again. */
Route::redirect('/cart.html', '/cart', 301);
Route::redirect('/checkout.html', '/checkout', 301);
Route::redirect('/order.html', '/order', 301);

Route::get('/csrf-token', static fn (): JsonResponse => ApiResponse::success(
    ['token' => csrf_token()],
    ['usage' => 'Send this value in the X-CSRF-TOKEN header on POST/PATCH/DELETE requests.'],
))->name('csrf-token');

Route::get('/products', [ProductController::class, 'index'])->name('products.index');

Route::prefix('cart')->group(static function (): void {
    Route::post('/add', [CartController::class, 'add'])->name('cart.add');
    Route::patch('/items/{item}', [CartController::class, 'update'])->whereNumber('item')->name('cart.items.update');
    Route::delete('/items/{item}', [CartController::class, 'remove'])->whereNumber('item')->name('cart.items.remove');
});

Route::prefix('checkout')->group(static function (): void {
    Route::post('/prepare', [CheckoutController::class, 'prepare'])->name('checkout.prepare');
    Route::post('/payment-intent', [CheckoutController::class, 'paymentIntent'])->name('checkout.payment-intent');
    Route::post('/', [CheckoutController::class, 'store'])->name('checkout.store');
});

Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
