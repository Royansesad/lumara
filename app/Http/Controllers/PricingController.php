<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PricingController extends Controller
{
    public function __invoke(Request $request): Response
    {
        return Inertia::render('pricing', [
            'plans' => Plan::query()->orderBy('sort')->get(['id', 'slug', 'name', 'tagline', 'price_monthly', 'token_limit', 'features', 'is_popular']),
            'currentPlan' => $request->user()?->subscription()->with('plan')->first()?->plan?->slug,
        ]);
    }
}
