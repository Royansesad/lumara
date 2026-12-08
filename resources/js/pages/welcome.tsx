import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUp,
    BadgeCheck,
    Brain,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    Code2,
    FileText,
    GraduationCap,
    LayoutGrid,
    Lock,
    MessageSquare,
    Monitor,
    PenLine,
    Play,
    ShieldCheck,
    Sparkles,
    TrendingUp,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const navLinks = ['Fitur', 'Solusi', 'Pelanggan', 'Harga', 'Sumber daya'];

const logos = ['TechMedia', 'FinPintar', 'EduKarsa', 'GlobalKorp', 'StudioSinar', 'LogikaCloud'];

const needs = [
    {
        title: 'Menulis & Redaksi',
        body: 'Draf artikel, laporan riset, salinan pemasaran, dan rangkuman dokumen dalam hitungan detik.',
        icon: PenLine,
        tint: 'bg-[#ece7fd]',
        color: 'text-[#6b4ce6]',
        link: 'text-[#6b4ce6]',
    },
    {
        title: 'Pemrograman & Logika',
        body: 'Debug skrip, arsitektur data, generate fungsi refactor, dan dokumentasi API otomatis terstruktur.',
        icon: Code2,
        tint: 'bg-[#e6eefd]',
        color: 'text-[#3f6ed8]',
        link: 'text-[#3f6ed8]',
    },
    {
        title: 'Edukasi & Belajar',
        body: 'Pahami konsep rumit, susun kuis adaptif, bedah jurnal ilmiah, dan ringkas materi kurikulum terpadu.',
        icon: GraduationCap,
        tint: 'bg-[#e3f4ea]',
        color: 'text-[#2f9e63]',
        link: 'text-[#2f9e63]',
    },
    {
        title: 'Kreasi Gambar',
        body: 'Visualisasikan konsep via prompt teks dan ubah coretan sketsa jadi aset ilustrasi resolusi tinggi.',
        icon: Brain,
        tint: 'bg-[#fdeee0]',
        color: 'text-[#e0913a]',
        link: 'text-[#14141a]',
    },
];

const steps = [
    { n: '1', title: 'Buat akun', body: 'Registrasi instan 30 detik tanpa kartu kredit.' },
    { n: '2', title: 'Pilih mode', body: 'Sesuaikan modul: Menulis, Pemrograman, atau Kreasi Gambar.' },
    { n: '3', title: 'Mulai membuat', body: 'Dapatkan output cerdas dengan konteks proyek terintegrasi.' },
];

type PreviewTab = {
    label: string;
    file: string;
    badge: string;
    version: string;
    bullets: { icon: React.ComponentType<{ className?: string }>; tint: string; color: string; title: string; body: string }[];
};

const previewTabs: PreviewTab[] = [
    {
        label: 'Menulis',
        file: 'Strategi_Go_To_Market_Q3.md',
        badge: 'Draf Otomatis',
        version: 'v2.6 Aktif',
        bullets: [
            {
                icon: Zap,
                tint: 'bg-[#ece7fb]',
                color: 'text-[#6b4ce6]',
                title: 'Inferensi 18ms Super Responsif',
                body: 'Generasi kalimat tanpa jeda, dirancang agar tidak menghambat aliran berpikir kreatif Anda.',
            },
            {
                icon: ShieldCheck,
                tint: 'bg-[#e3f4ea]',
                color: 'text-[#2f9e63]',
                title: 'Privasi Korporat Terjamin',
                body: 'Data Anda tidak pernah dipakai untuk melatih model publik umum. Enkripsi zero-knowledge standar perbankan.',
            },
            {
                icon: LayersIcon,
                tint: 'bg-[#fdf1e0]',
                color: 'text-[#e0913a]',
                title: 'Ekosistem Konteks Terpadu',
                body: 'Pindahkan hasil penulisan ke modul kode atau kanvas gambar secara mulus tanpa kehilangan data referensi.',
            },
        ],
    },
    {
        label: 'Pemrograman',
        file: 'billing-gateway.ts',
        badge: 'Lulus Uji',
        version: 'v1.4 Aktif',
        bullets: [
            {
                icon: Code2,
                tint: 'bg-[#e6eefd]',
                color: 'text-[#3f6ed8]',
                title: 'Refactor Sadar Konteks',
                body: 'Ubah satu fungsi, lalu Lumara menyelaraskan tipe, impor, dan uji yang ikut terdampak.',
            },
            {
                icon: ShieldCheck,
                tint: 'bg-[#e3f4ea]',
                color: 'text-[#2f9e63]',
                title: 'Uji & Lint Sebelum Terapkan',
                body: 'Setiap patch dijalankan di sandbox: 24 uji lulus dan lint bersih sebelum masuk repositori.',
            },
            {
                icon: LayersIcon,
                tint: 'bg-[#fdf1e0]',
                color: 'text-[#e0913a]',
                title: 'Dokumentasi Ikut Terjaga',
                body: 'Penjelasan arsitektur tersimpan bersama kode dan siap diekspor menjadi dokumen teknis.',
            },
        ],
    },
    {
        label: 'Gambar',
        file: 'kanvas-kampanye-q3.png',
        badge: 'Render 4K',
        version: 'v3.1 Aktif',
        bullets: [
            {
                icon: Sparkles,
                tint: 'bg-[#ece7fb]',
                color: 'text-[#6b4ce6]',
                title: 'Prompt Menjadi Kanvas',
                body: 'Deskripsikan konsep, Lumara menyusun komposisi, pencahayaan, dan palet warna dalam sekali jalan.',
            },
            {
                icon: Zap,
                tint: 'bg-[#e6eefd]',
                color: 'text-[#3f6ed8]',
                title: 'Varian Konsisten',
                body: 'Ubah gaya atau rasio dengan seed yang sama tanpa kehilangan konsistensi karakter visual.',
            },
            {
                icon: LayersIcon,
                tint: 'bg-[#e3f4ea]',
                color: 'text-[#2f9e63]',
                title: 'Aset Siap Pakai',
                body: 'Latar transparan, ukuran sosial media, hingga vektor siap unduh dalam satu klik.',
            },
        ],
    },
    {
        label: 'Proyek',
        file: 'Sprint 12 — Peluncuran Q3',
        badge: '6 Anggota',
        version: 'v12.0 Aktif',
        bullets: [
            {
                icon: LayoutGrid,
                tint: 'bg-[#ece7fb]',
                color: 'text-[#6b4ce6]',
                title: 'Satu Papan untuk Semua Modul',
                body: 'Hasil menulis, kode, dan gambar menempel langsung ke tugas proyek yang terkait.',
            },
            {
                icon: CheckCircle2,
                tint: 'bg-[#e3f4ea]',
                color: 'text-[#2f9e63]',
                title: 'Sprint Transparan',
                body: 'Progres tiap anggota terlihat real-time lengkap dengan ringkasan mingguan otomatis.',
            },
            {
                icon: ShieldCheck,
                tint: 'bg-[#fdf1e0]',
                color: 'text-[#e0913a]',
                title: 'Peran & Izin Rapi',
                body: 'Batasi akses per divisi dengan RBAC dan simpan jejak audit aktivitas secara lengkap.',
            },
        ],
    },
];

