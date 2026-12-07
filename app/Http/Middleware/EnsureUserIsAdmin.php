<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(
            $request->user()?->hasPermission('view') === true,
            403,
            'Area ini hanya untuk peran dengan akses workspace.',
        );

        return $next($request);
    }
}
