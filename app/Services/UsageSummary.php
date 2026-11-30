<?php

namespace App\Services;

use App\Models\AiRequest;
use App\Models\Generation;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class UsageSummary
{
    /**
     * @return array<string, mixed>
     */
    public function forUser(User $user): array
    {
        $subscription = $user->subscription()->with('plan')->first();
        $plan = data_get($subscription, 'plan') ?? Plan::query()->where('slug', 'starter')->first();
        $tokenLimit = (int) ($plan->token_limit ?? 200000);

        $startOfMonth = Carbon::now()->startOfMonth();

        $tokensUsed = (int) AiRequest::query()
            ->where('user_id', $user->id)
            ->where('created_at', '>=', $startOfMonth)
            ->sum(DB::raw('tokens_in + tokens_out'));

        $percent = $tokenLimit > 0 ? min(100, (int) round($tokensUsed / $tokenLimit * 100)) : 0;

        return [
            'plan' => [
                'name' => $plan->name ?? 'Starter',
                'slug' => $plan->slug ?? 'starter',
                'price_monthly' => (int) ($plan->price_monthly ?? 0),
                'renews_at' => $subscription?->renews_at?->toDateString(),
            ],
            'tokens_used' => $tokensUsed,
            'token_limit' => $tokenLimit,
            'percent' => $percent,
            'sessions' => $user->conversations()->count(),
            'images' => Generation::query()->where('user_id', $user->id)->where('status', 'completed')->count(),
            'projects' => $user->projects()->count(),
        ];
    }
}