const plans = [
    {
        label: 'GRATIS',
        name: 'Gratis',
        price: 'Rp 0',
        priceYearly: 'Rp 0',
        billedYearly: 'Gratis selamanya, tanpa kartu kredit',
        period: '/ bulan',
        body: 'Cocok untuk eksplorasi mandiri dan mencoba kapabilitas dasar Lumara.',
        features: ['1.000 prompt / bulan', 'Akses Lumara Flash (Latensi standar)', '1 workspace mandiri', 'Dukungan komunitas Discord'],
        cta: 'Daftar Akun Gratis',
        tone: 'plain' as const,
    },
    {
        label: 'PAKET PRO',
        name: 'Pro',
        price: 'Rp 99.000',
        priceYearly: 'Rp 79.000',
        billedYearly: 'Rp 948.000 / tahun',
        period: '/ bulan',
        body: 'Untuk profesional independen dan pencipta konten dengan beban kerja intensif.',
        features: ['Kuota prompt tak terbatas', 'Akses Assistant v2.6 & Diffusion Ultra', 'Memori proyek tanpa batas', 'Prioritas inferensi cepat 18ms', 'Ekspor format lengkap (Markdown, PDF, DOCX)'],
        cta: 'Tingkatkan ke Pro',
        tone: 'popular' as const,
    },
    {
        label: 'PAKET TIM',
        name: 'Tim',
        price: 'Rp 249.000',
        priceYearly: 'Rp 199.000',
        billedYearly: 'Rp 2.388.000 / pengguna / tahun',
        period: '/ pengguna / bln',
        body: 'Solusi kolaboratif berskala perusahaan dengan keamanan & kendali penuh.',
        features: ['Semua fitur di Paket Pro', 'Ruang kerja kolaborasi multi-anggota', 'Kontrol izin peran (RBAC) & SSO SAML', 'Analitik biaya API & SLA 99,9% Uptime', 'Manajer akun khusus & onboarding privat'],
        cta: 'Buat Rencana Tim',
        tone: 'team' as const,
    },
];

const comparison = [
    { feature: 'Akurasi & Kapabilitas Model', free: 'Lumara Flash (Dasar)', pro: 'Assistant v2.6 Ultra', team: 'Assistant v2.6 Enterprise' },
    { feature: 'Kuota Token Bulanan', free: '500.000 token', pro: 'Tak terbatas', team: 'Tak terbatas (Prioritas Klaster)' },
    { feature: 'Memori Konteks Projek', free: 'Hingga 8.000 token', pro: 'Hingga 128.000 token', team: 'Hingga 500.000 token' },
    { feature: 'Ekspor Kode, Dokumen & Visual', free: 'Teks biasa (.txt)', pro: 'Semua Format + 4K PNG', team: 'Semua Format + API Webhook' },
    { feature: 'Dukungan Teknis', free: 'Komunitas Discord', pro: 'Email 24 Jam', team: 'Dedicated Slack & Telepon' },
];

const testimonials = [
    {
        quote:
            '"Lumara memangkas waktu penyusunan proposal tender dari 4 hari menjadi hanya 2 jam. Memori multi-sesi-bersama benar-benar memahami terminologi teknis kami."',
        name: 'Rian Anggara',
        role: 'VP Engineering, LogikaCloud',
        initials: 'RA',
        tint: 'bg-[#dcd5fb] text-[#4b2fb5]',
    },
    {
        quote:
            '"Fitur sketsa ke UI adalah penyelamat hidup di tim desain kami. Ide awal klien bisa langsung divisualisasikan dalam mockup realistis saat rapat langsung."',
        name: 'Dita Sabrina',
        role: 'Head of Design, StudioSinar',
        initials: 'DS',
        tint: 'bg-[#d9f0e4] text-[#20794b]',
    },
    {
        quote:
            '"Dukungan enkripsi ketat dan ketiadaan retensi prompt publik membuat pimpinan kepatuhan bank kami memberikan persetujuan tanpa ragu."',
        name: 'Bima Hapsoro',
        role: 'Lead Data Architect, FinPintar',
        initials: 'BH',
        tint: 'bg-[#dce8fb] text-[#2659a8]',
    },
];

const faqs = [
    {
        q: 'Apakah data dan prompt saya aman dari pelatihan model umum?',
        a: 'Sangat aman. Lumara AI menerapkan prinsip Zero Data Retention pada model pihak ketiga dan tidak pernah memanfaatkan dokumen rahasia, prompt, maupun repositori kode Anda untuk melatih model umum tanpa persetujuan eksplisit tertulis.',
    },
    { q: 'Bisakah saya membatalkan atau mengubah paket kapan saja?', a: 'Bisa. Semua paket berjalan tanpa kontrak minimum. Anda dapat meningkatkan, menurunkan, atau membatalkan langganan dari halaman Langganan & Tagihan.' },
    { q: 'Model kecerdasan buatan apa yang digunakan oleh Lumara?', a: 'Lumara memakai kombinasi model Omni dan Claude melalui provider pilihan Anda, ditambah model gambar khusus untuk studio visual.' },
    { q: 'Apakah Lumara bisa digunakan bersama seluruh anggota tim?', a: 'Ya. Paket Tim menyediakan ruang kerja kolaborasi multi-anggota dengan kontrol izin peran, SSO SAML, dan analitik pemakaian bersama.' },
    { q: 'Bagaimana cara mengekspor hasil tulisan, kode, atau gambar?', a: 'Setiap hasil dapat diekspor ke Markdown, PDF, DOCX, atau 4K PNG langsung dari panel artefak percakapan.' },
];

