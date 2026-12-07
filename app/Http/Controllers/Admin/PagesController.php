<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\WorkspaceSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PagesController extends Controller
{
    public function docs(): Response
    {
        return Inertia::render('admin/docs', [
            'sections' => [
                ['title' => 'Mulai cepat', 'body' => 'Hubungkan provider AI di Pengaturan → Provider AI, lalu buka Beranda untuk memulai percakapan pertama.'],
                ['title' => 'Streaming chat', 'body' => 'Endpoint POST /chat/{uuid}/stream mengirim event SSE berisi delta token, lalu event done saat jawaban selesai.'],
                ['title' => 'Provider custom', 'body' => 'Setiap endpoint yang kompatibel dengan OpenAI Chat Completions dapat dipakai melalui preset Custom.'],
            ],
            'feedback' => $this->docsFeedback(),
        ]);
    }

    public function docsFeedbackStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:80'],
            'value' => ['required', 'string', 'in:helpful,not_helpful'],
        ]);

        $key = 'docs.feedback.'.$data['value'];
        WorkspaceSetting::put($key, (string) ((int) WorkspaceSetting::value($key, '0') + 1));

        return response()->json(['ok' => true, 'feedback' => $this->docsFeedback()]);
    }

    /**
     * @return array{helpful: int, not_helpful: int}
     */
    private function docsFeedback(): array
    {
        return [
            'helpful' => (int) WorkspaceSetting::value('docs.feedback.helpful', '0'),
            'not_helpful' => (int) WorkspaceSetting::value('docs.feedback.not_helpful', '0'),
        ];
    }
}
