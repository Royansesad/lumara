import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ChevronRight, Copy, FileText, Info, Lightbulb, List, Search, Settings2, ShieldCheck, Sparkles, Terminal, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { copyText } from '@/lib/clipboard';
import { cn } from '@/lib/utils';

type Section = { id: string; title: string; body: string };
type Article = { slug: string; topic: string; title: string; excerpt: string; minutes: number; updated: string; intro: string; sections: Section[] };

const topics = ['Memulai Cepat', 'Manajemen', 'Aturan & API', 'Referensi API'];

const articles: Article[] = [
    {
        slug: 'memulai-gateway',
        topic: 'Memulai Cepat',
        title: 'Memulai Cepat dengan Lumara Gateway',
        excerpt: 'Panduan langkah demi langkah untuk mengautentikasi dan mengirimkan permintaan inferensi pertama ke cluster Lumara.',
        minutes: 4,
        updated: 'Diperbarui 3 hari lalu',
        intro:
            'Lumara Gateway menggunakan otentikasi standar berbasis Bearer token yang disematkan pada header HTTP setiap permintaan inferensi. Arsitektur edge routing Lumara mendistribusikan beban komputasi ke simpul terdekat (cluster SGP-01 untuk Asia Tenggara), dengan enkripsi TLS 1.3.',
        sections: [
            {
                id: 'pengantar-gateway',
                title: 'Pengantar Gateway',
                body: 'Gateway adalah satu titik masuk untuk seluruh model yang terdaftar. Permintaan otomatis dirutekan ke provider yang mendukung model tersebut, dan kegagalan provider lokal dialihkan ke kluster sekunder tanpa perubahan kode klien.',
            },
            {
                id: 'mendapatkan-api-key',
                title: 'Mendapatkan API Key',
                body: 'Buka menu API Developer lalu pilih Buat API Key. Kunci hanya ditampilkan sekali; simpan di secret manager dan gunakan header Authorization: Bearer <API_KEY>. Kunci yang dicabut langsung ditolak gateway.',
            },
            {
                id: 'struktur-header',
                title: 'Struktur Header HTTP',
                body: 'Setiap permintaan wajib menyertakan Authorization dan Content-Type: application/json. Sertakan header X-Request-Id untuk memudahkan penelusuran log inferensi bila terjadi insiden.',
            },
            {
                id: 'contoh-sdk',
                title: 'Contoh Kode SDK',
                body: 'Gunakan SDK resmi JavaScript atau panggil REST API langsung. Contoh di bawah mengirim pesan chat dan mencetak balasan model.',
            },
            {
                id: 'error-rate-limit',
                title: 'Penanganan Error & Rate Limit',
                body: 'Kode 429 menandakan batas laju tercapai; terapkan backoff eksponensial. Kode 5xx berasal dari provider dan aman untuk dicoba ulang dengan idempotency key yang sama.',
            },
        ],
    },
    {
        slug: 'menghubungkan-provider',
        topic: 'Memulai Cepat',
        title: 'Menghubungkan Provider AI',
        excerpt: 'Tambahkan kredensial provider OpenAI-compatible dan verifikasi koneksi dari panel admin.',
        minutes: 3,
        updated: 'Diperbarui 1 minggu lalu',
        intro:
            'Provider adalah sumber model yang dipakai aplikasi. Lumara mendukung preset populer dan endpoint custom yang kompatibel dengan OpenAI Chat Completions.',
        sections: [
            {
                id: 'menambah-provider',
                title: 'Menambah provider',
                body: 'Buka Pengaturan → Provider AI, isi nama, base URL, dan API key. Kunci disimpan terenkripsi dan tidak pernah dikirim ke browser.',
            },
            {
                id: 'uji-koneksi',
                title: 'Menguji koneksi',
                body: 'Setelah disimpan, gunakan tombol Uji pada baris provider. Hasil pengujian menampilkan status HTTP dan latensi sehingga kesalahan kredensial cepat terlihat.',
            },
        ],
    },
    {
        slug: 'permintaan-pertama',
        topic: 'Memulai Cepat',
        title: 'Mengirim Permintaan Pertama',
        excerpt: 'Contoh payload chat completion dan cara membaca respons streaming.',
        minutes: 3,
        updated: 'Diperbarui 5 hari lalu',
        intro: 'Endpoint POST /v1/chat/completions menerima riwayat pesan dan mengembalikan balasan model. Gunakan streaming untuk pengalaman chat real-time.',
        sections: [
            {
                id: 'payload-chat',
                title: 'Payload chat',
                body: 'Kirim model, messages, dan temperature. Setiap pesan memiliki role system, user, atau assistant. Batas context mengikuti model yang dipilih.',
            },
            {
                id: 'membaca-stream',
                title: 'Membaca respons streaming',
                body: 'Respons SSE mengirim event delta token lalu event done. Tutup koneksi saat komponen chat dibongkar agar kuota tidak terpakai sia-sia.',
            },
        ],
    },
    {
        slug: 'manajemen-model',
        topic: 'Manajemen',
        title: 'Manajemen Model AI',
        excerpt: 'Aktifkan, uji, dan atur biaya model yang tersedia untuk workspace.',
        minutes: 4,
        updated: 'Diperbarui 2 hari lalu',
        intro: 'Halaman Model menampilkan seluruh model aktif beserta biaya input/output per 1.000 token dan kesehatan provider.',
        sections: [
            {
                id: 'mengaktifkan-model',
                title: 'Mengaktifkan model',
                body: 'Gunakan menu aksi pada baris model untuk mengaktifkan atau menonaktifkan. Model nonaktif tidak muncul pada endpoint /v1/models.',
            },
            {
                id: 'biaya-token',
                title: 'Biaya token',
                body: 'Biaya dihitung dari tokens_in dan tokens_out pada setiap permintaan. Nilai pada tabel adalah estimasi per 1.000 token dan dipakai untuk laporan pemakaian.',
            },
        ],
    },
    {
        slug: 'pengguna-paket',
        topic: 'Manajemen',
        title: 'Mengelola Pengguna & Paket',
        excerpt: 'Tambah akun, ubah paket, dan nonaktifkan akses tanpa menghapus data.',
        minutes: 3,
        updated: 'Diperbarui 4 hari lalu',
        intro: 'Setiap pengguna memiliki paket langganan yang menentukan batas token bulanan dan status akses.',
        sections: [
            {
                id: 'menambah-akun',
                title: 'Menambah akun',
                body: 'Buat pengguna dari halaman Pengguna & Paket. Kata sandi sementara hanya ditampilkan sekali setelah akun dibuat.',
            },
            {
                id: 'menonaktifkan',
                title: 'Menonaktifkan akun',
                body: 'Akun nonaktif tidak dapat login dan sesi web-nya dihentikan, tetapi seluruh riwayat permintaan tetap tersimpan.',
            },
        ],
    },
    {
        slug: 'otomasi',
        topic: 'Manajemen',
        title: 'Otomasi & Penjadwalan',
        excerpt: 'Jalankan aksi otomatis berdasarkan pemicu dan lihat riwayat eksekusinya.',
        minutes: 3,
        updated: 'Diperbarui 1 minggu lalu',
        intro: 'Aturan otomasi menghubungkan pemicu (mis. kuota menipis) dengan aksi (mis. kirim notifikasi) dan dapat diuji sebelum diaktifkan.',
        sections: [
            {
                id: 'membuat-aturan',
                title: 'Membuat aturan',
                body: 'Tentukan pemicu, ambang, dan aksi. Simulasikan aturan untuk memastikan kondisinya sesuai sebelum dijalankan.',
            },
            {
                id: 'menjalankan',
                title: 'Menjalankan aturan',
                body: 'Eksekusi manual tercatat pada audit log beserta jumlah target yang terpengaruh.',
            },
        ],
    },
    {
        slug: 'guardrail',
        topic: 'Aturan & API',
        title: 'Kebijakan Guardrail Prompt',
        excerpt: 'Aturan moderasi yang dijalankan sebelum permintaan diteruskan ke provider.',
        minutes: 3,
        updated: 'Diperbarui 6 hari lalu',
        intro: 'Guardrail memeriksa prompt terhadap kebijakan konten sensitif, data pribadi, jailbreak, dan spam.',
        sections: [
            {
                id: 'tingkat-risiko',
                title: 'Tingkat risiko',
                body: 'Risiko tinggi memblokir permintaan seketika. Risiko sedang dan rendah masuk antrean tinjauan manual pada halaman Moderasi.',
            },
            {
                id: 'keputusan',
                title: 'Keputusan tinjauan',
                body: 'Setiap keputusan (disetujui, ditolak, perlu tinjau) disimpan beserta alasan dan pencatatnya untuk keperluan audit.',
            },
        ],
    },
    {
        slug: 'kuota-rate-limit',
        topic: 'Aturan & API',
        title: 'Batas Kuota & Rate Limit',
        excerpt: 'Cara kerja kuota token bulanan dan batas laju per kunci API.',
        minutes: 3,
        updated: 'Diperbarui 3 hari lalu',
        intro: 'Kuota dihitung dari total token input dan output per siklus penagihan. Rate limit berlaku per kunci API.',
        sections: [
            {
                id: 'siklus-kuota',
                title: 'Siklus kuota',
                body: 'Kuota direset otomatis pada awal siklus penagihan. Pemakaian di atas 90% memicu peringatan pada dasbor.',
            },
            {
                id: 'respons-429',
                title: 'Respons 429',
                body: 'Saat batas laju terlampaui, respons menyertakan Retry-After. Terapkan backoff eksponensial dengan jitter.',
            },
        ],
    },
    {
        slug: 'referensi-endpoint',
        topic: 'Referensi API',
        title: 'Referensi Endpoint v1',
        excerpt: 'Daftar endpoint yang tersedia pada gateway: models, me, chat, dan images.',
        minutes: 4,
        updated: 'Diperbarui 2 hari lalu',
        intro: 'Seluruh endpoint berada di bawah /api/v1 dan memerlukan Bearer token yang aktif.',
        sections: [
            {
                id: 'endpoint-models',
                title: 'GET /v1/models',
                body: 'Mengembalikan daftar model aktif beserta keluarga, context window, dan biaya per 1.000 token.',
            },
            {
                id: 'endpoint-me',
                title: 'GET /v1/me',
                body: 'Mengembalikan identitas pemilik token, nama kunci, dan waktu pemakaian terakhir.',
            },
            {
                id: 'endpoint-inferensi',
                title: 'Chat & images',
                body: 'POST /v1/chat/completions untuk teks dan POST /v1/images/generations untuk gambar. Keduanya mencatat pemakaian token pada log inferensi.',
            },
        ],
    },
    {
        slug: 'penanganan-error',
        topic: 'Referensi API',
        title: 'Penanganan Error',
        excerpt: 'Arti kode status umum dan strategi mencoba ulang yang aman.',
        minutes: 2,
        updated: 'Diperbarui 8 hari lalu',
        intro: 'Error gateway memakai kode HTTP standar dengan body JSON berisi message dan request_id.',
        sections: [
            {
                id: 'kode-4xx',
                title: 'Kode 4xx',
                body: '401 berarti token tidak valid atau dicabut. 422 menandakan validasi payload gagal; perbaiki field yang disebut pada message.',
            },
            {
                id: 'kode-5xx',
                title: 'Kode 5xx',
                body: 'Kesalahan provider. Coba ulang dengan idempotency key yang sama dan backoff, lalu buka tiket bila berulang.',
            },
        ],
    },
];

