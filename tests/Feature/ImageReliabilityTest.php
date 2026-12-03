<?php

use App\Jobs\GenerateImage;
use App\Models\AiProvider;
use App\Models\AiRequest;
use App\Models\Generation;
use App\Models\User;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\UsageRecorder;
use Illuminate\Contracts\Queue\Job as QueueJob;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Cache::flush();
    Storage::fake('public');
    config(['broadcasting.default' => 'null']);
});

function reliableImageProvider(): AiProvider
{
    $user = User::factory()->create(['email_verified_at' => now()]);

    return AiProvider::create([
        'user_id' => $user->id,
        'name' => 'OpenAI uji',
        'preset' => 'openai',
        'base_url' => AiProvider::defaultBaseUrl('openai'),
        'api_key' => 'sk-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);
}

function reliableGeneration(AiProvider $provider, array $attributes = []): Generation
{
    return Generation::create(array_merge([
        'user_id' => $provider->user_id,
        'ai_provider_id' => $provider->id,
        'prompt' => 'Potret arsitektur tropis',
        'aspect_ratio' => '1:1',
        'kind' => 'text-to-image',
        'count' => 1,
        'model_slug' => 'gpt-image-1',
        'status' => 'queued',
    ], $attributes));
}

it('does not regenerate a generation that already completed', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['data' => [['b64_json' => base64_encode('gambar')]]]),
    ]);

    $generation = reliableGeneration(reliableImageProvider());
    $job = new GenerateImage($generation->id);

    $job->handle(app(AiManager::class), app(UsageRecorder::class));
    $job->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSentCount(1);

    expect($generation->fresh()->status)->toBe('completed');
});

it('records a failed attempt in the usage log', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['error' => ['message' => 'Prompt ditolak']], 400),
    ]);

    $generation = reliableGeneration(reliableImageProvider());

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    $generation->refresh();

    expect($generation->status)->toBe('failed')
        ->and(AiRequest::query()->where('status', 'failed')->where('kind', 'image')->count())->toBe(1);
});

it('returns the generation to the queue when the provider error is transient', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['error' => ['message' => 'Terlalu banyak permintaan']], 429),
    ]);

    $generation = reliableGeneration(reliableImageProvider());
    $job = new GenerateImage($generation->id);
    $job->job = Mockery::mock(QueueJob::class, ['attempts' => 1]);

    expect(fn () => $job->handle(app(AiManager::class), app(UsageRecorder::class)))
        ->toThrow(AiException::class);

    expect($generation->fresh()->status)->toBe('queued');
});

it('fails immediately with a clear message when the provider quota is exhausted', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response([
            'error' => ['message' => 'You exceeded your current quota, please check your plan and billing details.'],
        ], 429),
    ]);

    $generation = reliableGeneration(reliableImageProvider());
    $job = new GenerateImage($generation->id);
    $job->job = Mockery::mock(QueueJob::class, ['attempts' => 1]);

    $job->handle(app(AiManager::class), app(UsageRecorder::class));

    $generation->refresh();

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('Kuota');

    Http::assertSentCount(1);
});

it('rejects new generations while three are still active', function () {
    Queue::fake();

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-image-1']]]),
    ]);

    $provider = reliableImageProvider();

    foreach (range(1, 3) as $index) {
        reliableGeneration($provider, ['prompt' => 'Ide '.$index]);
    }

    $this->actingAs($provider->user)
        ->postJson(route('studio.store'), [
            'prompt' => 'Ide keempat',
            'kind' => 'text-to-image',
            'model' => 'gpt-image-1',
        ])
        ->assertStatus(429);

    expect(Generation::query()->count())->toBe(3);
});
