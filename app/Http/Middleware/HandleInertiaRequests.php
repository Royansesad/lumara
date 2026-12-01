<?php

namespace App\Http\Middleware;

use App\Services\RealtimeAvailability;
use App\Services\UsageSummary;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'headline' => $user->headline,
                    'last_seen_at' => $user->last_seen_at?->translatedFormat('d M Y'),
                    'bio' => $user->bio,
                    'avatar_url' => filled($user->avatar_path) ? Storage::disk('public')->url($user->avatar_path) : null,
                    'initials' => str($user->name)->explode(' ')->take(2)->map(fn (string $part): string => mb_substr($part, 0, 1))->implode(''),
                    'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                    'created_at' => $user->created_at?->toIso8601String(),
                ] : null,
            ],
            'workspace' => $user ? app(UsageSummary::class)->forUser($user) : null,
            'realtime' => fn (): array => [
                'enabled' => app(RealtimeAvailability::class)->enabled(),
            ],
            'unreadNotifications' => $user ? $user->unreadNotifications()->count() : 0,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
            ],
        ];
    }
}
