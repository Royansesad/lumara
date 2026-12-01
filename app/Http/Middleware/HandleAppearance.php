<?php

namespace App\Http\Middleware;

use App\Models\UserPreference;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

class HandleAppearance
{
    private const ALLOWED = ['light', 'dark', 'system'];

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $preference = $request->user()?->preference()->first();
        $appearance = $request->cookie('appearance');

        if (! in_array($appearance, self::ALLOWED, true)) {
            $appearance = $preference instanceof UserPreference ? $preference->theme : 'system';
        }

        View::share([
            'appearance' => in_array($appearance, self::ALLOWED, true) ? $appearance : 'system',
            'accent' => (string) data_get($preference, 'accent', 'violet'),
            'density' => (string) data_get($preference, 'density', 'comfortable'),
            'reduceMotion' => (bool) data_get($preference, 'reduce_motion', false),
            'editorFont' => (string) data_get($preference, 'editor_font', 'geist'),
            'highContrast' => (bool) data_get($preference, 'high_contrast', false),
            'quickLauncher' => (bool) data_get($preference, 'quick_launcher', true),
        ]);

        return $next($request);
    }
}
