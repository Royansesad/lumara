<?php

namespace Database\Seeders;

use App\Models\AiModel;
use App\Models\AutomationRule;
use App\Models\Plan;
use App\Models\PromptTemplate;
use App\Models\RolePermission;
use App\Models\Subscription;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\WorkspaceSetting;
use Illuminate\Database\Seeder;

class LumaraSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            ['slug' => 'starter', 'name' => 'Starter', 'tagline' => 'Untuk mencoba alur kerja Lumara.', 'price_monthly' => 0, 'token_limit' => 50000, 'sort' => 1, 'features' => ['2 proyek', 'Model dasar', 'Riwayat 30 hari']],
            ['slug' => 'pro', 'name' => 'Pro', 'tagline' => 'Paling populer untuk kreator.', 'price_monthly' => 149000, 'token_limit' => 400000, 'sort' => 2, 'is_popular' => true, 'features' => ['Proyek tanpa batas', 'Model premium', 'Studio gambar HD', 'Provider AI sendiri']],
            ['slug' => 'enterprise', 'name' => 'Enterprise', 'tagline' => 'Kendali penuh untuk tim.', 'price_monthly' => 749000, 'token_limit' => 1200000, 'sort' => 3, 'features' => ['Kuota 1,2 juta token', 'Prioritas antrean', 'SSO & audit log', 'Dukungan khusus']],
        ];

        foreach ($plans as $plan) {
            Plan::query()->updateOrCreate(['slug' => $plan['slug']], $plan);
        }

        $admin = User::query()->updateOrCreate(['email' => 'admin@lumara.ai'], [
            'name' => 'Rian Pratama',
            'password' => 'password',
            'role' => 'admin',
            'headline' => 'Kepala Platform Lumara',
            'bio' => 'Menjaga kualitas model dan operasional Lumara AI.',
            'email_verified_at' => now(),
            'last_seen_at' => now(),
        ]);

        $demo = User::query()->updateOrCreate(['email' => 'demo@lumara.ai'], [
            'name' => 'Rian Pratama',
            'password' => 'password',
            'role' => 'user',
            'headline' => 'Desainer Produk & Kreator',
            'bio' => 'Mengeksplorasi sintesis arsitektur vernakular tropis dan generative UI.',
            'email_verified_at' => now(),
            'last_seen_at' => now(),
        ]);

        $enterprise = Plan::query()->where('slug', 'enterprise')->first();

        foreach ([$admin, $demo] as $user) {
            Subscription::query()->updateOrCreate(['user_id' => $user->id], [
                'plan_id' => $enterprise->id,
                'status' => 'active',
                'started_at' => now()->subMonths(2),
                'renews_at' => now()->addMonth(),
            ]);

            $user->preference()->firstOrCreate([]);
        }

        $models = [
            ['slug' => 'gpt-4o-mini', 'label' => 'Lumara Flash', 'family' => 'Omni', 'version' => 'v2.6', 'provider_preset' => 'openai', 'context_window' => 128000, 'input_cost_per_1k' => 2.4, 'output_cost_per_1k' => 9.6, 'is_default' => true, 'sort' => 1, 'description' => 'Model cepat untuk percakapan harian dan penulisan.'],
            ['slug' => 'gpt-4o', 'label' => 'Lumara Omni', 'family' => 'Omni', 'version' => 'v2.6', 'provider_preset' => 'openai', 'context_window' => 128000, 'input_cost_per_1k' => 42, 'output_cost_per_1k' => 126, 'sort' => 2, 'supports_vision' => true, 'description' => 'Model penalaran multimodal untuk tugas kompleks.'],
            ['slug' => 'gpt-image-1', 'label' => 'Lumara Image Pro', 'family' => 'Image', 'version' => 'v3.1', 'kind' => 'image', 'provider_preset' => 'openai', 'input_cost_per_1k' => 45, 'output_cost_per_1k' => 0, 'sort' => 3, 'description' => 'Sintesis gambar resolusi tinggi untuk aset kampanye.'],
            ['slug' => 'openai/gpt-4o-mini', 'label' => 'OpenRouter Flash', 'family' => 'Omni', 'version' => 'v2.6', 'provider_preset' => 'openrouter', 'context_window' => 128000, 'input_cost_per_1k' => 2.4, 'output_cost_per_1k' => 9.6, 'sort' => 4],
            ['slug' => 'anthropic/claude-sonnet-4', 'label' => 'Claude Sonnet 4', 'family' => 'Claude', 'version' => 'v4', 'provider_preset' => 'openrouter', 'context_window' => 200000, 'input_cost_per_1k' => 48, 'output_cost_per_1k' => 240, 'sort' => 5],
            ['slug' => 'meta-llama/llama-3.3-70b-instruct', 'label' => 'Llama 3.3 70B', 'family' => 'Llama', 'version' => 'v3.3', 'provider_preset' => 'openrouter', 'context_window' => 128000, 'input_cost_per_1k' => 12, 'output_cost_per_1k' => 36, 'sort' => 6],
        ];

        foreach ($models as $model) {
            AiModel::query()->updateOrCreate(
                ['provider_preset' => $model['provider_preset'], 'slug' => $model['slug']],
                $model,
            );
        }

        $templates = [
            ['title' => 'Draf penawaran kerja sama', 'body' => 'Buat draf penawaran kerja sama untuk {{perusahaan}} dengan fokus pada {{tujuan}}.', 'category' => 'bisnis', 'mode' => 'menulis', 'uses' => 214],
            ['title' => 'Optimasi query database SQL', 'body' => 'Analisis query berikut dan berikan versi yang lebih efisien beserta indeks yang disarankan: {{query}}', 'category' => 'teknis', 'mode' => 'pemrograman', 'uses' => 168],
            ['title' => 'Ringkas riset pasar', 'body' => 'Ringkas laporan riset pasar berikut menjadi 5 temuan utama dan 3 rekomendasi aksi.', 'category' => 'riset', 'mode' => 'menulis', 'uses' => 121],
            ['title' => 'Prompt visual kampanye', 'body' => 'Susun prompt gambar untuk kampanye {{produk}} dengan suasana {{suasana}}.', 'category' => 'visual', 'mode' => 'gambar', 'uses' => 98],
            ['title' => 'Jelaskan konsep rumit', 'body' => 'Jelaskan {{konsep}} dengan analogi sederhana untuk siswa SMA.', 'category' => 'edukasi', 'mode' => 'edukasi', 'uses' => 76],
            ['title' => 'Audit struktur komponen React', 'body' => 'Tinjau komponen React berikut dan usulkan pemisahan tanggung jawab serta nama props yang lebih jelas.', 'category' => 'teknis', 'mode' => 'pemrograman', 'uses' => 64],
        ];

        foreach ($templates as $template) {
            PromptTemplate::query()->updateOrCreate(['title' => $template['title']], [...$template, 'is_public' => true]);
        }

        $automations = [
            ['name' => 'Bersihkan cache model', 'action' => 'cache-clear', 'schedule' => 'Setiap 6 jam', 'status' => 'aktif', 'runs' => 512],
            ['name' => 'Restart worker antrean', 'action' => 'queue-restart', 'schedule' => 'Setiap hari 03:00', 'status' => 'aktif', 'runs' => 128],
            ['name' => 'Bersihkan job gagal', 'action' => 'prune-failed-jobs', 'schedule' => 'Mingguan', 'status' => 'aktif', 'runs' => 18],
            ['name' => 'Bersihkan batch selesai', 'action' => 'prune-batches', 'schedule' => 'Tanggal 1', 'status' => 'dijeda', 'runs' => 3],
        ];

        foreach ($automations as $automation) {
            AutomationRule::query()->updateOrCreate(['name' => $automation['name']], $automation);
        }

        RolePermission::ensureDefaults();

        WorkspaceSetting::put('workspace_owner_id', (string) $admin->id);

        $tickets = [
            ['subject' => 'Kendala latensi spike pada endpoint /v1/chat/completions', 'category' => 'Prioritas Tinggi', 'body' => 'Latensi naik di atas 2 detik sejak 14.20 WIB. Mohon periksa antrean gateway.', 'status' => SupportTicket::STATUS_IN_PROGRESS],
            ['subject' => 'Permintaan penambahan kuota rate limit 5.000 RPM kluster JKT', 'category' => 'Infrastruktur', 'body' => 'Kami berencana menaikkan trafik harian. Mohon tinjau batas 5.000 request per menit.', 'status' => SupportTicket::STATUS_OPEN],
            ['subject' => 'Verifikasi integrasi webhook tagihan otomatis Enterprise', 'category' => 'Finansial & Tagihan', 'body' => 'Webhook tagihan sudah terpasang di staging dan perlu diverifikasi tim platform.', 'status' => SupportTicket::STATUS_CLOSED],
        ];

        foreach ($tickets as $ticket) {
            SupportTicket::query()->updateOrCreate(['subject' => $ticket['subject']], [...$ticket, 'user_id' => $admin->id, 'closed_at' => $ticket['status'] === SupportTicket::STATUS_CLOSED ? now() : null]);
        }
    }
}
