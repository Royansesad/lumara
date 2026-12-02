<?php

use App\Services\Ai\ImagePayload;

const IMAGE_PAYLOAD_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

it('decodes raw base64 and data URLs into the same bytes', function () {
    $png = base64_decode(IMAGE_PAYLOAD_PNG);

    expect(ImagePayload::decode(IMAGE_PAYLOAD_PNG))->toBe($png)
        ->and(ImagePayload::decode('data:image/png;base64,'.IMAGE_PAYLOAD_PNG))->toBe($png)
        ->and(ImagePayload::decode(chunk_split(IMAGE_PAYLOAD_PNG, 16, "\n")))->toBe($png);
});

it('rejects payloads that are not valid base64 instead of returning an empty file', function (string $payload) {
    expect(ImagePayload::decode($payload))->toBeNull();
})->with([
    'garbage' => '%%% bukan base64 %%%',
    'empty' => '',
    'data url without body' => 'data:image/png;base64,',
    'data url without comma' => 'data:image/png;base64',
]);

it('detects the file extension from the image bytes', function () {
    expect(ImagePayload::extension(base64_decode(IMAGE_PAYLOAD_PNG)))->toBe('png')
        ->and(ImagePayload::extension("\xFF\xD8\xFF\xE0jpeg"))->toBe('jpg')
        ->and(ImagePayload::extension('RIFF0000WEBPVP8 '))->toBe('webp')
        ->and(ImagePayload::extension('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))->toBe('svg')
        ->and(ImagePayload::extension('format-tidak-dikenal'))->toBe('png');
});

it('picks a pixel size the model accepts', function (string $model, string $ratio, string $size) {
    expect(ImagePayload::sizeFor($model, $ratio))->toBe($size);
})->with([
    ['gpt-image-1', '1:1', '1024x1024'],
    ['gpt-image-1', '4:5', '1024x1536'],
    ['gpt-image-1', '16:9', '1536x1024'],
    ['dall-e-3', '16:9', '1792x1024'],
    ['dall-e-3', '4:5', '1024x1792'],
    ['openai/dall-e-3', '1:1', '1024x1024'],
    ['dall-e-2', '16:9', '1024x1024'],
]);

it('knows which models only render one image per request', function () {
    expect(ImagePayload::supportsOnlyOneImage('dall-e-3'))->toBeTrue()
        ->and(ImagePayload::supportsOnlyOneImage('gpt-image-1'))->toBeFalse();
});

it('recognises provider errors that reject more than one image', function (string $message, bool $expected) {
    expect(ImagePayload::rejectsMultipleImages($message))->toBe($expected);
})->with([
    'openrouter' => ['No provider for google/gemini-2.5-flash-image supports the requested parameter(s): n "4". Provider rejections: Google: n: must be exactly 1', true],
    'dall-e-3' => ["Invalid 'n': integer above maximum value. Expected a value <= 1, but got 4 instead.", true],
    'gemini' => ['Multiple candidates is not enabled for this model', true],
    'only n=1' => ['This model only supports n=1', true],
    'bad key' => ['Kunci API ditolak (401).', false],
    'bad size' => ["Invalid value: '1536x1024'. Supported values are: '1024x1024'.", false],
]);
