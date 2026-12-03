import { Head } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronRight, ClipboardCopy, Clock, Mail, MessageSquare, Phone, Terminal, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { copyText } from '@/lib/clipboard';
import { cn } from '@/lib/utils';

const tickets = [
    { id: '#TCK-8821', category: 'Prioritas Tinggi', title: 'Kendala Latensi Spike pada Endpoint /v1/chat/completions', meta: 'Dibalas oleh Tim Gateway · 14 menit lalu', status: 'Diproses', tone: 'bg-[#efe9fd] text-[#5b3fc9]' },
    { id: '#TCK-8819', category: 'Infrastruktur', title: 'Permintaan Penambahan Kuota Rate Limit 5.000 RPM Kluster JKT', meta: 'Menunggu konfirmasi admin workspace · 1 jam lalu', status: 'Terbuka', tone: 'bg-[#fdf3dd] text-[#b07818]' },
    { id: '#TCK-8794', category: 'Finansial & Tagihan', title: 'Verifikasi Integrasi Webhook Tagihan Otomatis Enterprise', meta: 'Diselesaikan oleh Sarah K. · Kemarin, 16:30 WIB', status: 'Selesai', tone: 'bg-[#e3f4ea] text-[#2f9e63]' },
];

const faqs = [
    'Bagaimana cara menaikkan batas kuota token bulanan?',
    'Berapa lama batas waktu penyelesaian insiden kritis (P1)?',
    'Bagaimana cara menambahkan IP Whitelist untuk inferensi?',
    'Apakah data prompt kami digunakan untuk melatih model umum?',
];

