<?php

use App\Services\Ai\HistorySelector;

it('sends the whole history when it fits the token budget', function () {
    $history = [
        ['role' => 'user', 'content' => 'Nama saya Rani.'],
        ['role' => 'assistant', 'content' => 'Halo Rani, ada yang bisa dibantu?'],
        ['role' => 'user', 'content' => 'Siapa nama saya?'],
    ];

    $selection = (new HistorySelector)->select($history);

    expect($selection['messages'])->toBe($history)
        ->and($selection['dropped'])->toBe(0)
        ->and($selection['truncated'])->toBe(0);
});

it('keeps the latest message and trims an oversized earlier answer instead of dropping the context', function () {
    $answer = '```html'."\n".str_repeat('<div>konten landing page</div>', 1200)."\n```";

    $history = [
        ['role' => 'user', 'content' => 'buatkan aku landing page mewah di standalone html'],
        ['role' => 'assistant', 'content' => $answer],
        ['role' => 'user', 'content' => 'Lanjutkan jawaban dari bagian terakhir.'],
    ];

    $selection = (new HistorySelector)->select($history, budget: 6000);

    expect($selection['messages'])->toHaveCount(3)
        ->and($selection['dropped'])->toBe(0)
        ->and($selection['truncated'])->toBe(1);

    $trimmed = $selection['messages'][1];

    expect($trimmed['role'])->toBe('assistant')
        ->and(mb_strlen($trimmed['content']))->toBeLessThan(mb_strlen($answer))
        ->and($trimmed['content'])->toStartWith('```html')
        ->and($trimmed['content'])->toContain('bagian tengah pesan dipotong')
        ->and($trimmed['content'])->toEndWith('```');

    expect($selection['messages'][2]['content'])->toBe('Lanjutkan jawaban dari bagian terakhir.');
});

it('scales the history budget with the model context window', function () {
    $selector = new HistorySelector;

    expect($selector->inputBudget(128000))->toBeGreaterThan(70000)
        ->and($selector->inputBudget(200000))->toBeGreaterThan(120000)
        ->and($selector->inputBudget(null))->toBeGreaterThan(15000)
        ->and($selector->inputBudget(8000))->toBeLessThan(8000)
        ->and($selector->maxOutputTokens(128000))->toBe(HistorySelector::MAX_OUTPUT_TOKENS)
        ->and($selector->maxOutputTokens(null))->toBe(8192);
});

it('keeps a long answer intact for a model with a 128k context window', function () {
    $selector = new HistorySelector;
    $answer = str_repeat('<section>konten jawaban panjang</section>\n', 900);

    $selection = $selector->select([
        ['role' => 'user', 'content' => 'buatkan landing page'],
        ['role' => 'assistant', 'content' => $answer],
        ['role' => 'user', 'content' => 'lanjutkan'],
    ], $selector->inputBudget(128000));

    expect($selection['messages'])->toHaveCount(3)
        ->and($selection['truncated'])->toBe(0)
        ->and($selection['dropped'])->toBe(0);
});

it('drops the oldest messages once the budget is exhausted', function () {
    $history = [];

    foreach (range(1, 12) as $index) {
        $history[] = ['role' => $index % 2 === 1 ? 'user' : 'assistant', 'content' => str_repeat("pesan {$index} ", 400)];
    }

    $selection = (new HistorySelector)->select($history, budget: 1000);

    expect($selection['messages'])->not->toBeEmpty()
        ->and(end($selection['messages'])['content'])->toBe($history[11]['content'])
        ->and($selection['dropped'])->toBeGreaterThan(0);
});
