<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRequest;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $term = $request->string('q')->toString();

        return Inertia::render('admin/users', [
            'users' => User::query()
                ->when($term !== '', fn ($query) => $query->where(fn ($inner) => $inner->where('name', 'like', "%{$term}%")->orWhere('email', 'like', "%{$term}%")))
                ->with('subscription.plan')
                ->latest()
                ->paginate(12)
                ->withQueryString()
                ->through(fn (User $user): array => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'plan' => (string) data_get($user, 'subscription.plan.name', 'Starter'),
                    'tokens' => (int) AiRequest::query()->where('user_id', $user->id)->sum(DB::raw('tokens_in + tokens_out')),
                    'joined_at' => $user->created_at?->format('d M Y'),
                    'last_active_at' => $user->last_seen_at?->diffForHumans(),
                ]),
            'filters' => ['q' => $term],
            'plans' => Plan::query()->orderBy('sort')->get(['id', 'name', 'slug']),
        ]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'role' => ['sometimes', 'string', 'in:user,admin'],
            'plan_id' => ['sometimes', 'integer', 'exists:plans,id'],
        ]);

        if (isset($data['role'])) {
            $user->update(['role' => $data['role']]);
        }

        if (isset($data['plan_id'])) {
            Subscription::query()->updateOrCreate(
                ['user_id' => $user->id],
                ['plan_id' => $data['plan_id'], 'status' => 'active', 'started_at' => now(), 'renews_at' => now()->addMonth()],
            );
        }

        return response()->json(['ok' => true]);
    }
}
