<?php

use App\Http\Responses\ApiResponse;
use App\Modules\Shared\Exceptions\DomainException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // The JSON endpoints live on the web middleware group on purpose:
        // sessions and Laravel's CSRF token protection stay active.
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $isJsonEndpoint = static fn (Request $request): bool => $request->is([
            'api/*', 'products*', 'cart*', 'checkout*', 'orders*', 'csrf-token',
        ]) || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($isJsonEndpoint);

        // Every domain error uses the same envelope as successful responses.
        $exceptions->render(static function (DomainException $exception, Request $request) use ($isJsonEndpoint) {
            if (! $isJsonEndpoint($request)) {
                return null;
            }

            return ApiResponse::error(
                $exception->errorCode(),
                $exception->getMessage(),
                $exception->status(),
                $exception->details(),
            );
        });

        $exceptions->render(static function (ValidationException $exception, Request $request) use ($isJsonEndpoint) {
            if (! $isJsonEndpoint($request)) {
                return null;
            }

            return ApiResponse::error(
                'validation_failed',
                'The given data was invalid.',
                422,
                ['errors' => $exception->errors()],
            );
        });

        $exceptions->render(static function (AuthenticationException $exception, Request $request) use ($isJsonEndpoint) {
            if (! $isJsonEndpoint($request)) {
                return null;
            }

            return ApiResponse::error('unauthenticated', 'Authentication is required.', 401);
        });

        $exceptions->render(static function (HttpExceptionInterface $exception, Request $request) use ($isJsonEndpoint) {
            if (! $isJsonEndpoint($request)) {
                return null;
            }

            $status = $exception->getStatusCode();

            $code = match ($status) {
                404 => 'not_found',
                419 => 'csrf_token_mismatch',
                default => 'http_error',
            };

            return ApiResponse::error(
                $code,
                $exception->getMessage() !== '' ? $exception->getMessage() : 'The request could not be completed.',
                $status,
            );
        });

        // Last-resort JSON shape. Guards prevent it from shadowing the specific
        // renderers above regardless of registration order.
        $exceptions->render(static function (Throwable $exception, Request $request) use ($isJsonEndpoint) {
            if (! $isJsonEndpoint($request)) {
                return null;
            }

            if ($exception instanceof DomainException
                || $exception instanceof ValidationException
                || $exception instanceof AuthenticationException
                || $exception instanceof HttpExceptionInterface) {
                return null;
            }

            report($exception);

            return ApiResponse::error('internal_error', 'An unexpected error occurred.', 500);
        });
    })->create();
