<?php

use App\Models\AiProvider;
use App\Models\User;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\OpenAiCompatibleClient;
use App\Services\RealtimeAvailability;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Cache::flush();
});

it('recognises current image models from OpenAI and Gemini compatible endpoints', function () {
    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [
            ['id' => 'imagen-4.0-generate-001'],
            ['id' => 'gpt-image-1.5'],
            ['id' => 'gemini-2.5-flash-image'],
            ['id' => 'gpt-4o'],
        ]]),
    ]);

    $models = (new OpenAiCompatibleClient(new ProviderCredentials(
        providerId: null,
        name: 'Uji',
        preset: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-uji-123456',
    )))->listModels();

    $kinds = collect($models)->mapWithKeys(fn ($model): array => [$model->id => $model->kind]);

    expect($kinds['imagen-4.0-generate-001'])->toBe('image')
        ->and($kinds['gpt-image-1.5'])->toBe('image')
        ->and($kinds['gemini-2.5-flash-image'])->toBe('image')
        ->and($kinds['gpt-4o'])->toBe('chat');
});

it('fetches the model list again after the provider cache is cleared', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'OpenAI uji',
        'preset' => 'openai',
        'base_url' => AiProvider::defaultBaseUrl('openai'),
        'api_key' => 'sk-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-image-1.5']]]),
    ]);

    $ai = app(AiManager::class);
    $credentials = $ai->credentialsFor($user);

    $ai->modelsFor($credentials);
    $ai->modelsFor($credentials);

    Http::assertSentCount(1);

    $ai->forgetModelsFor($credentials);
    $models = $ai->modelsFor($credentials);

    Http::assertSentCount(2);

    expect($models[0]->id)->toBe('gpt-image-1.5');
});

it('disables realtime when the websocket port is not accepting connections', function () {
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'kunci-uji',
        'broadcasting.connections.reverb.options.host' => '127.0.0.1',
        'broadcasting.connections.reverb.options.port' => 1,
    ]);

    expect(app(RealtimeAvailability::class)->enabled())->toBeFalse();
});
