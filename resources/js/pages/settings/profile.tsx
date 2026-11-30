import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Camera, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import type { LumaraUser } from '@/types/lumara';

type PageProps = {
    auth: { user: LumaraUser & { email_verified_at: string | null } };
};

export default function Profile({ mustVerifyEmail }: { mustVerifyEmail: boolean; status?: string }) {
    const { auth } = usePage<PageProps>().props;
    const [confirmText, setConfirmText] = useState('');
    const [password, setPassword] = useState('');
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const avatarInput = useRef<HTMLInputElement>(null);

    const form = useForm({
        name: auth.user.name,
        email: auth.user.email,
        headline: auth.user.headline ?? '',
        bio: auth.user.bio ?? '',
    });

    const destroy = useForm({ password });

    const submit = () => {
        form.patch('/settings/profile', {
            preserveScroll: true,
            onSuccess: () => toast.success('Profil diperbarui.'),
        });
    };

    const uploadAvatar = (file: File) => {
        setUploadingAvatar(true);

        router.post(
            '/settings/profile/avatar',
            { avatar: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => toast.success('Foto profil diperbarui.'),
                onError: (errors) => toast.error(errors.avatar ?? 'Gagal mengunggah foto profil.'),
                onFinish: () => {
                    setUploadingAvatar(false);

                    if (avatarInput.current) {
                        avatarInput.current.value = '';
                    }
                },
            },
        );
    };

    const removeAvatar = () => {
        if (!window.confirm('Hapus foto profil Anda?')) {
            return;
        }

        router.delete('/settings/profile/avatar', {
            preserveScroll: true,
            onSuccess: () => toast.success('Foto profil dihapus.'),
        });
    };

    return (
        <>
            <Head title="Profil" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Pengaturan Akun</h1>
                    <p className="mt-1 text-[12px] text-muted-foreground">Kelola identitas dan preferensi keamanan akun Lumara AI Anda.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => form.reset()} className="rounded-full border border-border bg-card px-3.5 py-2 text-[11px] font-medium">Batal</button>
                    <button type="button" onClick={submit} disabled={form.processing} className="rounded-full bg-ink px-3.5 py-2 text-[11px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink">
                        Simpan Perubahan
                    </button>
                </div>
            </div>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="rounded-[16px] border border-border bg-card p-5"
            >
                <div className="flex items-start gap-3 border-b border-border pb-4">
                    <span className="grid size-9 place-items-center rounded-xl bg-violet-soft text-[11px] font-semibold text-accent-foreground">{auth.user.initials}</span>
                    <div>
                        <p className="text-[13px] font-semibold">Profil Pengguna</p>
                        <p className="text-[10.5px] text-muted-foreground">Informasi ini tampil pada workspace dan aktivitas kolaborasi Anda.</p>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                    {auth.user.avatar_url ? (
                        <img src={auth.user.avatar_url} alt={auth.user.name} className="size-14 rounded-full object-cover" />
                    ) : (
                        <span className="grid size-14 place-items-center rounded-full bg-secondary text-[15px] font-semibold text-foreground/70">{auth.user.initials}</span>
                    )}
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                ref={avatarInput}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];

                                    if (file) {
                                        uploadAvatar(file);
                                    }
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => avatarInput.current?.click()}
                                disabled={uploadingAvatar}
                                className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-[10.5px] font-medium disabled:opacity-50"
                            >
                                <Camera className="size-3" />
                                {uploadingAvatar ? 'Mengunggah...' : 'Ubah Foto'}
                            </button>
                            {auth.user.avatar_url && (
                                <button type="button" onClick={removeAvatar} className="rounded-full border border-border px-2.5 py-1.5 text-[10.5px] font-medium text-destructive">
                                    Hapus Foto
                                </button>
                            )}
                            <span className="text-[9.5px] text-muted-foreground">JPG/PNG/WEBP, maks 2MB</span>
                        </div>
                    </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-[10.5px] text-muted-foreground">
                        Nama Lengkap
                        <input
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[12px] text-foreground outline-none focus:border-violet/40"
                        />
                        {form.errors.name && <span className="mt-1 block text-[10px] text-destructive">{form.errors.name}</span>}
                    </label>
                    <label className="text-[10.5px] text-muted-foreground">
                        Peran
                        <input
                            value={form.data.headline}
                            onChange={(event) => form.setData('headline', event.target.value)}
                            placeholder="Kreator Pro"
                            className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[12px] text-foreground outline-none focus:border-violet/40"
                        />
                    </label>
                </div>

                <div className="mt-3">
                    <p className="text-[10.5px] text-muted-foreground">Alamat Email</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <input
                            type="email"
                            value={form.data.email}
                            onChange={(event) => form.setData('email', event.target.value)}
                            className="h-9 min-w-[220px] flex-1 rounded-lg border border-border bg-background px-2.5 text-[12px] outline-none focus:border-violet/40"
                        />
                        <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-1 text-[9.5px] font-medium text-emerald-700">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            {mustVerifyEmail && !auth.user.email_verified_at ? 'Belum terverifikasi' : 'Terenkripsi & terverifikasi'}
                        </span>
                    </div>
                    {form.errors.email && <span className="mt-1 block text-[10px] text-destructive">{form.errors.email}</span>}
                </div>

                <label className="mt-3 block text-[10.5px] text-muted-foreground">
                    Bio / Catatan Singkat
                    <textarea
                        value={form.data.bio}
                        onChange={(event) => form.setData('bio', event.target.value.slice(0, 500))}
                        rows={3}
                        placeholder="Ceritakan fokus pekerjaan Anda agar Lumara menyesuaikan gaya jawaban."
                        className="mt-1 w-full resize-none rounded-lg border border-border bg-background px-2.5 py-2 text-[12px] leading-6 outline-none focus:border-violet/40"
                    />
                </label>
                <p className="mt-1 text-right text-[9px] text-muted-foreground">{form.data.bio.length} / 500 karakter</p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <span className="text-[9.5px] text-muted-foreground">{form.recentlySuccessful ? 'Perubahan tersimpan.' : 'Perubahan belum disimpan.'}</span>
                    <button type="submit" disabled={form.processing} className="rounded-full bg-ink px-3.5 py-2 text-[11px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink">
                        Simpan Perubahan
                    </button>
                </div>
            </form>

            <div className="rounded-[16px] border border-rose bg-card p-5">
                <div className="flex items-start gap-3">
                    <span className="grid size-8 place-items-center rounded-xl bg-rose"><Trash2 className="size-3.5 text-destructive" /></span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold">Hapus Akun Lumara AI</p>
                        <p className="mt-0.5 text-[10.5px] leading-5 text-muted-foreground">
                            Semua percakapan, proyek, dan aset visual akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
                        </p>

                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            <label className="text-[10px] text-muted-foreground">
                                Ketik DELETE untuk konfirmasi
                                <input value={confirmText} onChange={(event) => setConfirmText(event.target.value)} placeholder="DELETE" className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[11px] outline-none" />
                            </label>
                            <label className="text-[10px] text-muted-foreground">
                                Kata sandi konfirmasi
                                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[11px] outline-none" />
                            </label>
                        </div>

                        <button
                            type="button"
                            disabled={confirmText !== 'DELETE' || password === '' || destroy.processing}
                            onClick={() => {
                                destroy.transform(() => ({ password }));
                                destroy.delete('/settings/profile');
                            }}
                            className="mt-2.5 rounded-full bg-destructive px-3.5 py-2 text-[10.5px] font-semibold text-white disabled:opacity-40"
                        >
                            Hapus Akun Permanen
                        </button>
                        {destroy.errors.password && <p className="mt-1 text-[10px] text-destructive">{destroy.errors.password}</p>}
                    </div>
                </div>
            </div>
        </>
    );
}
