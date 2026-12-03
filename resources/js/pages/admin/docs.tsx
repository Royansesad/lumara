import { Head } from '@inertiajs/react';
import { ArrowRight, ChevronRight, Copy, FileText, Info, Lightbulb, List, Search, Settings2, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { copyText } from '@/lib/clipboard';

export default function AdminDocs({ sections }: { sections: { title: string; body: string }[] }) {
    const topics = ['Memulai Cepat', 'Manajemen', 'Aturan & Pipi', 'Referensi AP'];
    const toc = ['Pengantar Gateway', 'Mendapatkan API Key', 'Struktur Header HTTP', 'Contoh Kode SDK', 'Penanganan Error & Rate Limit'];

    return (
        <>
            <Head title="Dokumentasi" />

            <div className="space-y-5">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                        placeholder="Cari panduan integrasi, referensi API, skema webhook, atau aturan otomasi..."
                        className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-28 text-[11px] outline-none"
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
                            {topics.map((topic, index) => (
                                <button
                                    key={topic}
                                    type="button"
                                    className={
                                        index === 0
                                            ? 'flex w-full items-center gap-2 rounded-lg bg-[#efe9fd] px-2.5 py-2 text-left text-[11px] font-medium text-[#5b3fc9]'
                                            : 'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] text-[#4b4b56] hover:bg-secondary/60'
                                    }
                                >
                                    {index === 0 ? <Sparkles className="size-3.5" /> : index === 1 ? <Settings2 className="size-3.5" /> : index === 2 ? <ShieldCheck className="size-3.5" /> : <Terminal className="size-3.5" />}
                                    <span className="min-w-0 flex-1 truncate">{topic}</span>
                                    {index === 0 && <ChevronRight className="size-3" />}
                                </button>
                            ))}
                        </nav>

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
                            <p className="mt-1.5 text-[8px] leading-4 text-muted-foreground">
                                Region SGP-01 latensi rata-rata 18ms. Semua endpoint beroperasi 100%.
                            </p>
                        </div>
                    </div>

                    <article className="min-w-0">
                        <p className="text-[9px] text-muted-foreground">Dokumentasi / Memulai Cepat / Autentikasi Gateway</p>
                        <h1 className="mt-2 max-w-[340px] text-[24px] font-semibold leading-tight tracking-[-0.03em]">Memulai Cepat dengan Lumara Gateway</h1>
                        <p className="mt-2 max-w-[420px] text-[11px] leading-6 text-[#4b4b56]">
                            Panduan langkah demi langkah untuk mengautentikasi dan mengirimkan permintaan inferensi pertama ke cluster Lumara.
                        </p>
                        <p className="mt-3 flex items-center gap-3 text-[8.5px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <span className="grid size-3.5 place-items-center rounded-full border border-border text-[7px]">4</span>4 menit baca
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="size-1.5 rounded-full bg-border" />
                                Diperbarui 3 hari lalu
                            </span>
                        </p>

                        <div className="mt-6 space-y-3.5 text-[10.5px] leading-[1.9] text-[#3f3f49]">
                            <p>
                                Lumara Gateway menggunakan otentikasi standar berbasis <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[9.5px]">Bearer token</code> yang
                                disematkan langsung pada header HTTP setiap permintaan inferensi. Arsitektur edge routing Lumara secara otomatis
                                mendistribusikan beban komputasi prompt ke titik simpul terdekat (node cluster SGP-01 untuk area Asia Tenggara),
                                memastikan latensi awal tetap berada di bawah ambang batas 25ms dengan enkripsi end-to-end TLS 1.3.
                            </p>
                            <p>
                                Selain itu, platform dilengkapi konfigurasi model fallback cerdas. Apabila kluster lokal mengalami lonjakan antrean atau
                                degradasi tak terduga, gateway akan merutekan ulang payload secara transparan ke kluster sekunder tanpa memerlukan
                                penyesuaian kode dari sisi klien Anda, menjaga ketersediaan layanan pada tingkat 99,99% SLA.
                            </p>
                            {sections.slice(0, 1).map((section) => (
                                <p key={section.title}>{section.body}</p>
                            ))}
                        </div>

                        <div className="mt-5 overflow-hidden rounded-[12px] bg-[#1a1a1f] p-4">
                            <div className="flex items-center gap-1.5">
                                <span className="size-1.5 rounded-full bg-[#4cc38a]" />
                                <span className="size-1.5 rounded-full bg-[#f5be4f]" />
                                <span className="size-1.5 rounded-full bg-[#f26a5c]" />
                                <span className="ml-2 text-[8.5px] text-white/45">JavaScript (Node.js SDK)</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        void copyText("import { LumaraClient } from '@lumara/sdk'").then((copied) => {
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
                            <pre className="mt-3 overflow-x-auto font-mono text-[9px] leading-5 text-white/75">
{`import { LumaraClient } from '@lumara/sdk';

const client = new LumaraClient({
  apiKey: process.env.LUMARA_API_KEY,
  cluster: 'sgp-01',
});

const response = await client.chat.create({
  model: 'assistant-v2.6',
  messages: [{ role: 'user', content: 'Halo' }],
});

console.log(response.choices[0].message);`}
                            </pre>
                        </div>

                        <div className="mt-4 flex gap-2.5 rounded-[10px] bg-[#f7f6f9] p-3">
                            <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-[#b07818]" />
                            <div>
                                <p className="text-[10px] font-semibold">Tips Praktis</p>
                                <p className="mt-0.5 text-[9.5px] leading-4 text-[#6d6d78]">
                                    Gunakan kunci staging (sk-lar-stag-) selama masa pengujian integrasi lokal untuk menghindari konsumsi pagu kuota enterprise
                                    produksi.
                                </p>
                            </div>
                        </div>
                    </article>

                    <div className="space-y-4">
                        <p className="flex items-center justify-between text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                            Di Halaman Ini
                            <List className="size-3" />
                        </p>
                        <div className="space-y-1">
                            {toc.map((item, index) => (
                                <p key={item} className={index === 0 ? 'rounded-md bg-[#efe9fd] px-2 py-1 text-[9.5px] font-medium text-[#5b3fc9]' : 'px-2 py-1 text-[9.5px] text-[#6d6d78]'}>
                                    {item}
                                </p>
                            ))}
                        </div>

                        <div className="rounded-[12px] bg-[#f7f6f9] p-3">
                            <p className="flex items-center gap-1 text-[9px] text-muted-foreground">
                                <Info className="size-3" />
                                Perlu panduan teknis khusus?
                            </p>
                            <button type="button" className="mt-2 flex w-full items-center justify-between rounded-full bg-white px-3 py-1.5 text-[9px] font-medium">
                                Buka tiket bantuan admin
                                <ArrowRight className="size-2.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
