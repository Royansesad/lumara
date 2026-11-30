<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    public function index(Request $request): Response
    {
        $projects = $request->user()->projects()
            ->withCount('conversations', 'generations')
            ->orderByDesc('last_activity_at')
            ->get()
            ->map(fn (Project $project): array => $this->payload($project));

        return Inertia::render('projects/index', ['projects' => $projects]);
    }

    public function show(Request $request, Project $project): Response
    {
        abort_unless($project->user_id === $request->user()->id, 403);

        return Inertia::render('projects/show', [
            'project' => $this->payload($project->loadCount('conversations', 'generations')),
            'conversations' => $project->conversations()->orderByDesc('last_message_at')->limit(20)->get()->map(fn ($conversation): array => [
                'uuid' => $conversation->uuid,
                'title' => $conversation->title,
                'mode' => $conversation->mode,
                'updated_at' => $conversation->last_message_at?->diffForHumans(),
            ])->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['nullable', 'string', 'max:60'],
        ]);

        $project = $request->user()->projects()->create([
            ...$data,
            'status' => 'active',
            'last_activity_at' => now(),
        ]);

        return response()->json(['project' => $this->payload($project)]);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        abort_unless($project->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:80'],
            'description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'status' => ['sometimes', 'string', 'in:active,waiting,archived'],
            'is_favorite' => ['sometimes', 'boolean'],
        ]);

        $project->update($data);

        return response()->json(['project' => $this->payload($project->refresh())]);
    }

    public function destroy(Request $request, Project $project): JsonResponse
    {
        abort_unless($project->user_id === $request->user()->id, 403);

        $project->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Project $project): array
    {
        return [
            'id' => $project->id,
            'name' => $project->name,
            'description' => $project->description,
            'category' => $project->category,
            'status' => $project->status,
            'color' => $project->color,
            'is_favorite' => $project->is_favorite,
            'conversations_count' => $project->conversations_count ?? 0,
            'generations_count' => $project->generations_count ?? 0,
            'updated_at' => $project->last_activity_at?->diffForHumans() ?? $project->updated_at?->diffForHumans(),
        ];
    }
}
