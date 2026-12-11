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
            'feedback' => $this->feedbackSnapshot(),
        ]);
    }

    public function docsFeedbackStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:80'],
            'value' => ['required', 'string', 'in:helpful,not_helpful'],
        ]);

        $key = 'docs.feedback.'.$data['slug'].'.'.$data['value'];
        WorkspaceSetting::put($key, (string) ((int) WorkspaceSetting::value($key, '0') + 1));

        return response()->json([
            'ok' => true,
            'slug' => $data['slug'],
            'feedback' => $this->feedbackSnapshot(),
        ]);
    }

    /**
     * Aggregate documentation feedback per article.
     *
     * @return array{total: array{helpful: int, not_helpful: int}, articles: array<string, array{helpful: int, not_helpful: int}>}
     */
    private function feedbackSnapshot(): array
    {
        $articles = [];
        $total = ['helpful' => 0, 'not_helpful' => 0];

        WorkspaceSetting::query()
            ->where('key', 'like', 'docs.feedback.%')
            ->get(['key', 'value'])
            ->each(function (WorkspaceSetting $setting) use (&$articles, &$total): void {
                $parts = explode('.', (string) $setting->key);

                if (count($parts) !== 4 || ! in_array($parts[3], ['helpful', 'not_helpful'], true)) {
                    return;
                }

                $slug = $parts[2];
                $type = $parts[3];
                $count = (int) $setting->value;

                $articles[$slug] ??= ['helpful' => 0, 'not_helpful' => 0];
                $articles[$slug][$type] = $count;
                $total[$type] += $count;
            });

        return ['total' => $total, 'articles' => $articles];
    }
}
