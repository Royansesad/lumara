import { Head } from '@inertiajs/react';
import { BookOpen, Check, CircleAlert, Lock, Mail, MoreVertical, Send, ShieldCheck, SquareArrowOutUpRight, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Role = { name: string; label: string; users: number; permissions: string[] };

const permissionMatrix = [
    { role: 'Pemilik (Owner)', badge: 'Bawaan', desc: 'Kontrol penuh seluruh ekosistem, penagihan, dan kuota', view: true, edit: true, remove: true, locked: true },
    { role: 'Admin', desc: 'Pengelolaan model, otomasi, dan konfigurasi API', view: true, edit: true, remove: true },
    { role: 'Moderator', desc: 'Pemeriksaan prompt, penegakan guardrail, dan log audit', view: true, edit: true, remove: false },
    { role: 'Finance', desc: 'Akses laporan finansial, faktur, dan manajemen paket', view: true, edit: false, remove: false },
];

const activity = [
    { time: '15 Jan 2026, 14:28', user: 'Rian Pratama', action: 'Mengubah izin peran Moderator', status: 'Sukses' },
    { time: '15 Jan 2026, 11:15', user: 'Sarah Salsabila', action: 'Login via 2FA Klaster SGP', status: 'Sukses' },
    { time: '14 Jan 2026, 19:40', user: 'Dimas Anggara', action: 'Membuat kunci API staging', status: 'Sukses' },
    { time: '14 Jan 2026, 09:12', user: 'Sistem Keamanan', action: 'Peringatan percobaan login dari IP baru', status: 'Tertunda' },
    { time: '13 Jan 2026, 16:05', user: 'Anisa Lestari', action: 'Ekspor log audit penagihan', status: 'Sukses' },
];

export default function AdminSettings({ roles, users }: { roles: Role[]; users: { id: number; name: string; email: string; role: string }[] }) {
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('Moderator');
    const [twoFactor, setTwoFactor] = useState(true);

    return (
        <>
            <Head title="Pengaturan & Peran" />

            <div className="space-y-5">
                <div className="flex justify-end">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#cfe8da] bg-[#f2fbf6] px-3 py-1.5 text-[9.5px] text-[#2f9e63]">
                        <Check className="size-3" />
                        Peran diperbarui
                        <span className="text-[#7fb99a]">×</span>
                    </span>
                </div>

                <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                        Pusat Kendali Sistem <span className="mx-1 text-[#7c5cff]">●</span> Workspace Production
                    </p>
                    <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Pengaturan &amp; Peran</h1>
                    <p className="mt-1 max-w-[520px] text-[12px] leading-6 text-muted-foreground">
                        Kelola identitas workspace, struktur hak akses anggota, dan protokol keamanan data.
                    </p>
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[228px_minmax(0,1fr)]">
                    <div>
                        <div className="grid aspect-square w-[180px] place-items-center rounded-[28px] bg-[#14141a] text-white">
                            <svg viewBox="0 0 48 48" className="size-16" fill="currentColor">
                                <path d="M24 8l3.6 9.4L37 21l-9.4 3.6L24 34l-3.6-9.4L11 21l9.4-3.6L24 8Z" />
                                <path d="M12 30l1.8 4.6L18 36l-4.2 1.4L12 42l-1.8-4.6L6 36l4.2-1.4L12 30Z" opacity="0.85" />
                            </svg>
                        </div>
                        <div className="mt-4">
                            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#5b3fc9]">
                                <BookOpen className="size-3.5" />
                                Dokumentasi Tata Kelola
                            </p>
                            <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
                                Pahami batasan granular setiap peran dalam matriks RBAC sebelum melakukan delegasi hak istimewa.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Matriks Peran &amp; Hak Akses</h2>
                                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">Struktur otorisasi berbasis peran (Role-Based Access Control) seluruh workspace.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => toast.info('Undangan anggota dikirim melalui email workspace.')}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11px] font-medium text-white dark:bg-white dark:text-ink"
                                >
                                    <UserPlus className="size-3.5" />
                                    Undang anggota
                                </button>
                            </div>

                            <table className="mt-4 w-full">
                                <thead>
                                    <tr className="bg-[#f4f2f6] text-left text-[8.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                                        <th className="px-4 py-2.5">Nama Peran &amp; Deskripsi</th>
                                        <th className="px-2 py-2.5">Akses Lihat</th>
                                        <th className="px-2 py-2.5">Akses Ubah</th>
                                        <th className="px-2 py-2.5">Akses Hapus</th>
                                        <th className="px-2 py-2.5">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {permissionMatrix.map((row) => (
                                        <tr key={row.role} className="border-b border-border/70">
                                            <td className="px-4 py-3.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <p className="text-[11.5px] font-medium">{row.role}</p>
                                                    {row.badge && (
                                                        <span className="rounded-full bg-[#efe7fd] px-1.5 py-0.5 text-[8px] font-medium text-[#5b3fc9]">{row.badge}</span>
                                                    )}
                                                </div>
                                                <p className="mt-0.5 max-w-[300px] text-[9.5px] leading-4 text-muted-foreground">{row.desc}</p>
                                            </td>
                                            {[row.view, row.edit, row.remove].map((value, index) => (
                                                <td key={index} className="px-2 py-3.5">
                                                    <span className={cn('grid size-4 place-items-center rounded-[3px] border', value ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink' : 'border-border')}>
                                                        {value && <Check className="size-2.5" />}
                                                    </span>
                                                </td>
                                            ))}
                                            <td className="px-2 py-3.5">
                                                {row.locked ? <Lock className="size-3.5 text-muted-foreground" /> : <MoreVertical className="size-3.5 text-muted-foreground" />}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-center gap-2">
                                <span className="grid size-8 place-items-center rounded-full bg-[#e6e1fb]">
                                    <Send className="size-3.5 text-[#5b3fc9]" />
                                </span>
                                <div>
                                    <h3 className="text-[14px] font-semibold tracking-[-0.02em]">Undang Anggota Baru</h3>
                                    <p className="text-[10px] text-muted-foreground">Kirimkan undangan resmi via email untuk bergabung ke kontrol workspace.</p>
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-end gap-3">
                                <div className="min-w-[220px] flex-1">
                                    <p className="text-[10px] font-medium">Alamat Email Korporat</p>
                                    <div className="relative mt-1">
                                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            value={email}
                                            onChange={(event) => setEmail(event.target.value)}
                                            placeholder="alexandra.siregar@gmail.com"
                                            className="h-10 w-full rounded-[8px] bg-[#f5f4f7] pl-10 pr-3 text-[11px] outline-none"
                                        />
                                    </div>
                                    <p className="mt-1 flex items-center gap-1 text-[9px] text-[#c2413a]">
                                        <CircleAlert className="size-2.5" />
                                        Format email harus menggunakan domain terdaftar workspace (@lumara.ai)
                                    </p>
                                </div>

                                <div className="min-w-[170px]">
                                    <p className="text-[10px] font-medium">Pilih Peran</p>
                                    <select
                                        value={role}
                                        onChange={(event) => setRole(event.target.value)}
                                        className="mt-1 h-10 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                    >
                                        {roles.map((item) => (
                                            <option key={item.name} value={item.label}>
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!email.includes('@')) {
                                            toast.error('Masukkan alamat email yang valid.');
                                            return;
                                        }
                                        toast.success(`Undangan terkirim ke ${email} sebagai ${role}.`);
                                        setEmail('');
                                    }}
                                    className="h-10 rounded-full bg-ink px-4 text-[10px] font-medium leading-tight text-white dark:bg-white dark:text-ink"
                                >
                                    Kirim
                                    <br />
                                    undangan
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-[16px] bg-[#f4f2f6] p-4">
                            <span className="grid size-9 place-items-center rounded-[6px] bg-white">
                                <ShieldCheck className="size-4 text-muted-foreground" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-semibold tracking-[-0.02em]">Autentikasi Dua Faktor (2FA)</p>
                                <p className="text-[10px] text-muted-foreground">Wajibkan seluruh anggota workspace menggunakan aplikasi autentikator (TOTP) saat login.</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={twoFactor}
                                onClick={() => setTwoFactor((value) => !value)}
                                className={cn('relative h-6 w-11 shrink-0 rounded-full transition', twoFactor ? 'bg-[#14141a] dark:bg-white' : 'bg-border')}
                            >
                                <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all dark:bg-[#14141a]', twoFactor ? 'left-[22px]' : 'left-0.5')} />
                            </button>
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <h3 className="text-[13px] font-semibold tracking-[-0.02em]">Log Aktivitas Keamanan</h3>
                                <span className="text-[9px] text-muted-foreground">5 peristiwa terbaru</span>
                            </div>
                            <table className="mt-2 w-full">
                                <thead>
                                    <tr className="bg-[#f4f2f6] text-left text-[8.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                                        <th className="px-3 py-2">Waktu &amp; Tanggal</th>
                                        <th className="px-3 py-2">Pengguna</th>
                                        <th className="px-3 py-2">Aktivitas</th>
                                        <th className="px-3 py-2 text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activity.map((item) => (
                                        <tr key={item.time} className="border-b border-border/70 text-[10px]">
                                            <td className="px-3 py-2.5 text-muted-foreground">{item.time}</td>
                                            <td className="px-3 py-2.5 font-medium">{item.user}</td>
                                            <td className="px-3 py-2.5 text-muted-foreground">{item.action}</td>
                                            <td className="px-3 py-2.5 text-right">
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8.5px] font-medium',
                                                        item.status === 'Sukses' ? 'bg-[#e3f4ea] text-[#2f9e63]' : 'bg-[#fdf3dd] text-[#b07818]',
                                                    )}
                                                >
                                                    <span className={cn('size-1 rounded-full', item.status === 'Sukses' ? 'bg-[#4cb47e]' : 'bg-[#f5b13d]')} />
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="rounded-[16px] bg-[#fdf1f0] p-5">
                            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#c2413a]">
                                <CircleAlert className="size-3.5" />
                                Zona Bahaya
                            </p>
                            <p className="mt-1.5 text-[10px] leading-5 text-[#8a5f5c]">
                                Tindakan di bawah bersifat permanen dan akan menghapus akses seluruh anggota serta kredensial API. Pastikan Anda telah
                                mengunduh cadangan data workspace.
                            </p>
                            <button
                                type="button"
                                onClick={() => toast.info('Pemindahan kepemilikan memerlukan konfirmasi pemilik.')}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e9bcb8] bg-white px-3.5 py-2 text-[10px] font-medium text-[#c2413a]"
                            >
                                <SquareArrowOutUpRight className="size-3" />
                                Alihkan kepemilikan workspace
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
