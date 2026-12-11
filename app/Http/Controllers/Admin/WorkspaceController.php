<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\RolePermission;
use App\Models\User;
use App\Models\WorkspaceSetting;
use App\Services\AdminAudit;
use App\Services\UserProvisioner;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class WorkspaceController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function index(Request $request): Response
    {
        RolePermission::ensureDefaults();

        $roles = RolePermission::query()->orderBy('sort')->get();
        $roleCounts = User::query()->selectRaw('role, count(*) as total')->groupBy('role')->pluck('total', 'role');
        $ownerId = (int) WorkspaceSetting::value('workspace_owner_id', (string) User::query()->where('role', 'admin')->value('id'));
        $owner = User::query()->find($ownerId);

        return Inertia::render('admin/settings', [
            'roles' => $roles->map(fn (RolePermission $role): array => [
                'role' => $role->role,
                'label' => $role->label,
                'description' => $role->description,
                'users' => (int) ($roleCounts[$role->role] ?? 0),
                'can_view' => $role->can_view,
                'can_edit' => $role->can_edit,
                'can_delete' => $role->can_delete,
                'is_locked' => $role->is_locked,
            ])->all(),
            'users' => User::query()->latest()->limit(12)->get(['id', 'name', 'email', 'role', 'is_active', 'workspace_tag']),
            'activity' => $this->activityQuery($this->activityFilters($request))
                ->paginate(10)
                ->withQueryString()
                ->through(fn (AdminActivityLog $log): array => [
                    'id' => $log->id,
                    'time' => $log->created_at?->format('d M Y, H:i'),
                    'user' => (string) data_get($log, 'user.name', 'Sistem'),
                    'action' => $log->description,
                    'module' => str($log->action)->before('.')->headline()->toString(),
                ]),
            'activityFilters' => $this->activityFilters($request),
            'activityModules' => $this->activityModules(),
            'settings' => [
                'two_factor_required' => WorkspaceSetting::flag('two_factor_required'),
                'owner_id' => $owner?->id,
                'owner_name' => $owner?->name,
            ],
        ]);
    }

    public function exportActivity(Request $request): StreamedResponse
    {
        $filters = $this->activityFilters($request);
        $logs = $this->activityQuery($filters)->limit(5000)->get();

        return response()->streamDownload(function () use ($logs): void {
            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Waktu', 'Modul', 'Pengguna', 'Aktivitas']);

            foreach ($logs as $log) {
                fputcsv($handle, [
                    $log->created_at?->format('d M Y H:i'),
                    str($log->action)->before('.')->headline()->toString(),
                    data_get($log, 'user.name', 'Sistem'),
                    $log->description,
                ]);
            }

            fclose($handle);
        }, 'log-aktivitas-admin-'.now()->format('Y-m-d').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array{q: string, module: string, range: int}
     */
    private function activityFilters(Request $request): array
    {
        $range = (int) $request->input('range', 0);

        return [
            'q' => $request->string('q')->toString(),
            'module' => $request->string('module')->toString(),
            'range' => in_array($range, [1, 7, 30, 90], true) ? $range : 0,
        ];
    }

    /**
     * @param  array{q: string, module: string, range: int}  $filters
     * @return Builder<AdminActivityLog>
     */
    private function activityQuery(array $filters): Builder
    {
        return AdminActivityLog::query()
            ->with('user:id,name')
            ->when($filters['q'] !== '', fn (Builder $query) => $query->where(fn (Builder $inner) => $inner
                ->where('description', 'like', '%'.$filters['q'].'%')
                ->orWhereHas('user', fn (Builder $user) => $user->where('name', 'like', '%'.$filters['q'].'%'))))
            ->when($filters['module'] !== '', fn (Builder $query) => $query->where('action', 'like', $filters['module'].'.%'))
            ->when($filters['range'] > 0, fn (Builder $query) => $query->where('created_at', '>=', now()->subDays($filters['range'])))
            ->latest();
    }

    /**
     * @return list<string>
     */
    private function activityModules(): array
    {
        return array_values(AdminActivityLog::query()
            ->distinct()
            ->pluck('action')
            ->map(fn (string $action): string => str($action)->before('.')->toString())
            ->unique()
            ->sort()
            ->all());
    }

    public function updateRole(Request $request, RolePermission $role): JsonResponse
    {
        if ($role->is_locked) {
            return response()->json(['message' => 'Peran Pemilik dikunci dan tidak dapat diubah.'], 422);
        }

        $data = $request->validate([
            'can_view' => ['required', 'boolean'],
            'can_edit' => ['required', 'boolean'],
            'can_delete' => ['required', 'boolean'],
        ]);

        $role->update($data);

        $this->audit->record($request->user(), 'peran.diperbarui', "Memperbarui izin peran {$role->label}.", $role);

        return response()->json(['ok' => true, 'role' => $role->only(['role', 'can_view', 'can_edit', 'can_delete'])]);
    }

    public function updateSecurity(Request $request): JsonResponse
    {
        $data = $request->validate([
            'two_factor_required' => ['required', 'boolean'],
        ]);

        WorkspaceSetting::put('two_factor_required', $data['two_factor_required'] ? '1' : '0');

        $this->audit->record(
            $request->user(),
            'keamanan.diperbarui',
            'Kebijakan 2FA workspace '.($data['two_factor_required'] ? 'diwajibkan' : 'dibuat opsional').'.',
        );

        return response()->json(['ok' => true, 'two_factor_required' => $data['two_factor_required']]);
    }

    public function invite(Request $request, UserProvisioner $provisioner): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'role' => ['required', 'string', 'in:'.implode(',', User::assignableRoles())],
            'name' => ['nullable', 'string', 'max:80'],
        ]);

        $result = $provisioner->create([
            'name' => $data['name'] ?? str((string) $data['email'])->before('@')->headline()->toString(),
            'email' => $data['email'],
            'role' => $data['role'],
        ]);

        Password::sendResetLink(['email' => $result['user']->email]);

        $this->audit->record($request->user(), 'anggota.diundang', "Mengundang {$result['user']->email} sebagai {$data['role']}.", $result['user']);

        return response()->json([
            'ok' => true,
            'message' => "Undangan dibuat untuk {$result['user']->email}. Tautan atur kata sandi telah dikirim.",
            'temporary_password' => $result['password'],
            'user' => ['id' => $result['user']->id, 'name' => $result['user']->name, 'email' => $result['user']->email],
        ]);
    }

    public function transferOwnership(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $target = User::query()->whereKey($data['user_id'])->firstOrFail();

        if (! $target->isAdmin()) {
            $target->update(['role' => 'admin']);
        }

        WorkspaceSetting::put('workspace_owner_id', (string) $target->id);

        $this->audit->record($request->user(), 'kepemilikan.dialihkan', "Mengalihkan kepemilikan workspace ke {$target->name}.", $target);

        return response()->json(['ok' => true, 'owner' => ['id' => $target->id, 'name' => $target->name]]);
    }
}
