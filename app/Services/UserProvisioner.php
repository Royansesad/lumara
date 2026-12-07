<?php

namespace App\Services;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Str;

class UserProvisioner
{
    /**
     * Create an account on behalf of an administrator.
     *
     * @param  array{name: string, email: string, role: string, plan_id?: int|null, password?: string|null}  $data
     * @return array{user: User, password: string}
     */
    public function create(array $data): array
    {
        $password = $data['password'] ?? null;
        $generated = blank($password);
        $password = $generated ? Str::password(14) : (string) $password;

        $user = User::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $password,
            'role' => $data['role'],
            'email_verified_at' => now(),
            'is_active' => true,
        ]);

        $planId = $data['plan_id'] ?? Plan::query()->orderBy('sort')->value('id');

        if ($planId !== null) {
            Subscription::query()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'plan_id' => $planId,
                    'status' => 'active',
                    'started_at' => now(),
                    'renews_at' => now()->addMonth(),
                ],
            );
        }

        $user->preference()->firstOrCreate([]);

        return ['user' => $user, 'password' => $password];
    }
}
