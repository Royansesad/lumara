<?php

namespace App\Http\Middleware;

use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $plain = $request->bearerToken();

        if (! is_string($plain) || $plain === '') {
            abort(401, 'Token API tidak ditemukan.');
        }

        $token = ApiToken::findValid($plain);

        if ($token === null) {
            abort(401, 'Token API tidak valid atau sudah dicabut.');
        }

        if ($token->user === null || ! $token->user->is_active) {
            abort(403, 'Akun pemilik token tidak aktif.');
        }

        $token->forceFill(['last_used_at' => now()])->save();

        $request->attributes->set('apiToken', $token);

        return $next($request);
    }
}