export default function AdminHelp({ channels }: { channels: { title: string; description: string; action: string }[] }) {
    const [openFaq, setOpenFaq] = useState(0);
    const [banner, setBanner] = useState(true);

    return (
        <>
            <Head title="Bantuan Admin" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Lumara Control / Dukungan Enterprise</p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Bantuan Admin</h1>
                        <p className="mt-1 text-[12px] text-muted-foreground">Hubungi tim kami atau pantau tiket Anda</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9f7ef] px-3 py-1.5 text-[9.5px] text-[#2f9e63]">
                        <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                        Semua sistem berjalan normal · 2 mnt lalu
                    </span>
                </div>

                {banner && (
                    <div className="flex flex-wrap items-center gap-3 rounded-[10px] bg-[#f7f6f9] px-4 py-2.5 text-[10px] text-[#4b4b56]">
                        <Clock className="size-3.5 shrink-0" />
                        <span className="min-w-0 flex-1">Chat belum bisa dimulai. Coba lagi atau kirim email langsung untuk investigasi menyeluruh.</span>
                        <button type="button" onClick={() => toast.info('Menghubungkan ulang ke tim dukungan...')} className="font-medium">
                            Coba lagi
                        </button>
                        <button type="button" onClick={() => setBanner(false)} aria-label="Tutup">
                            <X className="size-3.5 text-muted-foreground" />
                        </button>
                    </div>
                )}

                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        { icon: MessageSquare, title: 'Chat Dukungan Langsung', body: 'Waktu respon rata-rata < 3 menit. Tersedia 24/7 untuk akun Enterprise.', action: 'Mulai chat', primary: true },
                        { icon: Mail, title: 'Tiket Email Resmi', body: 'Kirim lampiran log audit dan investigasi mendalam ke enterprise@lumara.ai.', action: 'Kirim email' },
                        { icon: Phone, title: 'Konsultasi Dedicated SLA', body: 'Jadwalkan panggilan teknis 1-on-1 dengan Solution Architect Lumara.', action: 'Pilih jadwal' },
                    ].map((channel) => (
                        <div key={channel.title}>
                            <span className="grid size-9 place-items-center rounded-full bg-[#14141a] text-white dark:bg-white dark:text-ink">
                                <channel.icon className="size-4" />
                            </span>
                            <p className="mt-3 text-[14px] font-semibold tracking-[-0.02em]">{channel.title}</p>
                            <p className="mt-1 text-[10.5px] leading-5 text-muted-foreground">{channel.body}</p>
                            <button
                                type="button"
                                onClick={() => toast.info(`${channel.action}: saluran dukungan belum aktif pada mode lokal.`)}
                                className={cn(
                                    'mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[10.5px] font-medium',
                                    channel.primary ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'border border-border bg-card',
                                )}
                            >
                                {channel.action}
                                {channel.primary ? <ArrowRight className="size-3" /> : <CalendarDays className="size-3" />}
                            </button>
                        </div>
                    ))}
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Tiket Aktif</h2>
                                <span className="rounded-full bg-secondary px-2 py-0.5 text-[8.5px] text-muted-foreground">{tickets.length} Berjalan</span>
                            </div>
                            <button type="button" className="inline-flex items-center gap-1 text-[9.5px] text-[#5b3fc9]">
                                Lihat semua riwayat
                                <ArrowRight className="size-3" />
                            </button>
                        </div>

                        <div className="mt-3 divide-y divide-border/70 rounded-[12px] border border-border">
                            {tickets.map((ticket) => (
                                <button key={ticket.id} type="button" className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-secondary/30">
                                    <div className="min-w-0 flex-1">
                                        <p className="flex flex-wrap items-center gap-2 text-[8.5px] text-muted-foreground">
                                            <span className="font-mono">{ticket.id}</span>
                                            <span>·</span>
                                            <span>{ticket.category}</span>
                                        </p>
                                        <p className="mt-1 text-[12px] font-medium leading-tight">{ticket.title}</p>
                                        <p className="mt-1 flex items-center gap-1 text-[8.5px] text-muted-foreground">
                                            <Clock className="size-2.5" />
                                            {ticket.meta}
                                        </p>
                                    </div>
                                    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-medium', ticket.tone)}>{ticket.status}</span>
                                    <ChevronRight className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                                </button>
                            ))}
                        </div>

                        <div className="mt-4 flex items-center gap-3 rounded-[12px] bg-[#f4f2f6] p-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#14141a] text-[9px] font-semibold text-white">SK</span>
                            <div className="min-w-0 flex-1 leading-tight">
                                <p className="text-[11px] font-medium">Sarah Kirana</p>
                                <p className="text-[9.5px] text-muted-foreground">Account Technical Partner · Lumara Jakarta</p>
                            </div>
                            <button type="button" onClick={() => toast.info('Menghubungi partner teknis...')} className="rounded-full bg-white px-3 py-1.5 text-[9.5px] font-medium">
                                Hubungi Personal
                            </button>
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between">
                            <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Pertanyaan Umum</h2>
                            <button type="button" className="text-[9.5px] text-[#5b3fc9]">Dokumentasi Lengkap</button>
                        </div>

                        <div className="mt-3 divide-y divide-border/70">
                            {faqs.map((faq, index) => (
                                <div key={faq} className="py-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                                        className="flex w-full items-start justify-between gap-2 text-left"
                                    >
                                        <span className="text-[10.5px] font-medium leading-4">{faq}</span>
                                        <ChevronDown className={cn('mt-0.5 size-3 shrink-0 text-muted-foreground transition', openFaq === index && 'rotate-180')} />
                                    </button>
                                    {openFaq === index && (
                                        <p className="mt-1.5 text-[9.5px] leading-4 text-muted-foreground">
                                            Anda dapat mengajukan permohonan penambahan pagu langsung melalui menu Penagihan atau menghubungi Account Manager untuk
                                            upgrade SLA dan penyesuaian limit tanpa jeda layanan.
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="mt-3 rounded-[12px] bg-[#f7f6f9] p-3.5">
                            <p className="flex items-center gap-1.5 text-[10px] font-semibold">
                                <Terminal className="size-3.5 text-[#5b3fc9]" />
                                CLI Diagnostic Tool
                            </p>
                            <p className="mt-1 text-[9px] leading-4 text-muted-foreground">Jalankan uji kontektivitas dan periksa latency langsung dari terminal Anda:</p>
                            <div className="mt-2 flex items-center gap-2 rounded-[8px] bg-[#14141a] px-3 py-2">
                                <code className="min-w-0 flex-1 truncate font-mono text-[9px] text-white/80">npx @lumara/doctor --check-cluster</code>
                                <button
                                    type="button"
                                    onClick={() => {
                                        void copyText('npx @lumara/doctor --check-cluster').then((copied) => {
                                            if (copied) {
                                                toast.success('Perintah disalin.');
                                            } else {
                                                toast.error('Gagal menyalin perintah.');
                                            }
                                        });
                                    }}
                                    aria-label="Salin perintah"
                                >
                                    <ClipboardCopy className="size-3 text-white/60" />
                                </button>
                            </div>
                        </div>

                        <button type="button" className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border py-2 text-[9.5px] font-medium">
                            Buka pusat status layanan
                            <ArrowUpRight className="size-3" />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
