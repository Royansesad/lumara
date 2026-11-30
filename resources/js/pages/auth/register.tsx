import { Form, Head } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { store } from '@/routes/register';

const fieldClass =
    'h-11 w-full rounded-[10px] bg-[#f5f4f7] pl-10 pr-3 text-[12.5px] text-[#14141a] outline-none transition placeholder:text-[#a1a1ac] focus:bg-white focus:ring-2 focus:ring-[#7c5cff]/20';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [password, setPassword] = useState('');
    const strength = password.length === 0 ? 0 : password.length < 8 ? 1 : /[0-9]/.test(password) && /[a-zA-Z]/.test(password) ? 3 : 2;

    return (
        <>
            <Head title="Buat akun" />

            <button
                type="button"
                onClick={() => toast.info('Daftar dengan Google belum diaktifkan pada mode lokal.')}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] bg-[#f5f4f7] text-[12.5px] font-medium text-[#14141a] transition hover:bg-[#efedf3]"
            >
                <svg viewBox="0 0 24 24" className="size-[18px]">
                    <path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.4-.2-2H12v3.9h5.9c-.1 1-.8 2.5-2.3 3.5l3.6 2.8c2.1-1.9 3.3-4.8 3.3-8.2Z" />
                    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.2-2.6l-3.6-2.8c-1 .7-2.2 1.1-3.6 1.1-2.8 0-5.2-1.9-6-4.4l-3.7 2.8C4 20.4 7.7 23 12 23Z" />
                    <path fill="#FBBC05" d="M6 14.3a6.6 6.6 0 0 1 0-4.2L2.3 7.3a10.9 10.9 0 0 0 0 9.4L6 14.3Z" />
                    <path fill="#EA4335" d="M12 5.4c1.9 0 3.2.8 4 1.5l3.1-3C17.5 2.3 15 1 12 1 7.7 1 4 3.6 2.3 7.3L6 10.1c.8-2.5 3.2-4.7 6-4.7Z" />
                </svg>
                Daftar dengan Google
            </button>

            <div className="my-6 flex items-center gap-4">
                <span className="h-px flex-1 bg-[#eceaf1]" />
                <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#8a8a95]">atau daftar dengan email</span>
                <span className="h-px flex-1 bg-[#eceaf1]" />
            </div>

            <Form {...store.form()} resetOnSuccess={['password', 'password_confirmation']} disableWhileProcessing className="flex flex-col gap-3.5">
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-1.5">
                            <Label htmlFor="name" className="text-[11px] font-medium text-[#3f3f49]">
                                Nama lengkap
                            </Label>
                            <div className="relative">
                                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#a1a1ac]" />
                                <input id="name" type="text" required autoFocus tabIndex={1} autoComplete="name" name="name" placeholder="Contoh: Rian Pratama" className={fieldClass} />
                            </div>
                            <InputError message={errors.name} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="email" className="text-[11px] font-medium text-[#3f3f49]">
                                Email
                            </Label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#a1a1ac]" />
                                <input id="email" type="email" required tabIndex={2} autoComplete="email" name="email" placeholder="nama@perusahaan.com" className={fieldClass} />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="password" className="text-[11px] font-medium text-[#3f3f49]">
                                Kata sandi
                            </Label>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#a1a1ac]" />
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    tabIndex={3}
                                    autoComplete="new-password"
                                    name="password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    placeholder="Minimal 8 karakter"
                                    className={`${fieldClass} pr-11`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((value) => !value)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a1a1ac] transition hover:text-[#3f3f49]"
                                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                >
                                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                                <input type="hidden" name="password_confirmation" value={password} />
                            </div>
                            <InputError message={errors.password} />

                            <div className="mt-1 flex gap-1.5">
                                {[1, 2, 3].map((segment) => (
                                    <span
                                        key={segment}
                                        className={cn(
                                            'h-1 flex-1 rounded-full transition',
                                            strength >= segment ? 'bg-[#7c5cff]' : strength > 0 ? 'bg-[#d9d6e3]' : 'bg-[#e6e3ee]',
                                        )}
                                    />
                                ))}
                            </div>
                            <p className="text-[10px] text-[#8a8a95]">Gunakan minimal 8 karakter dengan huruf &amp; angka</p>
                        </div>

                        <div className="mt-1 flex items-start gap-2">
                            <Checkbox id="terms" tabIndex={4} className="mt-0.5 size-[15px] rounded-[4px]" />
                            <Label htmlFor="terms" className="text-[11px] leading-5 text-[#4b4b56]">
                                Saya menyetujui Ketentuan Layanan dan Kebijakan Privasi Lumara AI.
                            </Label>
                        </div>

                        <button
                            type="submit"
                            tabIndex={5}
                            disabled={processing}
                            data-test="register-button"
                            className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#14141a] text-[13px] font-medium text-white transition hover:bg-[#14141a]/90 disabled:opacity-60"
                        >
                            {processing ? <Loader2 className="size-4 animate-spin" /> : null}
                            Daftar Akun Gratis
                            <ArrowRight className="size-4" />
                        </button>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Buat akun Lumara AI',
    description: 'Mulai eksplorasi ide kreatif, penulisan cerdas, dan pemrograman dalam hitungan detik.',
};