const icons: Record<string, typeof Sparkles> = {
    'Memulai Cepat': Sparkles,
    Manajemen: Settings2,
    'Aturan & API': ShieldCheck,
    'Referensi API': Terminal,
};

export default function AdminDocs({ sections, feedback }: { sections: { title: string; body: string }[]; feedback?: { helpful: number; not_helpful: number } }) {
    const [query, setQuery] = useState('');
    const [topic, setTopic] = useState(topics[0]);
    const [slug, setSlug] = useState(articles[0].slug);
    const [votes, setVotes] = useState(feedback ?? { helpful: 0, not_helpful: 0 });
    const [voted, setVoted] = useState<string | null>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    const article = articles.find((item) => item.slug === slug) ?? articles[0];
    const topicArticles = articles.filter((item) => item.topic === topic);
    const matches = useMemo(() => {
        const term = query.trim().toLowerCase();

        if (term === '') {
            return [];
        }

        return articles.filter((item) => `${item.title} ${item.excerpt} ${item.topic} ${item.sections.map((section) => `${section.title} ${section.body}`).join(' ')}`.toLowerCase().includes(term));
    }, [query]);

    const index = topicArticles.findIndex((item) => item.slug === article.slug);
    const previous = index > 0 ? topicArticles[index - 1] : null;
    const next = index >= 0 && index < topicArticles.length - 1 ? topicArticles[index + 1] : null;

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                searchRef.current?.focus();
            }
        };

        window.addEventListener('keydown', handler);

        return () => window.removeEventListener('keydown', handler);
    }, []);

    const open = (item: Article) => {
        setTopic(item.topic);
        setSlug(item.slug);
        setQuery('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const vote = async (value: 'helpful' | 'not_helpful') => {
        if (voted === article.slug) {
            return;
        }

        try {
            const result = await api.post<{ feedback: { helpful: number; not_helpful: number } }>('/admin/dokumentasi/masukan', { slug: article.slug, value });
            setVotes(result.feedback);
            setVoted(article.slug);
            toast.success(value === 'helpful' ? 'Terima kasih atas masukannya.' : 'Masukan dicatat untuk perbaikan artikel.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menyimpan masukan.');
        }
    };

    return (
        <>
            <Head title="Dokumentasi" />

            <div className="space-y-5">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                        ref={searchRef}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Cari panduan integrasi, referensi API, skema webhook, atau aturan otomasi..."
                        className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-28 text-[11px] outline-none focus:border-violet/40"
                    />
                    <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                        <span className="rounded border border-border px-1.5 py-0.5 text-[8.5px] text-muted-foreground">⌘K</span>
                        <span className="rounded border border-border px-1.5 py-0.5 text-[8.5px] text-muted-foreground">v2.6.4</span>
                    </div>
                </div>

                <div className="grid items-start gap-6 xl:grid-cols-[188px_minmax(0,1fr)_210px]">
                    <div className="space-y-4">
                        <p className="flex items-center gap-1.5 px-1 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                            Topik Dokumentasi
                            <FileText className="size-3" />
                        </p>
                        <nav className="space-y-0.5">
                            {topics.map((item) => {
                                const Icon = icons[item];
                                const isActive = topic === item && query === '';

                                return (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => {
                                            setQuery('');
                                            setTopic(item);
                                            setSlug(articles.find((entry) => entry.topic === item)?.slug ?? articles[0].slug);
                                        }}
                                        className={cn(
                                            'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] transition',
                                            isActive ? 'bg-[#efe9fd] font-medium text-[#5b3fc9]' : 'text-[#4b4b56] hover:bg-secondary/60',
                                        )}
                                    >
                                        <Icon className="size-3.5" />
                                        <span className="min-w-0 flex-1 truncate">{item}</span>
                                        {isActive && <ChevronRight className="size-3" />}
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="space-y-1 border-t border-border/70 pt-3">
                            {topicArticles.map((item) => (
                                <button
                                    key={item.slug}
                                    type="button"
                                    onClick={() => open(item)}
                                    className={cn('block w-full rounded-lg px-2.5 py-1.5 text-left text-[10px] leading-4', article.slug === item.slug ? 'bg-secondary font-medium' : 'text-muted-foreground hover:bg-secondary/50')}
                                >
                                    {item.title}
                                </button>
                            ))}
                        </div>

                        <div className="rounded-[12px] bg-secondary/60 p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[8px] text-muted-foreground">Status</p>
                                    <p className="text-[8px] text-muted-foreground">Gateway</p>
                                </div>
                                <p className="flex items-center gap-1 text-[8.5px] font-medium text-[#2f9e63]">
                                    <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                    Normal
                                </p>
                            </div>
                            <p className="mt-1.5 text-[8px] leading-4 text-muted-foreground">Region SGP-01 latensi rata-rata 18ms. Semua endpoint beroperasi 100%.</p>
                        </div>
                    </div>

                    {query !== '' ? (
                        <div className="min-w-0">
                            <p className="text-[9px] text-muted-foreground">Hasil pencarian untuk &ldquo;{query}&rdquo;</p>
                            <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">{matches.length} artikel ditemukan</h1>
                            <div className="mt-4 divide-y divide-border/70 rounded-[12px] border border-border">
                                {matches.map((item) => (
                                    <button key={item.slug} type="button" onClick={() => open(item)} className="block w-full px-4 py-3 text-left hover:bg-secondary/30">
                                        <p className="text-[8.5px] text-muted-foreground">{item.topic}</p>
                                        <p className="mt-0.5 text-[12px] font-medium">{item.title}</p>
                                        <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">{item.excerpt}</p>
                                    </button>
                                ))}
                                {matches.length === 0 && <p className="px-4 py-10 text-center text-[11px] text-muted-foreground">Tidak ada artikel yang cocok. Coba kata kunci lain atau buka tiket bantuan.</p>}
                            </div>
                        </div>
                    ) : (
                        <article className="min-w-0">
                            <p className="text-[9px] text-muted-foreground">
                                Dokumentasi / {article.topic} / {article.title}
                            </p>
                            <h1 className="mt-2 max-w-[340px] text-[24px] font-semibold leading-tight tracking-[-0.03em]">{article.title}</h1>
                            <p className="mt-2 max-w-[420px] text-[11px] leading-6 text-[#4b4b56]">{article.intro}</p>
                            <p className="mt-3 flex items-center gap-3 text-[8.5px] text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <span className="grid size-3.5 place-items-center rounded-full border border-border text-[7px]">{article.minutes}</span>
                                    {article.minutes} menit baca
                                </span>
                                <span className="flex items-center gap-1">
                                    <span className="size-1.5 rounded-full bg-border" />
                                    {article.updated}
                                </span>
                            </p>

                            <div className="mt-6 space-y-5">
                                {article.sections.map((section) => (
                                    <section key={section.id} id={`section-${section.id}`} className="scroll-mt-6">
                                        <h2 className="text-[13px] font-semibold tracking-[-0.01em]">{section.title}</h2>
                                        <p className="mt-1 text-[10.5px] leading-[1.9] text-[#3f3f49]">{section.body}</p>

                                        {section.id === 'contoh-sdk' && (
                                            <div className="mt-3 overflow-hidden rounded-[12px] bg-[#1a1a1f] p-4">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="size-1.5 rounded-full bg-[#4cc38a]" />
                                                    <span className="size-1.5 rounded-full bg-[#f5be4f]" />
                                                    <span className="size-1.5 rounded-full bg-[#f26a5c]" />
                                                    <span className="ml-2 text-[8.5px] text-white/45">JavaScript (Node.js SDK)</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            void copyText(SDK_SNIPPET).then((copied) => {
                                                                if (copied) {
                                                                    toast.success('Kode disalin.');
                                                                } else {
                                                                    toast.error('Gagal menyalin kode.');
                                                                }
                                                            });
                                                        }}
                                                        className="ml-auto inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[8.5px] text-white"
                                                    >
                                                        <Copy className="size-2.5" />
                                                        Salin Kode
                                                    </button>
                                                </div>
                                                <pre className="mt-3 overflow-x-auto font-mono text-[9px] leading-5 text-white/75">{SDK_SNIPPET}</pre>
                                            </div>
                                        )}

                                        {section.id === 'error-rate-limit' && (
                                            <div className="mt-3 flex gap-2.5 rounded-[10px] bg-[#f7f6f9] p-3">
                                                <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-[#b07818]" />
                                                <div>
                                                    <p className="text-[10px] font-semibold">Tips Praktis</p>
                                                    <p className="mt-0.5 text-[9.5px] leading-4 text-[#6d6d78]">
                                                        Gunakan kunci staging selama pengujian integrasi lokal agar kuota enterprise produksi tidak terpakai.
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </section>
                                ))}
                            </div>

                            {sections.length > 0 && article.slug === 'memulai-gateway' && (
                                <div className="mt-5 rounded-[10px] border border-border/70 p-3">
                                    <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Catatan internal workspace</p>
                                    {sections.map((section) => (
                                        <p key={section.title} className="mt-1.5 text-[10px] leading-5 text-[#4b4b56]">
                                            <span className="font-medium">{section.title}:</span> {section.body}
                                        </p>
                                    ))}
                                </div>
                            )}

                            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[12px] bg-[#f7f6f9] px-4 py-3">
                                <div>
                                    <p className="text-[11px] font-medium">Apakah artikel ini membantu Anda?</p>
                                    <p className="text-[9px] text-muted-foreground">
                                        {votes.helpful} membantu · {votes.not_helpful} tidak membantu
                                    </p>
                                </div>
                                <div className="ml-auto flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => void vote('helpful')}
                                        disabled={voted === article.slug}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe8da] bg-[#f2fbf6] px-3 py-1.5 text-[10px] font-medium text-[#2f9e63] disabled:opacity-60"
                                    >
                                        <ThumbsUp className="size-3" />
                                        Ya
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void vote('not_helpful')}
                                        disabled={voted === article.slug}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-[10px] font-medium text-muted-foreground disabled:opacity-60"
                                    >
                                        <ThumbsDown className="size-3" />
                                        Tidak
                                    </button>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap items-start justify-between gap-4 border-t border-border/70 pt-4">
                                <div>
                                    <p className="text-[8.5px] text-muted-foreground">Topik sebelumnya:</p>
                                    {previous ? (
                                        <button type="button" onClick={() => open(previous)} className="mt-0.5 text-left text-[11px] font-medium">
                                            {previous.title}
                                        </button>
                                    ) : (
                                        <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">Awal topik</p>
                                    )}
                                </div>
                                <button type="button" onClick={() => next && open(next)} disabled={!next} className="group flex items-center gap-2 text-right disabled:opacity-50">
                                    <div>
                                        <p className="text-[8.5px] text-[#5b3fc9]">{next ? 'Lanjut:' : 'Akhir topik'}</p>
                                        <p className="mt-0.5 text-[11px] font-medium text-[#5b3fc9]">{next?.title ?? 'Semua artikel dibaca'}</p>
                                    </div>
                                    <ArrowRight className="size-3.5 text-[#5b3fc9] transition group-hover:translate-x-0.5" />
                                </button>
                            </div>
                        </article>
                    )}

                    <div className="space-y-4">
                        <p className="flex items-center justify-between text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                            Di Halaman Ini
                            <List className="size-3" />
                        </p>
                        <div className="space-y-1">
                            {article.sections.map((section, sectionIndex) => (
                                <button
                                    key={section.id}
                                    type="button"
                                    onClick={() => {
                                        setQuery('');
                                        document.getElementById(`section-${section.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }}
                                    className={cn('block w-full rounded-md px-2 py-1 text-left text-[9.5px]', sectionIndex === 0 ? 'bg-[#efe9fd] font-medium text-[#5b3fc9]' : 'text-[#6d6d78] hover:bg-secondary/60')}
                                >
                                    {section.title}
                                </button>
                            ))}
                        </div>

                        <div className="rounded-[12px] bg-[#f7f6f9] p-3">
                            <p className="flex items-center gap-1 text-[9px] text-muted-foreground">
                                <Info className="size-3" />
                                Perlu panduan teknis khusus?
                            </p>
                            <Link href="/admin/bantuan" className="mt-2 flex w-full items-center justify-between rounded-full bg-white px-3 py-1.5 text-[9px] font-medium">
                                Buka tiket bantuan admin
                                <ArrowRight className="size-2.5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

const SDK_SNIPPET = `import { LumaraClient } from '@lumara/sdk';

const client = new LumaraClient({
  apiKey: process.env.LUMARA_API_KEY,
  cluster: 'sgp-01',
});

const response = await client.chat.create({
  model: 'assistant-v2.6',
  messages: [{ role: 'user', content: 'Halo' }],
});

console.log(response.choices[0].message);`;
