<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Modules\Catalog\Data\ProductData;
use App\Modules\Catalog\Services\ProductService;
use Illuminate\Contracts\View\View;

/**
 * Renders the three Halden pages. Product content is read from the catalogue
 * module on every request, so the page and the API share one source of truth.
 * No business logic belongs here.
 */
final class SiteController extends Controller
{
    public function home(ProductService $service): View
    {
        return view('index', ['bootstrap' => $this->bootstrap($service)]);
    }

    public function cart(ProductService $service): View
    {
        return view('cart', ['bootstrap' => $this->bootstrap($service)]);
    }

    public function checkout(ProductService $service): View
    {
        return view('checkout', ['bootstrap' => $this->bootstrap($service)]);
    }

    public function order(ProductService $service): View
    {
        return view('order', ['bootstrap' => $this->bootstrap($service)]);
    }

    /**
     * Server-rendered state for the browser client. Kept as one array so the
     * Blade @json directive receives a simple expression.
     *
     * @return array<string, mixed>
     */
    private function bootstrap(ProductService $service): array
    {
        return [
            'products' => $service->list()
                ->map(static fn (ProductData $product): array => $product->toArray())
                ->all(),
            'csrf' => csrf_token(),
            'paths' => [
                'home' => url('/'),
                'cartPage' => url('/cart'),
                'checkoutPage' => url('/checkout'),
                'orderPage' => url('/order'),
            ],
        ];
    }
}
