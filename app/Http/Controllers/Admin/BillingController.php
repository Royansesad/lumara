<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\Subscription;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('admin/billing', [
            'plans' => Plan::query()->orderBy('sort')->get(['id', 'name', 'slug', 'price_monthly', 'token_limit'])->map(fn (Plan $plan): array => [
                'id' => $plan->id,
                'name' => $plan->name,
                'price_monthly' => (int) $plan->price_monthly,
                'token_limit' => (int) $plan->token_limit,
                'subscribers' => Subscription::query()->where('plan_id', $plan->id)->count(),
            ])->all(),
            'revenue' => (int) Subscription::query()->join('plans', 'plans.id', '=', 'subscriptions.plan_id')->sum('plans.price_monthly'),
            'invoices' => Subscription::query()->with(['user:id,name', 'plan:id,name,price_monthly'])->latest()->limit(8)->get()->map(fn (Subscription $subscription): array => [
                'id' => 'INV-'.($subscription->created_at?->format('Y') ?? '2026').'-'.str_pad((string) $subscription->id, 4, '0', STR_PAD_LEFT),
                'user' => $subscription->user->name,
                'plan' => $subscription->plan->name,
                'amount' => (int) $subscription->plan->price_monthly,
                'status' => $subscription->status === 'active' ? 'Lunas' : ucfirst($subscription->status),
                'date' => $subscription->created_at?->format('d M Y'),
            ])->all(),
        ]);
    }
}
