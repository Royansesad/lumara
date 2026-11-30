<?php

namespace Database\Seeders;

use App\Models\Conversation;
use App\Models\Generation;
use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class DemoContentSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->where('email', 'demo@lumara.ai')->first();

        if (! $user instanceof User) {
            return;
        }

        $projects = [
            ['Kampanye Brand Q2 2026', 'Draf salinan copywriting, aset visual media sosial, dan banner promosi Lumara Omni.', 'Pemasaran & Visual', 'violet', 'active'],
            ['Arsitektur Tropis Biophilic', 'Eksplorasi fasad anyaman bambu dan paviliun ramah lingkungan di Bali.', 'Desain Spasial 3D', 'mint', 'active'],
            ['Refaktor Backend & Tokenizer', 'Optimasi async event loop dan integrasi skema Pydantic v2.', 'Rekayasa AI & Code', 'amber', 'waiting'],
            ['Modul Edukasi Fisika Kuantum', 'Penjelasan interaktif dengan analogi sederhana untuk kurikulum siswa SMA.', 'Riset & Kurikulum', 'mint', 'active'],
            ['Desain Antarmuka Kios Interaktif', 'Studi tata letak layar sentuh dan pedoman ergonomi publik.', 'Product Design / UX', 'stone', 'archived'],
            ['Eksplorasi Sketsa Keramik', 'Render 3D fotorealistik dari sketsa tangan vas terakota modern.', 'Kerajinan & Desain Produk', 'peach', 'active'],
        ];

        foreach ($projects as $index => [$name, $description, $category, $color, $status]) {
            Project::query()->updateOrCreate(
                ['user_id' => $user->id, 'name' => $name],
                ['description' => $description, 'category' => $category, 'color' => $color, 'status' => $status, 'last_activity_at' => now()->subHours($index * 7)],
            );
        }

        $this->seedConversations($user);
        $this->seedGenerations($user);
    }

    private function seedConversations(User $user): void
    {
        $projects = Project::query()->where('user_id', $user->id)->orderBy('id')->pluck('id');

        $items = [
            ['Strategi Kampanye Peluncuran Produk SaaS Q2', 'menulis', 'selesai', 'Buat draf rencana go-to-market 6 minggu dengan fokus pada akuisisi organik B2B dan strategi LinkedIn thought leadership.', "Berikut kerangka go-to-market 6 minggu:\n\n## Minggu 1-2 — Fondasi\n- Riset 20 akun target dan persona pembeli.\n- Susun narasi nilai utama: hemat 18% biaya operasional.\n\n## Minggu 3-4 — Distribusi\n- Tiga artikel thought leadership di LinkedIn.\n- Satu webinar bersama dua pelanggan awal.\n\n## Minggu 5-6 — Konversi\n- Urutan email lima langkah untuk uji coba.\n- Penawaran onboarding terbatas.\n\n> Prioritaskan kanal dengan CAC terendah pada eksperimen minggu kedua."],
            ['Refaktor Async Tokenizer Python', 'pemrograman', 'selesai', 'Refaktor fungsi tokenizer agar mendukung async batching dengan thread pool beserta unit test pytest.', "Pisahkan worker pooling dengan `asyncio.to_thread` agar event loop utama tidak terblokir.\n\n```python\nimport asyncio\nfrom concurrent.futures import ThreadPoolExecutor\n\nclass AsyncTokenizerBatcher:\n    def __init__(self, max_workers: int = 4):\n        self.executor = ThreadPoolExecutor(max_workers=max_workers)\n\n    async def tokenize_batch(self, texts: list[str]) -> list[dict]:\n        loop = asyncio.get_running_loop()\n        return await loop.run_in_executor(self.executor, self._heavy_compute, texts)\n```\n\nTambahkan test pytest yang memastikan urutan hasil sama dengan input."],
            ['Optimasi Query Database PostgreSQL', 'pemrograman', 'selesai', 'Query lambat saat data sudah dua juta baris. Bagaimana cara optimasinya?', "Gunakan index parsial dan hindari fungsi pada kolom filter.\n\n```sql\nCREATE INDEX CONCURRENTLY workspace_events_created_at_idx\n  ON workspace_events (created_at DESC)\n  WHERE created_at > now() - interval '90 days';\n```\n\nPertimbangkan materialized view untuk agregasi harian."],
            ['Analisis Sentimen Ulasan Pelanggan', 'edukasi', 'selesai', 'Klasifikasikan 250 respons tiket ke kategori kepuasan, akar komplain, dan urgensi perbaikan.', 'Temuan umumnya terbagi tiga: kecepatan respons, kejelasan dokumentasi, dan stabilitas integrasi. Susun tabel prioritas berdasarkan frekuensi dikali dampak.'],
            ['Draf Proposal Kerja Sama API Enterprise', 'menulis', 'draft', 'Susun proposal integrasi API Lumara Pro untuk perbankan, SLA 99,9%, dan audit keamanan SOC2.', "Struktur proposal:\n1. Ringkasan eksekutif\n2. Lingkup integrasi\n3. SLA dan matriks eskalasi\n4. Kepatuhan SOC2 dan data residency\n5. Skema harga per tier volume"],
        ];

        foreach ($items as $index => [$title, $mode, $status, $prompt, $answer]) {
            $conversation = Conversation::query()->updateOrCreate(
                ['user_id' => $user->id, 'title' => $title],
                [
                    'project_id' => $projects[$index % max(1, $projects->count())] ?? null,
                    'mode' => $mode,
                    'status' => $status,
                    'model_slug' => 'gpt-4o-mini',
                    'tokens_in' => 620 + $index * 90,
                    'tokens_out' => 1240 + $index * 140,
                    'is_favorite' => $index < 2,
                    'last_message_at' => now()->subHours($index * 5 + 1),
                ],
            );

            $conversation->messages()->delete();
            $conversation->messages()->create(['role' => 'user', 'content' => $prompt]);
            $conversation->messages()->create(['role' => 'assistant', 'content' => $answer, 'tokens' => 420 + $index * 40, 'model_slug' => 'gpt-4o-mini']);
        }
    }

    private function seedGenerations(User $user): void
    {
        $palettes = [['#E9E7FF', '#7C5CFF'], ['#FDEBD8', '#F0B27A'], ['#E4F3EC', '#3FBF8F'], ['#E7EEFF', '#5B7CFA'], ['#FBE9F0', '#E86A9A'], ['#EDEDEF', '#111113']];

        $items = [
            ['Modern sustainable workspace interior, daylight skylight, biophilic hanging plants', 'Fotorealistik', '16:9'],
            ['Cute friendly humanoid AI assistant robot, soft matte porcelain texture', '3D Render', '1:1'],
            ['Keramik studio dengan vas terakota dan tekstur tanah liat alami', 'Ilustrasi', '4:3'],
            ['Wayfinding kios antarmuka publik dengan tipografi besar dan kontras tinggi', 'Minimalis', '16:9'],
            ['Paviliun bambu tropis di tepi kolam, cahaya pagi, arsitektur biophilic', 'Cinematic', '16:9'],
            ['Studi warna kampanye skincare dengan gradasi lembut', 'Minimalis', '1:1'],
        ];

        foreach ($items as $index => [$prompt, $style, $ratio]) {
            [$from, $to] = $palettes[$index % count($palettes)];
            $path = 'generations/demo-'.$index.'.svg';

            Storage::disk('public')->put($path, $this->svg($from, $to, $index));

            Generation::query()->updateOrCreate(
                ['user_id' => $user->id, 'prompt' => $prompt],
                [
                    'style' => $style,
                    'aspect_ratio' => $ratio,
                    'kind' => $index === 2 ? 'sketch-to-image' : 'text-to-image',
                    'count' => 1,
                    'model_slug' => 'gpt-image-1',
                    'status' => 'completed',
                    'paths' => [$path],
                    'cost' => 45,
                    'is_favorite' => $index < 2,
                ],
            );
        }
    }

    private function svg(string $from, string $to, int $seed): string
    {
        $id = 'g'.$seed;

        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600">'
            .'<defs><linearGradient id="'.$id.'" x1="0" y1="0" x2="1" y2="1">'
            .'<stop offset="0%" stop-color="'.$from.'"/><stop offset="100%" stop-color="'.$to.'"/>'
            .'</linearGradient></defs>'
            .'<rect width="960" height="600" fill="url(#'.$id.')"/>'
            .'<circle cx="720" cy="140" r="150" fill="#ffffff" opacity="0.35"/>'
            .'<circle cx="230" cy="470" r="210" fill="#ffffff" opacity="0.22"/>'
            .'<rect x="360" y="240" width="240" height="160" rx="32" fill="#ffffff" opacity="0.4"/>'
            .'<text x="480" y="540" font-family="Inter, Arial, sans-serif" font-size="24" fill="#111113" opacity="0.55" text-anchor="middle">Lumara Studio - Render Demo</text>'
            .'</svg>';
    }
}
