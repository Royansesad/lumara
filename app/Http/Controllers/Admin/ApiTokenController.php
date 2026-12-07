<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRequest;
use App\Models\ApiToken;
use App\Models\Plan;
use App\Services\AdminAudit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ApiTokenController extends Controller
{
    private const ENDPOINTS = [
        'chat' => 'POST /v1/chat/completions',
        'image' => 'POST /v1/images/generations',
        'embedding' => 'POST /v1/embeddings',
        'moderation' => 'POST /v1/moderations',
        'audio' => 'POST /v1/audio/transcriptions',
        'video' => 'POST /v1/videos',
    ];

    public function __construct(private readonly AdminAudit $audit) {}

    public function index(Request $request): Response
    {
        $since = now()->subDays(30);
        $monthStart = now()->startOfMonth();

        $tokens = ApiToken::query()
            ->with('user:id,name')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (ApiToken $token): array => [
                'id' => $token->id,
                'name' => $token->name,
                'prefix' => $token->prefix,
                'last_four' => $token->last_four,
                'status' => $token->status(),
                'created_at' => $token->created_at?->format('d M Y'),
                'last_used_at' => $token->last_used_at?->diffForHumans() ?? 'Belum pernah',
                'revoked_at' => $token->revoked_at?->format('d M Y H:i'),
                'expires_at' => $token->expires_at?->format('d M Y'),
                'abilities' => $token->abilities ?? ['*'],
                'ability_labels' => collect($token->abilities ?? ['*'])
                    ->map(fn (string $ability): string => $ability === '*' ? 'Semua scope' : (ApiToken::ABILITIES[$ability] ?? $ability))
                    ->values()
                    ->all(),
                'owner' => (string) data_get($token, 'user.name', 'Sistem'),
            ])
            ->all();

        $usedTokens = (int) AiRequest::query()->where('created_at', '>=', $monthStart)->sum(DB::raw('tokens_in + tokens_out'));
        $tokenLimit = (int) (Plan::query()->max('token_limit') ?: 1_200_000);
        $totalRequests = (int) AiRequest::query()->where('created_at', '>=', $since)->count();

        $endpoints = AiRequest::query()
            ->selectRaw('kind, count(*) as total')
            ->where('created_at', '>=', $since)
            ->groupBy('kind')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn (AiRequest $row): array => [
                'method' => 'POST',
                'path' => self::ENDPOINTS[(string) $row->kind] ?? 'POST /v1/'.(string) $row->kind,
                'calls' => (int) $row->getAttribute('total'),
                'percent' => $totalRequests > 0 ? (int) round((int) $row->getAttribute('total') / $totalRequests * 100) : 0,
            ])
            ->all();

        $logs = AiRequest::query()
            ->with('apiToken:id,name')
            ->where('created_at', '>=', $since)
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn (AiRequest $row): array => [
                'time' => $row->created_at?->format('H:i:s'),
                'token' => data_get($row, 'apiToken.name'),
                'endpoint' => self::ENDPOINTS[(string) $row->kind] ?? 'POST /v1/'.(string) $row->kind,
                'status' => match ($row->status) {
                    'success' => '200 OK',
                    'pending' => '202 Accepted',
                    default => '500 Error',
                },
                'tone' => match ($row->status) {
                    'success' => 'bg-[#e3f4ea] text-[#2f9e63]',
                    'pending' => 'bg-[#fdf3dd] text-[#b07818]',
                    default => 'bg-[#fdeaea] text-[#c2413a]',
                },
                'latency' => number_format((int) $row->latency_ms, 0, ',', '.').' ms',
            ])
            ->all();

        return Inertia::render('admin/api', [
            'baseUrl' => url('/api/v1'),
            'tokens' => $tokens,
            'ability_options' => collect(ApiToken::ABILITIES)
                ->map(fn (string $label, string $value): array => ['value' => $value, 'label' => $label])
                ->values()
                ->all(),
            'usage' => [
                'used' => $usedTokens,
                'limit' => $tokenLimit,
                'percent' => $tokenLimit > 0 ? (int) min(100, round($usedTokens / $tokenLimit * 100)) : 0,
                'requests_last_hour' => (int) AiRequest::query()->where('created_at', '>=', now()->subHour())->count(),
                'cycle' => now()->startOfMonth()->addMonth()->translatedFormat('d M Y'),
            ],
            'endpoints' => $endpoints,
            'total_requests' => $totalRequests,
            'average_latency' => (int) round((float) AiRequest::query()->where('created_at', '>=', $since)->avg('latency_ms')),
            'logs' => $logs,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'expires_in_days' => ['nullable', 'integer', 'min:1', 'max:365'],
            'abilities' => ['sometimes', 'array', 'min:1'],
            'abilities.*' => ['string', 'in:'.implode(',', array_keys(ApiToken::ABILITIES))],
        ]);

        $user = $request->user();

        abort_if($user === null, 401);

        $abilities = array_values($data['abilities'] ?? []);
        $expiresAt = filled($data['expires_in_days'] ?? null)
            ? now()->addDays((int) $data['expires_in_days'])
            : null;

        $result = ApiToken::issue($user, $data['name'], $expiresAt, $abilities === [] ? ['*'] : $abilities);

        $this->audit->record($request->user(), 'api.dibuat', "Membuat kunci API {$data['name']}.", $result['token']);

        return response()->json([
            'plain' => $result['plain'],
            'token' => [
                'id' => $result['token']->id,
                'name' => $result['token']->name,
                'prefix' => $result['token']->prefix,
                'last_four' => $result['token']->last_four,
                'status' => 'aktif',
                'created_at' => $result['token']->created_at?->format('d M Y'),
                'last_used_at' => 'Belum pernah',
                'revoked_at' => null,
                'expires_at' => $result['token']->expires_at?->format('d M Y'),
                'abilities' => $result['token']->abilities ?? ['*'],
                'ability_labels' => collect($result['token']->abilities ?? ['*'])
                    ->map(fn (string $ability): string => $ability === '*' ? 'Semua scope' : (ApiToken::ABILITIES[$ability] ?? $ability))
                    ->values()
                    ->all(),
                'owner' => (string) $request->user()?->name,
            ],
        ]);
    }

    public function destroy(Request $request, ApiToken $token): JsonResponse
    {
        $token->forceFill(['revoked_at' => now()])->save();

        $this->audit->record($request->user(), 'api.dicabut', "Mencabut kunci API {$token->name}.", $token);

        return response()->json(['ok' => true]);
    }
}
