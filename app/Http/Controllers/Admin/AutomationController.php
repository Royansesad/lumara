<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AutomationRule;
use App\Services\AdminAudit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Inertia\Inertia;
use Inertia\Response;

class AutomationController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function index(): Response
    {
        return Inertia::render('admin/automation', [
            'automations' => AutomationRule::query()
                ->orderBy('id')
                ->get()
                ->map(fn (AutomationRule $rule): array => [
                    'id' => $rule->id,
                    'name' => $rule->name,
                    'action' => $rule->action,
                    'action_label' => AutomationRule::actionLabel($rule->action),
                    'schedule' => $rule->schedule,
                    'status' => $rule->status,
                    'runs' => $rule->runs,
                    'last_run_at' => $rule->last_run_at?->diffForHumans(),
                ])
                ->all(),
            'actions' => collect(AutomationRule::ACTIONS)
                ->map(fn (array $action, string $key): array => [
                    'value' => $key,
                    'label' => $action['label'],
                    'description' => $action['description'],
                ])
                ->values()
                ->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'action' => ['required', 'string', 'in:'.implode(',', array_keys(AutomationRule::ACTIONS))],
            'schedule' => ['required', 'string', 'max:60'],
            'status' => ['sometimes', 'string', 'in:aktif,dijeda'],
        ]);

        $rule = AutomationRule::query()->create([
            ...$data,
            'status' => $data['status'] ?? AutomationRule::STATUS_ACTIVE,
        ]);

        $this->audit->record($request->user(), 'otomasi.dibuat', "Membuat aturan otomasi {$rule->name}.", $rule);

        return response()->json(['rule' => ['id' => $rule->id, 'name' => $rule->name]]);
    }

    public function update(Request $request, AutomationRule $rule): JsonResponse
    {
        $data = $request->validate([
            'status' => ['sometimes', 'string', 'in:aktif,dijeda'],
            'name' => ['sometimes', 'string', 'max:80'],
            'schedule' => ['sometimes', 'string', 'max:60'],
        ]);

        $rule->update($data);

        $this->audit->record($request->user(), 'otomasi.diperbarui', "Memperbarui aturan otomasi {$rule->name}.", $rule);

        return response()->json(['ok' => true, 'status' => $rule->status]);
    }

    public function destroy(Request $request, AutomationRule $rule): JsonResponse
    {
        $this->audit->record($request->user(), 'otomasi.dihapus', "Menghapus aturan otomasi {$rule->name}.", $rule);

        $rule->delete();

        return response()->json(['deleted' => true]);
    }

    public function run(Request $request, AutomationRule $rule): JsonResponse
    {
        $action = AutomationRule::ACTIONS[$rule->action] ?? null;

        if ($action === null) {
            return response()->json(['message' => 'Aksi otomasi tidak dikenal.'], 422);
        }

        Artisan::call($action['command']);

        $rule->update(['runs' => $rule->runs + 1, 'last_run_at' => now()]);

        $this->audit->record($request->user(), 'otomasi.dijalankan', "Menjalankan aturan otomasi {$rule->name}.", $rule);

        return response()->json([
            'ok' => true,
            'output' => trim(Artisan::output()),
            'runs' => $rule->runs,
            'last_run_at' => $rule->last_run_at?->diffForHumans(),
        ]);
    }

    public function simulate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'action' => ['required', 'string', 'in:'.implode(',', array_keys(AutomationRule::ACTIONS))],
        ]);

        $action = AutomationRule::ACTIONS[$data['action']];

        return response()->json([
            'ok' => true,
            'message' => "Simulasi: {$action['description']} Perintah `{$action['command']}` tidak dijalankan.",
        ]);
    }
}
