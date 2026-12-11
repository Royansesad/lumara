<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiModel;
use App\Models\AiProvider;
use App\Models\AiRequest;
use App\Models\User;
use App\Services\AdminAudit;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ModelInfo;
use App\Services\QueueHealth;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class OverviewController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function dashboard(QueueHealth $queue): Response
    {
        $totals = AiRequest::query()
            ->selectRaw('count(*) as requests, sum(case when status = \'success\' then 1 else 0 end) as successful, coalesce(sum(tokens_in + tokens_out), 0) as tokens, coalesce(sum(cost), 0) as cost, coalesce(sum(latency_ms), 0) as latency')
            ->first();

        $distribution = AiRequest::query()
            ->select('model_slug', DB::raw('count(*) as total'))
            ->whereNotNull('model_slug')
            ->groupBy('model_slug')
            ->orderByDesc('total')
            ->limit(4)
            ->get();

        $distributionTotal = max(1, (int) $distribution->sum('total'));

        $modelHealth = AiRequest::query()
            ->where('created_at', '>=', now()->subDays(7))
            ->whereNotNull('model_slug')
            ->selectRaw("model_slug, count(*) as total, sum(case when status in ('error', 'failed') then 1 else 0 end) as errors, avg(latency_ms) as latency")
            ->groupBy('model_slug')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn (AiRequest $row): array => [
                'model' => (string) $row->model_slug,
                'total' => (int) $row->getAttribute('total'),
                'errors' => (int) $row->getAttribute('errors'),
                'error_rate' => (int) $row->getAttribute('total') > 0
                    ? (int) round((int) $row->getAttribute('errors') / (int) $row->getAttribute('total') * 100)
                    : 0,
                'latency_ms' => (int) round((float) $row->getAttribute('latency')),
            ])
            ->all();

        $queueHealth = $queue->readiness();
        $stalledGenerations = $queue->stalledGenerations();
        $failedJobs = $queue->failedJobs();

        $alerts = [];

        if ($stalledGenerations > 0) {
            $alerts[] = [
                'tone' => 'danger',
                'title' => 'Generasi menunggu terlalu lama',
                'detail' => $stalledGenerations.' generasi belum diproses lebih dari '.QueueHealth::WARNING_MINUTES.' menit — periksa worker antrean.',
            ];
        }

        if (! $queueHealth['ready']) {
            $alerts[] = [
                'tone' => 'danger',
                'title' => 'Worker antrean tidak berjalan',
                'detail' => $queueHealth['detail'],
            ];
        }

        if ($failedJobs > 0) {
            $alerts[] = [
                'tone' => 'warning',
                'title' => 'Ada job gagal di antrean',
                'detail' => $failedJobs.' job tercatat di failed_jobs. Jalankan `php artisan queue:failed` untuk meninjau.',
            ];
        }

        $readiness = [
            ['label' => 'Kunci platform AI', 'ready' => filled(config('services.openai.key')), 'detail' => (string) config('services.openai.base_url')],
            ['label' => 'Queue worker', ...$queueHealth],
            ['label' => 'Realtime (Reverb)', 'ready' => filled(config('reverb.apps.apps.0.key') ?? null), 'detail' => 'driver: '.config('broadcasting.default')],
            ['label' => 'Penyimpanan', 'ready' => is_writable(storage_path('app')), 'detail' => 'storage/app'],
            ['label' => 'Cache', 'ready' => $this->cacheReady(), 'detail' => 'driver: '.config('cache.default')],
        ];

        $trend = collect(range(6, 0))->map(function (int $daysAgo): array {
            $day = Carbon::today()->subDays($daysAgo);

            return [
                'date' => $day->translatedFormat('d M'),
                'tokens' => (int) AiRequest::query()->whereDate('created_at', $day)->sum(DB::raw('tokens_in + tokens_out')),
            ];
        });

        return Inertia::render('admin/dashboard', [
            'metrics' => [
                'requests' => (int) ($totals?->getAttribute('requests') ?? 0),
                'tokens' => (int) ($totals?->getAttribute('tokens') ?? 0),
                'cost' => (float) ($totals?->getAttribute('cost') ?? 0),
                'users' => User::query()->count(),
                'active_models' => AiModel::query()->where('is_active', true)->count(),
                'compute_hours' => round((int) ($totals?->getAttribute('latency') ?? 0) / 3_600_000, 1),
                'success_rate' => (int) ($totals?->getAttribute('requests') ?? 0) > 0
                    ? (int) round((int) $totals?->getAttribute('successful') / (int) $totals?->getAttribute('requests') * 100)
                    : 0,
            ],
            'distribution' => $distribution->map(function (AiRequest $row) use ($distributionTotal): array {
                $total = (int) $row->getAttribute('total');

                return [
                    'model' => $row->model_slug,
                    'total' => $total,
                    'percent' => (int) round($total / $distributionTotal * 100),
                ];
            })->all(),
            'trend' => $trend->all(),
            'modelHealth' => $modelHealth,
            'readiness' => $readiness,
            'alerts' => $alerts,
            'recent' => AiRequest::query()->with('user:id,name')->latest()->limit(20)->get()->map(fn (AiRequest $request): array => [
                'id' => $request->id,
                'user' => (string) data_get($request, 'user.name', 'Sistem'),
                'model' => $request->model_slug,
                'kind' => $request->kind,
                'tokens' => $request->tokens_in + $request->tokens_out,
                'tokens_in' => $request->tokens_in,
                'tokens_out' => $request->tokens_out,
                'cost' => (float) $request->cost,
                'created_at' => $request->created_at?->diffForHumans(),
            ])->all(),
        ]);
    }

    /**
     * Pastikan cache benar-benar bisa menulis dan membaca, bukan hanya terkonfigurasi.
     */
    private function cacheReady(): bool
    {
        $key = 'admin.readiness.'.now()->getTimestampMs();

        try {
            Cache::put($key, 'ok', 10);
            $ready = Cache::get($key) === 'ok';
            Cache::forget($key);

            return $ready;
        } catch (\Throwable) {
            return false;
        }
    }

    public function models(): Response
    {
        return Inertia::render('admin/models', [
            'models' => AiModel::query()->orderBy('sort')->get()->map(fn (AiModel $model): array => [
                'id' => $model->id,
                'slug' => $model->slug,
                'label' => $model->label,
                'family' => $model->family,
                'version' => $model->version,
                'kind' => $model->kind,
                'provider_preset' => $model->provider_preset,
                'context_window' => $model->context_window,
                'input_cost_per_1k' => (float) $model->input_cost_per_1k,
                'output_cost_per_1k' => (float) $model->output_cost_per_1k,
                'is_active' => $model->is_active,
                'is_default' => $model->is_default,
                'description' => $model->description,
                'requests' => AiRequest::query()->where('model_slug', $model->slug)->count(),
                'health' => $this->modelHealth($model),
            ])->all(),
        ]);
    }

    public function updateModel(Request $request, AiModel $model): JsonResponse
    {
        $data = $request->validate([
            'is_active' => ['sometimes', 'boolean'],
            'is_default' => ['sometimes', 'boolean'],
            'input_cost_per_1k' => ['sometimes', 'numeric', 'min:0'],
            'output_cost_per_1k' => ['sometimes', 'numeric', 'min:0'],
        ]);

        $model->update($data);

        if ($model->is_default) {
            AiModel::query()->whereKeyNot($model->id)->update(['is_default' => false]);
        }

        $this->audit->record($request->user(), 'model.diperbarui', "Memperbarui konfigurasi model {$model->label}.", $model);

        return response()->json(['ok' => true]);
    }

    public function availableModels(Request $request, AiManager $ai): JsonResponse
    {
        try {
            $models = $ai->modelsFor($ai->credentialsFor($request->user()));
        } catch (AiException $exception) {
            return response()->json(['models' => [], 'message' => $exception->getMessage()]);
        }

        $installed = AiModel::query()->pluck('slug')->all();

        return response()->json([
            'models' => array_map(fn (ModelInfo $model): array => [
                'slug' => $model->id,
                'label' => $model->label,
                'kind' => $model->kind,
                'context_window' => $model->contextWindow,
                'installed' => in_array($model->id, $installed, true),
            ], array_slice($models, 0, 300)),
        ]);
    }

    public function storeModel(Request $request, AiManager $ai): JsonResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:120'],
            'label' => ['required', 'string', 'max:120'],
            'kind' => ['nullable', 'string', 'in:chat,image,embedding,audio,video,moderation'],
            'context_window' => ['nullable', 'integer', 'min:0'],
            'provider_preset' => ['nullable', 'string', 'in:'.implode(',', [...array_keys(AiProvider::PRESETS), 'platform'])],
        ]);

        $preset = $data['provider_preset'] ?? null;

        if ($preset === null) {
            try {
                $preset = $ai->credentialsFor($request->user())->preset;
            } catch (AiException) {
                $preset = 'openai';
            }
        }

        $model = AiModel::query()->updateOrCreate(
            ['slug' => $data['slug']],
            [
                'provider_preset' => $preset,
                'label' => $data['label'],
                'kind' => $data['kind'] ?? 'chat',
                'context_window' => $data['context_window'] ?? null,
                'is_active' => true,
                'sort' => (int) AiModel::query()->max('sort') + 1,
            ],
        );

        return response()->json(['model' => ['id' => $model->id, 'slug' => $model->slug]]);
    }

    public function testModel(Request $request, AiModel $model, AiManager $ai): JsonResponse
    {
        $startedAt = microtime(true);

        try {
            $result = $ai->clientFor($request->user())->chat(
                [['role' => 'user', 'content' => 'Balas dengan satu kata: siap']],
                $model->slug,
                ['max_tokens' => 24, 'temperature' => 0],
            );
        } catch (AiException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        return response()->json([
            'ok' => true,
            'latency_ms' => (int) round((microtime(true) - $startedAt) * 1000),
            'reply' => $result['content'],
            'tokens' => $result['usage']->promptTokens + $result['usage']->completionTokens,
        ]);
    }

    /**
     * @return array{total: int, errors: int, error_rate: int, success_rate: int, latency_ms: int}
     */
    private function modelHealth(AiModel $model): array
    {
        $row = AiRequest::query()
            ->where('model_slug', $model->slug)
            ->where('created_at', '>=', now()->subDay())
            ->selectRaw("count(*) as total, sum(case when status in ('error', 'failed') then 1 else 0 end) as errors, avg(latency_ms) as latency")
            ->first();

        $total = (int) ($row->total ?? 0);
        $errors = (int) ($row->errors ?? 0);

        return [
            'total' => $total,
            'errors' => $errors,
            'error_rate' => $total > 0 ? (int) round($errors / $total * 100) : 0,
            'success_rate' => $total > 0 ? (int) round(($total - $errors) / $total * 100) : 100,
            'latency_ms' => (int) round((float) ($row->latency ?? 0)),
        ];
    }

    public function requests(Request $request): Response
    {
        $filters = $request->only(['status', 'kind', 'q', 'range']);
        $days = in_array((int) ($filters['range'] ?? 30), [7, 30, 90], true) ? (int) ($filters['range'] ?? 30) : 30;
        $filters['range'] = $days;

        $requests = AiRequest::query()
            ->with('user:id,name')
            ->where('created_at', '>=', now()->subDays($days))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['kind'] ?? null, fn ($query, $kind) => $query->where('kind', $kind))
            ->when($filters['q'] ?? null, fn ($query, $term) => $query->where(fn ($inner) => $inner->where('model_slug', 'like', "%{$term}%")->orWhereHas('user', fn ($user) => $user->where('name', 'like', "%{$term}%"))))
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn (AiRequest $row): array => [
                'id' => $row->id,
                'user' => (string) data_get($row, 'user.name', 'Sistem'),
                'model' => $row->model_slug,
                'preset' => $row->preset,
                'kind' => $row->kind,
                'tokens_in' => $row->tokens_in,
                'tokens_out' => $row->tokens_out,
                'cost' => (float) $row->cost,
                'latency_ms' => $row->latency_ms,
                'status' => $row->status,
                'error' => $row->error,
                'created_at' => $row->created_at?->format('d M Y H:i'),
            ]);

        $trend = collect(range($days - 1, 0))->map(function (int $daysAgo): array {
            $day = Carbon::today()->subDays($daysAgo);

            return [
                'date' => $day->translatedFormat('d M'),
                'requests' => (int) AiRequest::query()->whereDate('created_at', $day)->count(),
                'cost' => (float) AiRequest::query()->whereDate('created_at', $day)->sum('cost'),
            ];
        });

        return Inertia::render('admin/requests', [
            'requests' => $requests,
            'trend' => $trend->all(),
            'filters' => $filters,
            'totals' => [
                'requests' => AiRequest::query()->count(),
                'cost' => (float) AiRequest::query()->sum('cost'),
                'tokens' => (int) AiRequest::query()->sum(DB::raw('tokens_in + tokens_out')),
            ],
        ]);
    }
}
