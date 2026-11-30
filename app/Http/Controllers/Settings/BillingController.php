<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\UsageSummary;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    public function __invoke(Request $request, UsageSummary $summary): Response
    {
        $subscription = $request->user()->subscription()->with('plan')->first();

        return Inertia::render('settings/billing', [
            'summary' => $summary->forUser($request->user()),
            'plans' => Plan::query()->orderBy('sort')->get(['id', 'slug', 'name', 'tagline', 'price_monthly', 'token_limit', 'features', 'is_popular']),
            'subscription' => $subscription instanceof Subscription ? [
                'status' => $subscription->status,
                'plan' => $subscription->plan->name,
                'started_at' => $subscription->started_at?->toDateString(),
                'renews_at' => $subscription->renews_at?->toDateString(),
            ] : null,
            'invoices' => [
                ['id' => 'INV-2026-0114', 'date' => '14 Jan 2026', 'amount' => 249000, 'status' => 'Lunas'],
                ['id' => 'INV-2025-1214', 'date' => '14 Des 2025', 'amount' => 249000, 'status' => 'Lunas'],
                ['id' => 'INV-2025-1114', 'date' => '14 Nov 2025', 'amount' => 149000, 'status' => 'Lunas'],
            ],
        ]);
    }
}