export default function Welcome() {
    const [openFaq, setOpenFaq] = useState(0);
    const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
    const [tab, setTab] = useState('Menulis');
    const activeTab = previewTabs.find((item) => item.label === tab) ?? previewTabs[0];

    return (
        <>
            <Head title="Lumara AI — Asisten AI yang menulis, merancang, dan belajar bersama Anda" />

            <div className="min-h-screen bg-[#fbf9fb] text-[#14141a]">
                <header className="sticky top-4 z-50 px-4">
                    <div className="mx-auto flex h-[64px] w-full max-w-[960px] items-center justify-between gap-4 rounded-full border border-[#eeeef3] bg-white/95 px-3 shadow-[0_18px_45px_-34px_rgba(24,20,48,0.45)] backdrop-blur">
                        <Link href="/" className="flex items-center gap-2.5 pl-2">
                            <span className="grid size-[30px] place-items-center rounded-[10px] bg-[#14141a] text-[15px] font-semibold text-white">L</span>
                            <span className="text-[17px] font-semibold tracking-[-0.02em]">Lumara AI</span>
                        </Link>

                        <nav className="hidden items-center gap-7 text-[13px] text-[#6d6d78] lg:flex">
                            {navLinks.map((link) => (
                                <a key={link} href="#fitur" className="transition hover:text-[#14141a]">
                                    {link}
                                </a>
                            ))}
                        </nav>

                        <div className="flex items-center gap-2">
                            <Link
                                href="/register"
                                className="rounded-full bg-[#14141a] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#14141a]/90"
                            >
                                Mulai gratis
                            </Link>
                            <Link
                                href="/login"
                                aria-label="Masuk"
                                className="grid size-[34px] place-items-center rounded-full border border-[#e8e8ee] text-[#14141a] transition hover:bg-[#f5f3f8]"
                            >
                                <UserIcon className="size-4" />
                            </Link>
                        </div>
                    </div>
                </header>

                <main>
                    {/* Hero */}
                    <section className="relative overflow-hidden bg-[radial-gradient(ellipse_55%_48%_at_50%_-8%,#eae5fb_0%,#f3f0fc_38%,#fbf9fb_72%)] px-6 pb-24 pt-[70px]">
                        <div className="relative mx-auto max-w-[1136px]">
                            <div className="flex justify-center">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#ece7fb] px-3.5 py-1.5 text-[12px] font-medium text-[#6b4ce6]">
                                    <ChevronLeft className="size-3.5" />
                                    Didukung Assistant v2.6
                                </span>
                            </div>

                            <h1 className="mx-auto mt-6 max-w-[920px] text-center text-[40px] font-semibold leading-[1.14] tracking-[-0.035em] sm:text-[52px]">
                                Asisten AI yang menulis, merancang,
                                <br className="hidden sm:block" /> dan belajar bersama Anda
                            </h1>

                            <p className="mx-auto mt-5 max-w-[600px] text-center text-[15px] leading-7 text-[#6d6d78]">
                                Satu ruang kerja untuk teks, kode, gambar, dan proyek. Cepat, aman, dan mudah dipakai tim Anda.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                                <Link
                                    href="/register"
                                    className="inline-flex items-center gap-2 rounded-full bg-[#14141a] px-6 py-3 text-[14px] font-medium text-white transition hover:bg-[#14141a]/90"
                                >
                                    Mulai gratis
                                    <ArrowRight className="size-4" />
                                </Link>
                                <a
                                    href="#cara-kerja"
                                    className="inline-flex items-center gap-2 rounded-full border border-[#ececf1] bg-white px-6 py-3 text-[14px] font-medium shadow-[0_10px_30px_-26px_rgba(20,20,40,0.5)]"
                                >
                                    <Play className="size-3.5" />
                                    Lihat demo
                                </a>
                            </div>

                            {/* App preview */}
                            <div className="relative mx-auto mt-14 max-w-[1024px]">
                                <div className="overflow-hidden rounded-[20px] border border-[#eeeef3] bg-white p-3 shadow-[0_40px_90px_-60px_rgba(30,24,70,0.5)]">
                                    <div className="relative flex items-center gap-1.5 px-2 pb-3">
                                        <span className="size-[9px] rounded-full bg-[#f26a5c]" />
                                        <span className="size-[9px] rounded-full bg-[#f5be4f]" />
                                        <span className="size-[9px] rounded-full bg-[#4cc38a]" />
                                        <span className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#f4f3f8] px-3 py-1 text-[10.5px] text-[#6d6d78]">
                                            <Lock className="size-2.5" />
                                            app.lumara.ai/workspace
                                        </span>
                                    </div>

                                    <div className="rounded-[14px] bg-[#f7f5fd] p-5">
                                        <div className="flex items-center gap-3 rounded-full border border-[#ebe8f5] bg-white px-4 py-2.5">
                                            <Sparkles className="size-4 shrink-0 text-[#7c5cff]" />
                                            <span className="min-w-0 flex-1 truncate text-[12px] text-[#3f3f49]">
                                                Analisis metrik latensi model v2.6 dan buat ringkasan eksekutif untuk tim produk....
                                            </span>
                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#14141a] px-3.5 py-1.5 text-[11px] font-medium text-white">
                                                Kirim
                                                <ArrowUp className="size-3" />
                                            </span>
                                        </div>

                                        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10.5px] text-[#8a8a95]">
                                            <span>Rekomendasi:</span>
                                            {['#RingkasanEksekutif', '#KodeBersih', '#AuditModel'].map((chip) => (
                                                <span key={chip} className="rounded-full bg-[#efedf7] px-2.5 py-1 text-[#5c5c69]">
                                                    {chip}
                                                </span>
                                            ))}
                                        </div>

                                        <div className="mt-4 grid gap-3 md:grid-cols-[1.75fr_1fr]">
                                            <div className="rounded-[12px] border border-[#eeeef3] bg-white p-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="grid size-6 place-items-center rounded-full bg-[#7c5cff] text-[10px] font-semibold text-white">L</span>
                                                    <span className="text-[11.5px] font-semibold">Lumara Copilot</span>
                                                    <span className="ml-auto text-[10px] text-[#9a9aa4]">18ms · Selesai</span>
                                                </div>
                                                <p className="mt-2.5 text-[11.5px] leading-6 text-[#3f3f49]">
                                                    Saya telah menyusun analisis arsitektur token dan perbandingan efisiensi model v2.6 vs v2.5.
                                                    Latensi inferensi terpangkas hingga <span className="font-semibold">32%</span> dengan akurasi semantik stabil pada 99,4%.
                                                </p>
                                                <div className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#f6f5fa] px-3 py-2">
                                                    <FileText className="size-3.5 text-[#7c5cff]" />
                                                    <span className="min-w-0 flex-1 truncate text-[10.5px] text-[#4b4b56]">Ringkasan-Model-Q2-2026.pdf</span>
                                                    <span className="text-[10px] font-medium text-[#7c5cff]">Unduh draf</span>
                                                </div>
                                            </div>

                                            <div className="rounded-[12px] border border-[#eeeef3] bg-white p-4">
                                                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#9a9aa4]">Status Inferensi</p>
                                                <p className="mt-1.5 text-[21px] font-semibold tracking-[-0.02em]">99.98% Stabil</p>
                                                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#e9e6f6]">
                                                    <div className="h-full w-[92%] rounded-full bg-[#7c5cff]" />
                                                </div>
                                                <p className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-[#2f9e63]">
                                                    <CheckCircle2 className="size-3" />
                                                    Enkripsi Zero-Log Aktif
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* floating cards */}
                                <div className="absolute -left-6 -top-14 hidden w-[268px] rounded-[16px] border border-[#f0f0f4] bg-white p-3 shadow-[0_22px_50px_-30px_rgba(30,24,70,0.45)] lg:block">
                                    <div className="flex items-center gap-3">
                                        <div className="flex -space-x-2">
                                            <span className="grid size-7 place-items-center rounded-full border-2 border-white bg-[#7c5cff] text-[8.5px] font-semibold text-white">SR</span>
                                            <span className="grid size-7 place-items-center rounded-full border-2 border-white bg-[#14141a] text-[8.5px] font-semibold text-white">AL</span>
                                            <span className="grid size-7 place-items-center rounded-full border-2 border-white bg-[#e9e9ef] text-[8.5px] font-semibold text-[#4b4b56]">+9</span>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-[10px] text-[#8a8a95]">Pengguna aktif</p>
                                            <p className="text-[17px] font-semibold tracking-[-0.02em]">12.493</p>
                                        </div>
                                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#e8f6ee] px-1.5 py-0.5 text-[9px] font-semibold text-[#2f9e63]">
                                            ▲ 8,6%
                                        </span>
                                    </div>
                                </div>

                                <div className="absolute -right-4 bottom-[-34px] hidden w-[286px] rounded-[16px] border border-[#f0f0f4] bg-white p-3.5 shadow-[0_22px_50px_-30px_rgba(30,24,70,0.4)] lg:block">
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-8 place-items-center rounded-full bg-[#e8f6ee]">
                                            <Check className="size-4 text-[#2f9e63]" />
                                        </span>
                                        <div>
                                            <p className="text-[10px] text-[#8a8a95]">Tingkat keberhasilan</p>
                                            <p className="text-[17px] font-semibold tracking-[-0.02em]">276.862 tugas</p>
                                        </div>
                                        <svg viewBox="0 0 64 24" className="ml-auto h-6 w-16 text-[#2f9e63]" fill="none">
                                            <path d="M1 19 L11 16 L20 18 L29 10 L38 13 L47 7 L56 9 L62 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Logo strip */}
                    <section className="px-6 pb-20">
                        <div className="mx-auto max-w-[1136px]">
                            <p className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a8a95]">
                                Dipercaya tim yang berkembang cepat di seluruh nusantara &amp; global
                            </p>
                            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                                {logos.map((logo) => (
                                    <div key={logo} className="grid h-[56px] place-items-center rounded-[12px] bg-[#f4f2f7] text-[15px] font-semibold tracking-[-0.01em] text-[#6d6d78]">
                                        {logo}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Empat kebutuhan */}
                    <section id="fitur" className="bg-[#f5f3f7] px-6 py-[86px]">
                        <div className="mx-auto max-w-[1136px]">
                            <div className="text-center">
                                <h2 className="text-[32px] font-semibold tracking-[-0.03em]">Satu asisten, empat kebutuhan</h2>
                                <p className="mx-auto mt-3 max-w-[640px] text-[14px] leading-6 text-[#6d6d78]">
                                    Disesuaikan secara intuitif untuk alur kerja kreatif, teknis, dan bisnis Anda setiap hari.
                                </p>
                            </div>

                            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                {needs.map((need) => (
                                    <div key={need.title} className="flex flex-col rounded-[16px] border border-[#ececf1] bg-white p-6">
                                        <span className={cn('grid size-10 place-items-center rounded-[12px]', need.tint)}>
                                            <need.icon className={cn('size-[18px]', need.color)} />
                                        </span>
                                        <p className="mt-5 text-[17px] font-semibold tracking-[-0.02em]">{need.title}</p>
                                        <p className="mt-2 text-[13px] leading-6 text-[#6d6d78]">{need.body}</p>
                                        <Link href="/register" className={cn('mt-7 inline-flex items-center gap-1.5 text-[13px] font-medium', need.link)}>
                                            Coba sekarang
                                            <ArrowRight className="size-3.5" />
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Bento */}
                    <section className="bg-[#fcfafa] px-6 py-[86px]">
                        <div className="mx-auto max-w-[1136px]">
                            <div className="text-center">
                                <h2 className="text-[32px] font-semibold leading-[1.2] tracking-[-0.03em]">
                                    Semua yang Anda butuhkan dalam satu ruang kerja
                                </h2>
                                <p className="mx-auto mt-3 max-w-[620px] text-[14px] leading-6 text-[#6d6d78]">
                                    Kekuatan komputasi AI generasi terbaru dengan tata kelola biaya dan privasi yang transparan.
                                </p>
                            </div>

                            <div className="mt-10 grid gap-6 lg:grid-cols-2">
                                {/* Chat context */}
                                <div className="rounded-[20px] border border-[#ececf1] bg-white p-8">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ece7fb] px-3 py-1 text-[11px] font-medium text-[#6b4ce6]">
                                        <MessageSquare className="size-3" />
                                        Memori Proyek Multi-Sesi
                                    </span>
                                    <h3 className="mt-4 text-[25px] font-semibold tracking-[-0.03em]">Chat yang mengingat konteks proyek</h3>
                                    <p className="mt-2 max-w-[430px] text-[13px] leading-6 text-[#6d6d78]">
                                        Lumara memahami dependensi antar file, draf sebelumnya, serta preferensi gaya penulisan tim Anda tanpa perlu mengulang instruksi awal.
                                    </p>

                                    <div className="mt-6 rounded-[12px] bg-[#f6f5f8] p-4">
                                        <div className="flex items-center gap-2">
                                            <p className="text-[10.5px] font-semibold">Sesi Terhubung: Redesain Aplikasi v3.0</p>
                                            <span className="ml-auto rounded-full bg-[#e9e4fb] px-2 py-0.5 text-[9px] font-medium text-[#5b3fc9]">4 berkas ditautkan</span>
                                        </div>

                                        <div className="mt-3 flex items-start gap-2">
                                            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#14141a] text-[9px] font-semibold text-white">U</span>
                                            <p className="rounded-[10px] rounded-tl-sm bg-white px-3 py-2 text-[10.5px] leading-5 text-[#3f3f49]">
                                                Gunakan tone formal untuk rilis pers produk baru besok pagi.
                                            </p>
                                        </div>

                                        <div className="mt-2 flex items-start gap-2">
                                            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#7c5cff] text-[9px] font-semibold text-white">L</span>
                                            <div className="rounded-[10px] rounded-tl-sm bg-white px-3 py-2">
                                                <p className="text-[10.5px] leading-5 text-[#3f3f49]">
                                                    Siap. Menggabungkan preferensi branding dari <span className="font-mono text-[10px] text-[#6b4ce6]">br-and-guideline-2026.pdf</span> dan
                                                    statistik dari <span className="font-mono text-[10px] text-[#6b4ce6]">laporan-q1.csv</span>.
                                                </p>
                                                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#e8f6ee] px-2 py-0.5 text-[9px] font-medium text-[#2f9e63]">
                                                    <ShieldCheck className="size-2.5" />
                                                    Referensi terverifikasi (2 kutipan)
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Image gen */}
                                <div className="flex flex-col rounded-[20px] border border-[#ececf1] bg-white p-8">
                                    <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Generate gambar dari teks</h3>
                                    <p className="mt-2 max-w-[420px] text-[13px] leading-6 text-[#6d6d78]">
                                        Sintesis visual ultra-tajam dengan kontrol pencahayaan, rasio aspek, dan gaya sinematik.
                                    </p>

                                    <div className="relative mt-6 flex-1 overflow-hidden rounded-[14px]">
                                        <img src="/images/landing-interior.jpg" alt="Render interior dari prompt teks" className="h-full min-h-[230px] w-full object-cover" />
                                        <div className="absolute inset-x-4 bottom-4 flex items-center gap-2">
                                            <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-medium text-[#3f3f49] shadow-sm">
                                                &quot;Modern architecture prism morning light 8k&quot;
                                            </span>
                                            <span className="ml-auto rounded-full bg-[#14141a]/85 px-2 py-0.5 text-[9px] font-semibold text-white">16:9</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Sketch */}
                                <div className="rounded-[20px] border border-[#ececf1] bg-white p-8">
                                    <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Sketsa jadi gambar</h3>
                                    <p className="mt-2 max-w-[420px] text-[13px] leading-6 text-[#6d6d78]">
                                        Gambar wireframe kasar langsung di kanvas dan saksikan Lumara menyulapnya jadi mockup fidelitas tinggi.
                                    </p>

                                    <div className="mt-6 grid grid-cols-2 gap-3">
                                        <div className="flex flex-col justify-between rounded-[12px] bg-[#f6f5f8] p-4">
                                            <div className="grid flex-1 place-items-center">
                                                <div className="w-[74px] rounded-[8px] border border-[#d8d6e2] p-2">
                                                    <div className="h-8 rounded-[4px] border border-[#d8d6e2] bg-white" />
                                                    <div className="mt-1.5 flex gap-1.5">
                                                        <div className="size-5 rounded-full border border-[#d8d6e2] bg-white" />
                                                        <div className="h-5 flex-1 rounded-[3px] border border-[#d8d6e2] bg-white" />
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="mt-3 text-[9.5px] text-[#8a8a95]">Sketsa tangan</p>
                                        </div>

                                        <div className="relative overflow-hidden rounded-[12px] bg-[#efeafd]">
                                            <div className="absolute inset-0 bg-[linear-gradient(135deg,#e6defb,#f4f0fd_55%,#e9e3fb)]" />
                                            <div className="relative m-3 rounded-[8px] bg-white/85 p-2 shadow-sm backdrop-blur">
                                                <p className="text-[7px] font-semibold uppercase tracking-[0.1em] text-[#8a8a95]">Lumara AI</p>
                                                <p className="mt-1 text-[8.5px] font-semibold leading-3 text-[#14141a]">Unlock Insights, Revolutionize Public Engagement.</p>
                                                <div className="mt-1.5 flex gap-1">
                                                    <span className="rounded-full bg-[#7c5cff] px-1.5 py-0.5 text-[5.5px] font-semibold text-white">Mulai</span>
                                                    <span className="rounded-full border border-[#ddd9ea] px-1.5 py-0.5 text-[5.5px] text-[#6d6d78]">Demo</span>
                                                </div>
                                                <div className="mt-1.5 grid grid-cols-3 gap-1">
                                                    <div className="h-5 rounded bg-[#f2effb]" />
                                                    <div className="h-5 rounded bg-[#f7f5fd]" />
                                                    <div className="h-5 rounded bg-[#efeafd]" />
                                                </div>
                                            </div>
                                            <span className="absolute bottom-2 left-2 rounded-full bg-[#14141a] px-2 py-0.5 text-[8px] font-semibold text-white">
                                                Hasil AI 4K
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Action cards */}
                                <div className="flex flex-col rounded-[20px] border border-[#ececf1] bg-white p-8">
                                    <div className="flex items-start justify-between gap-3">
                                        <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Kartu Saran Aksi Cerdas</h3>
                                        <span className="rounded-full bg-[#e3f4ea] px-3 py-1 text-[10px] font-medium text-[#2f9e63]">Proaktif</span>
                                    </div>
                                    <p className="mt-2 max-w-[470px] text-[13px] leading-6 text-[#6d6d78]">
                                        Rekomendasi tindakan otomatis dari Lumara berbasis analisis alur kerja tim Anda secara berkala.
                                    </p>

                                    <div className="mt-auto space-y-3 pt-7">
                                        <SuggestionRow
                                            icon={Monitor}
                                            tint="bg-[#ece7fb]"
                                            color="text-[#6b4ce6]"
                                            title="Optimalkan skrip SQL untuk beban 10k QPS"
                                            body="Deteksi index missing pada tabel pesanan utama"
                                            action="Jalankan Optimasi"
                                            dark
                                        />
                                        <SuggestionRow
                                            icon={FileText}
                                            tint="bg-[#f2f0f7]"
                                            color="text-[#6d6d78]"
                                            title="Buat ringkasan eksekutif draf Q2 2026"
                                            body="Sintesis dari 14 notula rapat dan 3 metrik dashboard"
                                            action="Buat Draf"
                                        />
                                    </div>
                                </div>

                                {/* Chart */}
                                <div className="rounded-[20px] border border-[#ececf1] bg-white p-8">
                                    <div className="flex items-start justify-between gap-3">
                                        <h3 className="text-[19px] font-semibold tracking-[-0.02em]">Grafik Penggunaan &amp; Latensi</h3>
                                        <span className="text-[11.5px] font-medium text-[#6b4ce6]">Real-time</span>
                                    </div>
                                    <p className="mt-2 max-w-[420px] text-[13px] leading-6 text-[#6d6d78]">
                                        Pemantauan performa inferensi langsung dari klaster server lokal.
                                    </p>

                                    <div className="mt-6 overflow-hidden rounded-[12px] bg-[#f7f5fd]">
                                        <div className="flex items-center justify-between px-4 pt-3 text-[10px]">
                                            <span className="text-[#6d6d78]">Rata-rata: 18ms</span>
                                            <span className="font-medium text-[#2f9e63]">99.9% Uptime</span>
                                        </div>
                                        <svg viewBox="0 0 420 110" className="mt-1 w-full" preserveAspectRatio="none">
                                            <defs>
                                                <linearGradient id="latencyFill" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.22" />
                                                    <stop offset="100%" stopColor="#7c5cff" stopOpacity="0" />
                                                </linearGradient>
                                            </defs>
                                            <path
                                                d="M0 62 C40 40 70 82 110 74 C150 66 175 34 215 40 C255 46 285 96 330 76 C365 60 395 44 420 38 L420 110 L0 110 Z"
                                                fill="url(#latencyFill)"
                                            />
                                            <path
                                                d="M0 62 C40 40 70 82 110 74 C150 66 175 34 215 40 C255 46 285 96 330 76 C365 60 395 44 420 38"
                                                stroke="#7c5cff"
                                                strokeWidth="1.8"
                                                fill="none"
                                            />
                                            <circle cx="220" cy="40" r="3.5" fill="#7c5cff" stroke="white" strokeWidth="1.5" />
                                        </svg>
                                        <div className="flex items-center justify-between bg-[#efedf6] px-4 py-2.5 text-[10.5px]">
                                            <span className="text-[#6d6d78]">14 Jan 2026</span>
                                            <span className="font-medium text-[#14141a]">48.210 req</span>
                                            <span className="font-medium text-[#6b4ce6]">18ms</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Always on */}
                                <div className="flex flex-col items-start gap-5 rounded-[20px] bg-[#14141a] p-8 text-white sm:flex-row sm:items-center">
                                    <span className="relative grid size-14 shrink-0 place-items-center rounded-[16px] bg-[#7c5cff]">
                                        <Play className="size-5 fill-white text-white" />
                                        <span className="absolute -bottom-1 -right-1 size-3.5 rounded-full border-2 border-[#14141a] bg-[#4cc38a]" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[19px] font-semibold tracking-[-0.02em]">Asisten AI Selalu Siap</p>
                                        <p className="mt-1 text-[13px] leading-6 text-white/60">
                                            Aktif di sudut workspace Anda dengan latensi instan 18ms.
                                        </p>
                                    </div>
                                    <Link href="/register" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[12.5px] font-medium text-[#14141a]">
                                        Buka Playground
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Steps */}
                    <section id="cara-kerja" className="bg-[#f1eff3] px-10 py-16">
                        <div className="mx-auto max-w-[1200px] rounded-[20px] bg-white px-10 py-14">
                            <div className="text-center">
                                <h2 className="text-[32px] font-semibold tracking-[-0.03em]">Mulai dalam tiga langkah</h2>
                                <p className="mx-auto mt-3 max-w-[560px] text-[14px] leading-6 text-[#6d6d78]">
                                    Integrasi kecerdasan buatan ke rutinitas kerja harian Anda seketika.
                                </p>
                            </div>

                            <div className="mt-12 grid gap-8 md:grid-cols-3">
                                {steps.map((step, index) => (
                                    <div key={step.n} className="relative">
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={cn(
                                                    'grid size-12 shrink-0 place-items-center rounded-full text-[15px] font-semibold',
                                                    index === 0 ? 'bg-[#14141a] text-white' : 'border border-[#e6e4ea] bg-white text-[#14141a]',
                                                )}
                                            >
                                                {step.n}
                                            </span>
                                            {index < steps.length - 0 && <span className="hidden h-px flex-1 bg-[#e6e4ea] md:block" />}
                                        </div>
                                        <p className="mt-5 text-[18px] font-semibold tracking-[-0.02em]">{step.title}</p>
                                        <p className="mt-2 text-[13px] leading-6 text-[#6d6d78]">{step.body}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-12 flex justify-center">
                                <Link href="/register" className="rounded-full bg-[#14141a] px-7 py-3 text-[13.5px] font-medium text-white">
                                    Mulai gratis
                                </Link>
                            </div>
                        </div>
                    </section>

                    {/* Eksplorasi antarmuka */}
                    <section className="bg-[#fbf8f9] px-6 py-[86px]">
                        <div className="mx-auto max-w-[1136px]">
                            <div className="text-center">
                                <h2 className="text-[32px] font-semibold tracking-[-0.03em]">Eksplorasi antarmuka intuitif</h2>
                                <p className="mx-auto mt-3 max-w-[600px] text-[14px] leading-6 text-[#6d6d78]">
                                    Lihat bagaimana Lumara menyederhanakan alur kerja kompleks menjadi kanvas kolaborasi yang elegan.
                                </p>
                            </div>

                            <div className="mt-7 flex justify-center">
                                <div className="inline-flex items-center gap-1 rounded-full border border-[#ececf1] bg-white p-1.5">
                                    {previewTabs.map(({ label: item }) => (
                                        <button
                                            key={item}
                                            type="button"
                                            onClick={() => setTab(item)}
                                            className={cn(
                                                'rounded-full px-4 py-1.5 text-[12px] transition',
                                                tab === item ? 'bg-[#f6f4f9] font-semibold text-[#14141a]' : 'text-[#7a7a85] hover:text-[#14141a]',
                                            )}
                                        >
                                            {item}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-8 grid gap-8 rounded-[20px] border border-[#f0eef2] bg-white p-8 lg:grid-cols-[1.55fr_1fr]">
                                <div className="rounded-[14px] bg-[#f6f5f8] p-4">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="size-1.5 rounded-full bg-[#7c5cff]" />
                                        <p className="text-[10.5px] font-medium">{activeTab.file}</p>
                                        <span className="rounded-md bg-[#eae8ef] px-2 py-0.5 text-[9px] text-[#6d6d78]">{activeTab.badge}</span>
                                        <span className="ml-auto flex items-center gap-1 text-[9px] font-medium text-[#2f9e63]">
                                            <CheckCircle2 className="size-2.5" />
                                            Tersimpan
                                        </span>
                                        <span className="rounded-md bg-[#e9e4fb] px-2 py-0.5 text-[9px] font-medium text-[#5b3fc9]">{activeTab.version}</span>
                                    </div>

                                    {activeTab.label === 'Menulis' && <WritingPreview />}
                                    {activeTab.label === 'Pemrograman' && <CodePreview />}
                                    {activeTab.label === 'Gambar' && <ImagePreview />}
                                    {activeTab.label === 'Proyek' && <ProjectPreview />}
                                </div>

                                <div className="space-y-6 lg:pl-2">
                                    {activeTab.bullets.map((bullet) => (
                                        <FeatureBullet key={bullet.title} {...bullet} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Pricing */}
                    <section id="harga" className="bg-[#f5f3f7] px-6 py-[86px]">
                        <div className="mx-auto max-w-[1136px]">
                            <div className="text-center">
                                <h2 className="text-[32px] font-semibold tracking-[-0.03em]">Investasi transparan untuk produktivitas tim</h2>
                                <p className="mx-auto mt-3 max-w-[620px] text-[14px] leading-6 text-[#6d6d78]">
                                    Pilih paket yang selaras dengan skala bisnis Anda. Tingkatkan atau batalkan kapan saja dengan fleksibel.
                                </p>
                            </div>

                            <div className="mt-7 flex justify-center">
                                <div className="inline-flex items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_10px_30px_-26px_rgba(20,20,40,0.5)]">
                                    <button
                                        type="button"
                                        onClick={() => setBilling('monthly')}
                                        className={cn('rounded-full px-5 py-2 text-[12.5px] transition', billing === 'monthly' ? 'bg-[#f6f4f9] font-semibold' : 'text-[#7a7a85]')}
                                    >
                                        Bulanan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setBilling('yearly')}
                                        className={cn('flex items-center gap-2 rounded-full px-5 py-2 text-[12.5px] transition', billing === 'yearly' ? 'bg-white font-semibold shadow-sm' : 'text-[#7a7a85]')}
                                    >
                                        Tahunan
                                        <span className="rounded-full bg-[#efe9fd] px-2 py-0.5 text-[9.5px] font-medium text-[#6b4ce6]">hemat 20%</span>
                                    </button>
                                </div>
                            </div>

                            <div className="mt-10 grid items-start gap-6 lg:grid-cols-3">
                                {plans.map((plan) => (
                                    <div
                                        key={plan.name}
                                        className={cn(
                                            'relative flex h-full flex-col rounded-[18px] bg-white p-8',
                                            plan.tone === 'popular' ? 'border-2 border-[#7c5cff]' : 'border border-[#ececf1]',
                                        )}
                                    >
                                        {plan.tone === 'popular' && (
                                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#7c5cff] px-3 py-1 text-[10px] font-semibold text-white">
                                                Paling populer
                                            </span>
                                        )}
                                        <p className={cn('text-[12px] font-semibold uppercase tracking-[0.1em]', plan.tone === 'popular' ? 'text-[#6b4ce6]' : 'text-[#8a8a95]')}>
                                            {plan.label}
                                        </p>
                                        <div className="mt-3 flex flex-wrap items-end gap-1.5">
                                            <span className="text-[38px] font-semibold tracking-[-0.03em]">
                                                {billing === 'yearly' ? plan.priceYearly : plan.price}
                                            </span>
                                            <span className="pb-1 text-[12px] text-[#7a7a85]">{plan.period}</span>
                                        </div>
                                        <p className="mt-1 text-[10.5px] leading-5 text-[#8a8a95]">
                                            {plan.name === 'Gratis'
                                                ? plan.billedYearly
                                                : billing === 'yearly'
                                                  ? `Ditagih ${plan.billedYearly} · hemat 20%`
                                                  : 'Ditagih bulanan, batalkan kapan saja'}
                                        </p>
                                        <p className="mt-2 text-[12.5px] leading-6 text-[#6d6d78]">{plan.body}</p>

                                        <ul className="mt-5 space-y-3">
                                            {plan.features.map((feature) => (
                                                <li key={feature} className="flex items-start gap-2 text-[12.5px] leading-5">
                                                    <CheckCircle2
                                                        className={cn(
                                                            'mt-0.5 size-3.5 shrink-0',
                                                            plan.tone === 'popular' ? 'text-[#7c5cff]' : 'text-[#4cb47e]',
                                                        )}
                                                    />
                                                    {feature}
                                                </li>
                                            ))}
                                        </ul>

                                        <Link
                                            href="/register"
                                            className={cn(
                                                'mt-8 inline-flex items-center justify-center rounded-full py-3 text-[13px] font-medium transition',
                                                plan.tone === 'plain' && 'border border-[#e6e4ea] bg-white text-[#14141a] hover:bg-[#faf9fb]',
                                                plan.tone === 'popular' && 'bg-[#14141a] text-white hover:bg-[#14141a]/90',
                                                plan.tone === 'team' && 'bg-[#f5b13d] text-[#3a2a08] hover:bg-[#efaa33]',
                                            )}
                                        >
                                            {plan.cta}
                                        </Link>
                                    </div>
                                ))}
                            </div>

                            <p className="mt-6 text-center text-[11px] text-[#8a8a95]">
                                *Harga belum termasuk PPN 11%. Pembayaran otomatis dapat dibatalkan sewaktu-waktu.
                            </p>

                            <div className="mt-10 overflow-hidden rounded-[18px] border border-[#ececf1] bg-white">
                                <div className="border-b border-[#f0eef2] px-8 py-6">
                                    <p className="text-[17px] font-semibold tracking-[-0.02em]">Tabel Perbandingan Fitur Inti</p>
                                </div>
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="bg-[#f7f6f9] text-[11px] text-[#6d6d78]">
                                            <th className="px-8 py-3.5 font-medium">Fitur &amp; Kemampuan</th>
                                            <th className="px-4 py-3.5 font-medium">Gratis</th>
                                            <th className="px-4 py-3.5 font-medium text-[#6b4ce6]">Pro</th>
                                            <th className="px-4 py-3.5 font-medium">Tim</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {comparison.map((row) => (
                                            <tr key={row.feature} className="border-t border-[#f2f0f4] text-[12px]">
                                                <td className="px-8 py-4 font-medium">{row.feature}</td>
                                                <td className="px-4 py-4 text-[#7a7a85]">{row.free}</td>
                                                <td className="px-4 py-4 font-medium text-[#6b4ce6]">{row.pro}</td>
                                                <td className="px-4 py-4 font-semibold">{row.team}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    {/* Testimonials */}
                    <section id="testimoni" className="bg-[#fbf7f7] px-6 py-[86px]">
                        <div className="mx-auto max-w-[1136px]">
                            <div className="text-center">
                                <span className="inline-flex rounded-full bg-[#ece7fb] px-3 py-1 text-[11px] font-medium text-[#6b4ce6]">Kemitraan Nyata</span>
                                <h2 className="mt-4 text-[32px] font-semibold tracking-[-0.03em]">Cerita sukses para kreator &amp; profesional</h2>
                                <p className="mx-auto mt-3 max-w-[560px] text-[14px] leading-6 text-[#6d6d78]">
                                    Bagaimana Lumara AI memberdayakan para pemikir masa depan menyelesaikan karya bernilai tinggi.
                                </p>
                            </div>

                            <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                                {testimonials.map((item) => (
                                    <figure key={item.name} className="flex flex-col rounded-[16px] border border-[#ececf1] bg-white p-6">
                                        <div className="flex gap-0.5">
                                            {Array.from({ length: 5 }).map((_, index) => (
                                                <span key={index} className="text-[13px] leading-none text-[#f2b33d]">★</span>
                                            ))}
                                        </div>
                                        <blockquote className="mt-4 text-[12.5px] leading-6 text-[#3f3f49]">{item.quote}</blockquote>
                                        <figcaption className="mt-auto flex items-center gap-3 border-t border-[#f2f0f4] pt-4">
                                            <span className={cn('grid size-9 place-items-center rounded-full text-[10.5px] font-semibold', item.tint)}>
                                                {item.initials}
                                            </span>
                                            <div className="leading-tight">
                                                <p className="text-[12px] font-semibold">{item.name}</p>
                                                <p className="text-[10.5px] text-[#8a8a95]">{item.role}</p>
                                            </div>
                                        </figcaption>
                                    </figure>
                                ))}

                                <div className="flex flex-col rounded-[16px] border border-[#d9cffb] bg-[#f4effd] p-6">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6b4ce6]">
                                        <span className="grid size-5 place-items-center rounded-md bg-[#e0d7fb]">
                                            <Sparkles className="size-2.5" />
                                        </span>
                                        Fundora Asisten Bubble
                                    </span>
                                    <div className="mt-4 rounded-[12px] rounded-tl-sm bg-white p-3.5 text-[12px] leading-6 text-[#3f3f49]">
                                        &quot;Halo! Butuh rekomendasi arsitektur atau draf cepat untuk presentasi hari ini? Saya bisa bantu siapkan draf
                                        dalam 10 detik.&quot;
                                    </div>
                                    <p className="mt-3 flex items-center gap-1.5 text-[10px] text-[#5c8a70]">
                                        <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                        Online &amp; siap berkolaborasi
                                    </p>
                                    <Link
                                        href="/register"
                                        className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#6b4ce6] py-2.5 text-[12px] font-medium text-white"
                                    >
                                        Coba Asisten Sekarang
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* FAQ */}
                    <section className="bg-[#f3f1f4] px-6 py-[86px]">
                        <div className="mx-auto max-w-[700px]">
                            <div className="text-center">
                                <span className="inline-flex rounded-full bg-[#e7e0fb] px-3 py-1 text-[11px] font-medium text-[#6b4ce6]">Informasi Lengkap</span>
                                <h2 className="mt-4 text-[31px] font-semibold tracking-[-0.03em]">Pertanyaan yang sering diajukan</h2>
                                <p className="mx-auto mt-3 max-w-[560px] text-[13.5px] leading-6 text-[#6d6d78]">
                                    Semua hal mendasar mengenai keamanan, lisensi, serta pemanfaatan platform Lumara AI.
                                </p>
                            </div>

                            <div className="mt-8 space-y-3">
                                {faqs.map((faq, index) => {
                                    const open = openFaq === index;

                                    return (
                                        <div
                                            key={faq.q}
                                            className={cn('overflow-hidden rounded-[14px] bg-white', open ? 'border border-[#d9cffb]' : 'border border-transparent')}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setOpenFaq(open ? -1 : index)}
                                                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                                            >
                                                <span className="text-[13.5px] font-semibold">{faq.q}</span>
                                                <ChevronDown className={cn('size-4 shrink-0 text-[#7c5cff] transition', open && 'rotate-180')} />
                                            </button>
                                            {open && <p className="px-6 pb-5 text-[12px] leading-6 text-[#6d6d78]">{faq.a}</p>}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* CTA */}
                    <section className="px-6 py-[60px]">
                        <div className="mx-auto max-w-[1032px]">
                            <div className="relative overflow-hidden rounded-[22px] bg-[radial-gradient(ellipse_60%_120%_at_20%_0%,#20304f_0%,#141a26_45%,#2b1e57_100%)] px-6 py-16 text-center text-white">
                                <div className="pointer-events-none absolute -left-16 top-0 size-64 rounded-full bg-[#3f6ed8]/25 blur-3xl" />
                                <div className="pointer-events-none absolute -right-10 bottom-0 size-64 rounded-full bg-[#7c5cff]/30 blur-3xl" />

                                <span className="relative inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium">
                                    <Zap className="size-3" />
                                    Akses Instan Tanpa Hambatan
                                </span>
                                <h2 className="relative mt-5 text-[38px] font-semibold tracking-[-0.03em]">Mulai hari ini, gratis</h2>
                                <p className="relative mx-auto mt-3 max-w-[520px] text-[13.5px] leading-6 text-white/65">
                                    Bergabung bersama ribuan profesional, pengembang, dan tim kreatif yang meningkatkan efisiensi kerja dengan Lumara AI.
                                </p>
                                <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
                                    <Link href="/register" className="rounded-full bg-white px-6 py-2.5 text-[13px] font-medium text-[#14141a]">
                                        Mulai gratis
                                    </Link>
                                    <a
                                        href="mailto:tim@lumara.ai"
                                        className="rounded-full border border-white/25 px-6 py-2.5 text-[13px] font-medium text-white/90"
                                    >
                                        Hubungi tim
                                    </a>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-[#f0eef2] bg-white px-6 pb-8 pt-14">
                    <div className="mx-auto max-w-[1136px]">
                        <div className="grid gap-10 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <span className="grid size-[30px] place-items-center rounded-[10px] bg-[#14141a] text-[15px] font-semibold text-white">L</span>
                                    <span className="text-[17px] font-semibold tracking-[-0.02em]">Lumara AI</span>
                                </div>
                                <p className="mt-4 max-w-[330px] text-[12.5px] leading-6 text-[#6d6d78]">
                                    Platform produktivitas kecerdasan buatan terpadu untuk tim modern. Menggabungkan draf teks, pembuatan kode otomatis,
                                    dan kreasi visual dalam satu ekosistem aman.
                                </p>
                                <p className="mt-5 flex items-center gap-2 text-[11px] text-[#5c8a70]">
                                    <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                    Semua sistem operasional (18ms)
                                </p>
                            </div>

                            {[
                                { title: 'Produk', links: ['Menulis & Redaksi', 'Pemrograman & Logika', 'Kreasi Gambar 4K', 'Manajemen Proyek AI', 'Pembaruan Versi 2.6'] },
                                { title: 'Solusi', links: ['Perusahaan Enterprise', 'Startup & Tim Rintisan', 'Institusi Pendidikan', 'Kreator Independen', 'Studi Kasus Klien'] },
                                { title: 'Sumber Daya', links: ['Dokumentasi API', 'Status Gateway Server', 'Jurnal Riset Model', 'Panduan Komunitas', 'Pusat Bantuan'] },
                            ].map((column) => (
                                <div key={column.title}>
                                    <p className="text-[13px] font-semibold">{column.title}</p>
                                    <ul className="mt-4 space-y-2.5 text-[12.5px] text-[#6d6d78]">
                                        {column.links.map((link) => (
                                            <li key={link}>
                                                <Link href="/register" className="transition hover:text-[#14141a]">
                                                    {link}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>

                        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0eef2] pt-6 text-[11.5px] text-[#8a8a95]">
                            <span>© 2026 Lumara AI Inc. Seluruh hak cipta dilindungi.</span>
                            <div className="flex flex-wrap items-center gap-6">
                                <a href="#fitur" className="hover:text-[#14141a]">Tentang Kami</a>
                                <a href="#fitur" className="hover:text-[#14141a]">Privasi</a>
                                <a href="#fitur" className="hover:text-[#14141a]">Ketentuan Layanan</a>
                                <a href="#fitur" className="hover:text-[#14141a]">Keamanan &amp; Kepatuhan</a>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}

function UserIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
            <circle cx="12" cy="8" r="3.5" />
            <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" strokeLinecap="round" />
            <circle cx="12" cy="12" r="9" />
        </svg>
    );
}

function WritingPreview() {
    return (
        <div className="mt-3 rounded-[12px] bg-white p-5">
            <p className="text-[15px] font-semibold tracking-[-0.02em]">1. Ringkasan Eksekutif &amp; Target Pertumbuhan</p>
            <p className="mt-2.5 text-[11px] leading-5 text-[#4b4b56]">
                Lumara AI menargetkan penetrasi 45% di segmen pasar korporat menengah pada kuartal ketiga. Melalui pipeline AI yang disesuaikan
                dengan regulasi data lokal Indonesia, model mengedepankan latensi rendah dan pemenuhan standar enkripsi end-to-end.
            </p>
            <p className="mt-2.5 border-l-2 border-[#7c5cff] bg-[#f7f5fd] px-3 py-2 text-[11px] leading-5 text-[#3f3f49]">
                <TrendingUp className="mr-1 inline size-3 text-[#6b4ce6]" />
                <span className="font-semibold">Saran Lumara Copilot:</span> Sertakan perbandingan rasio konversi organik versus kampanye
                multi-saluran untuk melengkapi matriks audiens eksekutif.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f0f6] px-2.5 py-1 text-[9px] text-[#5c5c69]">
                    <Check className="size-2.5 text-[#2f9e63]" />
                    1.420 kata
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2fb] px-2.5 py-1 text-[9px] text-[#3f6ed8]">
                    <BadgeCheck className="size-2.5" />
                    Skor Keterbacaan: 94/100
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f0fd] px-2.5 py-1 text-[9px] text-[#7a4fbf]">
                    <span className="text-[8px] font-semibold">A</span>
                    Tatas Bahasa Baku ID
                </span>
            </div>
        </div>
    );
}

function CodePreview() {
    return (
        <div className="mt-3 rounded-[12px] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
                <p className="text-[15px] font-semibold tracking-[-0.02em]">billing-gateway.ts</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f4ea] px-2.5 py-1 text-[9px] font-medium text-[#2f9e63]">
                    <Check className="size-2.5" />
                    24 uji lulus
                </span>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-[8px] bg-[#14141a] p-4 font-mono text-[10.5px] leading-5 text-[#e6e6ea]">{`export async function tagihInvoice(ref: string) {
  const faktur = await gateway.ambil(ref);

  if (faktur.status !== "lunas") {
    await gateway.kirimUlang(ref);
  }

  return faktur;
}`}</pre>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f0f6] px-2.5 py-1 text-[9px] text-[#5c5c69]">
                    <Check className="size-2.5 text-[#2f9e63]" />
                    Coverage 96%
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2fb] px-2.5 py-1 text-[9px] text-[#3f6ed8]">
                    <BadgeCheck className="size-2.5" />
                    Lint bersih
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f7f0fd] px-2.5 py-1 text-[9px] text-[#7a4fbf]">
                    <Code2 className="size-2.5" />
                    0 error tipe
                </span>
            </div>
            <p className="mt-3 border-l-2 border-[#7c5cff] bg-[#f7f5fd] px-3 py-2 text-[11px] leading-5 text-[#3f3f49]">
                <TrendingUp className="mr-1 inline size-3 text-[#6b4ce6]" />
                <span className="font-semibold">Saran Lumara Copilot:</span> Bungkus <span className="font-mono text-[10px]">kirimUlang</span> dengan retry
                berjenjang supaya kegagalan gateway tidak menggandakan tagihan.
            </p>
        </div>
    );
}

function ImagePreview() {
    return (
        <div className="mt-3 rounded-[12px] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
                <p className="text-[15px] font-semibold tracking-[-0.02em]">kanvas-kampanye-q3.png</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e9e4fb] px-2.5 py-1 text-[9px] font-medium text-[#5b3fc9]">
                    <Sparkles className="size-2.5" />
                    Render 4K
                </span>
            </div>

            <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-[10px] bg-[linear-gradient(135deg,#ece7fb,#f7e7f0_45%,#e3f4ea)]">
                <div className="absolute inset-0 grid place-items-center">
                    <span className="grid size-11 place-items-center rounded-full bg-white/70 text-[#6b4ce6]">
                        <Sparkles className="size-5" />
                    </span>
                </div>
                <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2 py-0.5 text-[9px] font-medium text-[#14141a]">Varian 3 dari 4</span>
                <span className="absolute bottom-3 left-3 rounded-full bg-[#14141a]/80 px-2 py-0.5 text-[9px] font-medium text-white">2048 × 1152 · PNG</span>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-full bg-[#f6f5f8] px-3.5 py-2">
                <Sparkles className="size-3.5 shrink-0 text-[#6b4ce6]" />
                <p className="min-w-0 flex-1 truncate text-[10.5px] text-[#4b4b56]">Kapal layar senja, cat air lembut, palet ungu–emas</p>
                <span className="shrink-0 rounded-full bg-[#14141a] px-3 py-1 text-[9px] font-medium text-white">Buat</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#f2f0f6] px-2.5 py-1 text-[9px] text-[#5c5c69]">4 varian</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f4ea] px-2.5 py-1 text-[9px] text-[#2f9e63]">
                    <Check className="size-2.5" />
                    Latar transparan
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2fb] px-2.5 py-1 text-[9px] text-[#3f6ed8]">
                    <LayersIcon className="size-2.5" />
                    Vektor siap unduh
                </span>
            </div>
        </div>
    );
}

const projectTasks = [
    {
        title: 'Ringkasan eksekutif Q3',
        meta: 'Menulis · 2 jam lalu',
        state: 'Selesai',
        tone: 'bg-[#e3f4ea] text-[#2f9e63]',
        done: true,
    },
    {
        title: 'Refactor gateway tagihan',
        meta: 'Pemrograman · 4 jam lalu',
        state: 'Ditinjau',
        tone: 'bg-[#e6eefd] text-[#3f6ed8]',
        done: false,
    },
    {
        title: 'Aset kampanye rasio 16:9',
        meta: 'Gambar · kemarin',
        state: 'Berjalan',
        tone: 'bg-[#fdf1e0] text-[#e0913a]',
        done: false,
    },
];

function ProjectPreview() {
    return (
        <div className="mt-3 rounded-[12px] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
                <p className="text-[15px] font-semibold tracking-[-0.02em]">Sprint 12 — Peluncuran Q3</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f0f6] px-2.5 py-1 text-[9px] font-medium text-[#5c5c69]">6 Anggota</span>
            </div>

            <div className="mt-3 space-y-2">
                {projectTasks.map((task) => (
                    <div key={task.title} className="flex items-center gap-2.5 rounded-[10px] border border-[#f0eef2] px-3 py-2.5">
                        <span
                            className={cn(
                                'grid size-5 shrink-0 place-items-center rounded-full',
                                task.done ? 'bg-[#2f9e63] text-white' : 'border border-[#dcdae4] text-transparent',
                            )}
                        >
                            <Check className="size-3" />
                        </span>
                        <div className="min-w-0 flex-1 leading-tight">
                            <p className={cn('truncate text-[11px] font-medium', task.done && 'text-[#8a8a95] line-through')}>{task.title}</p>
                            <p className="mt-0.5 text-[9px] text-[#8a8a95]">{task.meta}</p>
                        </div>
                        <span className={cn('shrink-0 rounded-full px-2 py-1 text-[9px] font-medium', task.tone)}>{task.state}</span>
                    </div>
                ))}
            </div>

            <div className="mt-3 rounded-[10px] bg-[#f6f5f8] px-3 py-2.5">
                <div className="flex items-center justify-between text-[9.5px] text-[#6d6d78]">
                    <span>Progres sprint</span>
                    <span className="font-medium text-[#14141a]">18 / 24 tugas</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e6e4ee]">
                    <div className="h-full w-3/4 rounded-full bg-[#7c5cff]" />
                </div>
            </div>
        </div>
    );
}

function LayersIcon({ className }: { className?: string }) {
    return <LayoutGrid className={className} />;
}

function FeatureBullet({
    icon: Icon,
    tint,
    color,
    title,
    body,
}: {
    icon: React.ComponentType<{ className?: string }>;
    tint: string;
    color: string;
    title: string;
    body: string;
}) {
    return (
        <div>
            <span className={cn('grid size-9 place-items-center rounded-[10px]', tint)}>
                <Icon className={cn('size-4', color)} />
            </span>
            <p className="mt-3 text-[15px] font-semibold tracking-[-0.02em]">{title}</p>
            <p className="mt-1.5 text-[12px] leading-6 text-[#6d6d78]">{body}</p>
        </div>
    );
}

function SuggestionRow({
    icon: Icon,
    tint,
    color,
    title,
    body,
    action,
    dark,
}: {
    icon: React.ComponentType<{ className?: string }>;
    tint: string;
    color: string;
    title: string;
    body: string;
    action: string;
    dark?: boolean;
}) {
    return (
        <div className="flex items-center gap-3 rounded-[10px] bg-[#f6f5f8] px-3.5 py-3">
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-[9px] bg-white', tint)}>
                <Icon className={cn('size-3.5', color)} />
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold">{title}</p>
                <p className="truncate text-[10px] text-[#8a8a95]">{body}</p>
            </div>
            <span
                className={cn(
                    'shrink-0 rounded-full px-3.5 py-1.5 text-[10px] font-medium',
                    dark ? 'bg-[#14141a] text-white' : 'bg-white text-[#14141a] shadow-sm',
                )}
            >
                {action}
            </span>
        </div>
    );
}
