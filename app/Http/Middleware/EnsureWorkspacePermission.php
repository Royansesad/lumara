<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWorkspacePermission
{
    public function handle(Request $request, Closure $next, string $capability = 'view'): Response
    {
        abort_unless(
            $request->user()?->hasPermission($capability) === true,
            403,
            'Peran Anda tidak memiliki izin "'.$capability.'" pada area ini.',
        );

        return $next($request);
    }
}
