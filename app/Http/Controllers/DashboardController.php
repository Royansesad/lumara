<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Project;
use App\Models\PromptTemplate;
use App\Models\User;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\UsageSummary;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, AiManager $ai, UsageSummary $summary): Response
    {
        $user = $request->user();

        return Inertia::render('dashboard', [
            'summary' => $summary->forUser($user),
            'providerReady' => $ai->hasProvider($user),
            'catalog' => $ai->catalog($user),
            'defaultModel' => $this->defaultModel($ai, $user),
            'recentConversations' => $user->conversations()
                ->orderByDesc('last_message_at')
                ->limit(4)
                ->get()
                ->map(fn (Conversation $conversation): array => [
                    'uuid' => $conversation->uuid,
                    'title' => $conversation->title,
                    'mode' => $conversation->mode,
                    'status' => $conversation->status,
                    'model_slug' => $conversation->model_slug,
                    'updated_at' => $conversation->last_message_at?->diffForHumans() ?? $conversation->updated_at?->diffForHumans(),
                ])->all(),
            'projects' => $user->projects()->orderByDesc('last_activity_at')->limit(3)->get()->map(fn (Project $project): array => [
                'id' => $project->id,
                'name' => $project->name,
                'status' => $project->status,
                'category' => $project->category,
            ])->all(),
            'prompts' => PromptTemplate::query()->where('is_public', true)->orderByDesc('uses')->limit(4)->get(['id', 'title', 'body', 'mode']),
        ]);
    }

    private function defaultModel(AiManager $ai, User $user): string
    {
        try {
            return $ai->defaultModel($user);
        } catch (AiException) {
            return 'gpt-4o-mini';
        }
    }
}
