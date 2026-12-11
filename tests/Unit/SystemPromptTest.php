<?php

use App\Models\UserPreference;
use App\Services\Ai\SystemPrompt;

it('includes the mode, style, reference and format instructions by default', function () {
    $prompt = (new SystemPrompt)->build('pemrograman');

    expect($prompt)->toStartWith('Anda adalah asisten rekayasa perangkat lunak Lumara.')
        ->and($prompt)->toContain('Gaya jawaban: ringkas dan langsung ke inti.')
        ->and($prompt)->toContain('Sertakan rujukan sumber data')
        ->and($prompt)->toContain('LaTeX');
});

it('follows the stored answer style and disables the optional instructions', function () {
    $preference = new UserPreference([
        'answer_style' => 'kode',
        'include_references' => false,
        'format_output' => false,
    ]);

    $prompt = (new SystemPrompt)->build('menulis', $preference);

    expect($prompt)->toContain('Gaya jawaban: teknis.')
        ->and($prompt)->not->toContain('Sertakan rujukan sumber data')
        ->and($prompt)->not->toContain('LaTeX');
});

it('tells the model to follow the user brief for website requests', function () {
    $prompt = (new SystemPrompt)->build('pemrograman');

    expect($prompt)->toContain('ikuti brief pengguna')
        ->and($prompt)->toContain('Jangan memakai nama, merek, atau tema Lumara')
        ->and($prompt)->toContain('satu berkas HTML mandiri');
});

it('keeps the website guideline when optional instructions are disabled', function () {
    $preference = new UserPreference([
        'answer_style' => 'kode',
        'include_references' => false,
        'format_output' => false,
    ]);

    expect((new SystemPrompt)->build('menulis', $preference))->toContain('satu berkas HTML mandiri');
});

it('falls back to the default style for an unknown value', function () {
    $preference = new UserPreference(['answer_style' => 'tidak-dikenal']);

    expect((new SystemPrompt)->build('edukasi', $preference))
        ->toContain('Gaya jawaban: ringkas dan langsung ke inti.');
});
