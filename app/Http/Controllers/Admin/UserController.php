<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRequest;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\AdminAudit;
use App\Services\UserProvisioner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function index(Request $request): Response
    {
        $filters = [
            'q' => $request->string('q')->toString(),
            'plan' => $request->string('plan')->toString(),
            'status' => $request->string('status')->toString(),
        ];

        return Inertia::render('admin/users', [
            'users' => User::query()
                ->when($filters['q'] !== '', fn ($query) => $query->where(fn ($inner) => $inner->where('name', 'like', "%{$filters['q']}%")->orWhere('email', 'like', "%{$filters['q']}%")->orWhere('workspace_tag', 'like', "%{$filters['q']}%")))
                ->when($filters['plan'] !== '', fn ($query) => $query->whereHas('subscription.plan', fn ($plan) => $plan->where('slug', $filters['plan'])))
                ->when($filters['status'] === 'active', fn ($query) => $query->where('is_active', true))
                ->when($filters['status'] === 'inactive', fn ($query) => $query->where('is_active', false))
                ->with('subscription.plan')
                ->latest()
                ->paginate(12)
                ->withQueryString()
                ->through(fn (User $user): array => $this->row($user)),
            'filters' => $filters,
            'plans' => Plan::query()->orderBy('sort')->get(['id', 'name', 'slug', 'token_limit', 'price_monthly']),
        ]);
    }

    public function store(Request $request, UserProvisioner $provisioner): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'role' => ['required', 'string', 'in:'.implode(',', User::assignableRoles())],
            'plan_id' => ['nullable', 'integer', 'exists:plans,id'],
            'password' => ['nullable', 'string', 'min:8', 'max:72'],
        ]);

        $result = $provisioner->create($data);
        $user = $result['user'];

        $this->audit->record($request->user(), 'pengguna.dibuat', "Menambahkan pengguna {$user->name} ({$user->email}).", $user);

        return response()->json([
            'user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email],
            'temporary_password' => empty($data['password']) ? $result['password'] : null,
        ]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'role' => ['sometimes', 'string', 'in:'.implode(',', User::assignableRoles())],
            'plan_id' => ['sometimes', 'integer', 'exists:plans,id'],
            'is_active' => ['sometimes', 'boolean'],
            'workspace_tag' => ['sometimes', 'nullable', 'string', 'max:40'],
        ]);

        if ($request->user()?->is($user) && isset($data['role']) && $data['role'] !== 'admin') {
            return response()->json(['message' => 'Anda tidak dapat menurunkan peran akun sendiri.'], 422);
        }

        if ($request->user()?->is($user) && array_key_exists('is_active', $data) && $data['is_active'] === false) {
            return response()->json(['message' => 'Anda tidak dapat menonaktifkan akun sendiri.'], 422);
        }

        if (isset($data['role'])) {
            $user->update(['role' => $data['role']]);
        }

        if (array_key_exists('is_active', $data)) {
            $user->update(['is_active' => $data['is_active']]);
        }

        if (array_key_exists('workspace_tag', $data)) {
            $user->update(['workspace_tag' => $data['workspace_tag']]);
        }

        if (isset($data['plan_id'])) {
            Subscription::query()->updateOrCreate(
                ['user_id' => $user->id],
                ['plan_id' => $data['plan_id'], 'status' => 'active', 'started_at' => now(), 'renews_at' => now()->addMonth()],
            );
        }

        $this->audit->record($request->user(), 'pengguna.diperbarui', "Memperbarui akun {$user->name}.", $user);

        return response()->json(['ok' => true, 'user' => $this->row($user->fresh()->load('subscription.plan'))]);
    }

    public function bulk(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:users,id'],
            'action' => ['required', 'string', 'in:plan,tag,activate,deactivate'],
            'plan_id' => ['required_if:action,plan', 'integer', 'exists:plans,id'],
            'tag' => ['required_if:action,tag', 'nullable', 'string', 'max:40'],
        ]);

        $targets = User::query()->whereIn('id', $data['ids'])->get();
        $actor = $request->user();
        $updated = 0;

        foreach ($targets as $target) {
            if (in_array($data['action'], ['deactivate'], true) && $actor?->is($target)) {
                continue;
            }

            match ($data['action']) {
                'plan' => Subscription::query()->updateOrCreate(
                    ['user_id' => $target->id],
                    ['plan_id' => $data['plan_id'], 'status' => 'active', 'started_at' => now(), 'renews_at' => now()->addMonth()],
                ),
                'tag' => $target->update(['workspace_tag' => $data['tag'] ?? null]),
                'activate' => $target->update(['is_active' => true]),
                'deactivate' => $target->update(['is_active' => false]),
                default => null,
            };

            $updated++;
        }

        $label = match ($data['action']) {
            'plan' => 'mengubah paket',
            'tag' => 'menandai workspace',
            'activate' => 'mengaktifkan',
            'deactivate' => 'menonaktifkan',
            default => 'memperbarui',
        };

        $this->audit->record($actor, 'pengguna.bulk', "Tindakan massal {$label} untuk {$updated} pengguna.");

        return response()->json(['ok' => true, 'updated' => $updated]);
    }

    /**
     * @return array<string, mixed>
     */
    private function row(User $user): array
    {
        $plan = data_get($user, 'subscription.plan');
        $tokenLimit = (int) ($plan->token_limit ?? 50000);
        $tokens = (int) AiRequest::query()->where('user_id', $user->id)->sum(DB::raw('tokens_in + tokens_out'));
        $percent = $tokenLimit > 0 ? (int) min(100, round($tokens / $tokenLimit * 100)) : 0;

        $series = AiRequest::query()
            ->selectRaw('date(created_at) as day, sum(tokens_in + tokens_out) as tokens')
            ->where('user_id', $user->id)
            ->where('created_at', '>=', now()->subDays(29)->startOfDay())
            ->groupBy('day')
            ->orderBy('day')
            ->get()
            ->map(fn (AiRequest $row): array => [
                'date' => (string) $row->getAttribute('day'),
                'tokens' => (int) $row->getAttribute('tokens'),
            ])
            ->all();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'is_active' => (bool) $user->is_active,
            'workspace_tag' => $user->workspace_tag,
            'plan' => (string) ($plan->name ?? 'Starter'),
            'plan_slug' => (string) ($plan->slug ?? 'starter'),
            'token_limit' => $tokenLimit,
            'tokens' => $tokens,
            'percent' => $percent,
            'usage' => $series,
            'renews_at' => data_get($user, 'subscription.renews_at')?->format('d M Y'),
            'joined_at' => $user->created_at?->format('d M Y'),
            'last_active_at' => $user->last_seen_at?->diffForHumans(),
        ];
    }
}
