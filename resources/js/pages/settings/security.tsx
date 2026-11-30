import { Form, Head } from '@inertiajs/react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useRef } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/security';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';

// oxfmt-ignore
type Props = {
    passwordRules: string;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

const inputClass = 'mt-1 h-10 w-full rounded-lg border border-border bg-secondary/40 px-3 text-[12px] outline-none transition focus:border-violet/40 focus:bg-card';

export default function Security(props: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="Keamanan & Autentikasi" />

            <div>
                <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Keamanan & Autentikasi</h1>
                <p className="mt-1 text-[12px] text-muted-foreground">Kelola kata sandi, verifikasi dua langkah, dan passkey untuk akun ini.</p>
            </div>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-start gap-3 border-b border-border pb-3">
                    <span className="grid size-8 place-items-center rounded-xl bg-violet-soft"><Lock className="size-3.5 text-accent-foreground" /></span>
                    <div>
                        <p className="text-[13px] font-semibold">Kata Sandi</p>
                        <p className="text-[10.5px] text-muted-foreground">Gunakan kata sandi panjang dan acak agar akun tetap aman.</p>
                    </div>
                </div>

                <Form
                    {...SecurityController.update.form()}
                    options={{ preserveScroll: true }}
                    resetOnError={['password', 'password_confirmation', 'current_password']}
                    resetOnSuccess
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus();
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus();
                        }
                    }}
                    className="mt-3 space-y-3"
                >
                    {({ errors, processing, recentlySuccessful }) => (
                        <>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <Label htmlFor="current_password" className="text-[10.5px] font-medium text-muted-foreground">Kata sandi saat ini</Label>
                                    <PasswordInput id="current_password" ref={currentPasswordInput} name="current_password" className={inputClass} autoComplete="current-password" placeholder="••••••••" />
                                    <InputError message={errors.current_password} />
                                </div>
                                <div>
                                    <Label htmlFor="password" className="text-[10.5px] font-medium text-muted-foreground">Kata sandi baru</Label>
                                    <PasswordInput id="password" ref={passwordInput} name="password" className={inputClass} autoComplete="new-password" placeholder="Minimal 8 karakter" passwordrules={props.passwordRules} />
                                    <InputError message={errors.password} />
                                </div>
                                <div>
                                    <Label htmlFor="password_confirmation" className="text-[10.5px] font-medium text-muted-foreground">Konfirmasi</Label>
                                    <PasswordInput id="password_confirmation" name="password_confirmation" className={inputClass} autoComplete="new-password" placeholder="Ulangi kata sandi" passwordrules={props.passwordRules} />
                                    <InputError message={errors.password_confirmation} />
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-border pt-3">
                                <span className="text-[9.5px] text-muted-foreground">{recentlySuccessful ? 'Kata sandi diperbarui.' : 'Disarankan 12+ karakter dengan angka dan simbol.'}</span>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    data-test="update-password-button"
                                    className="rounded-full bg-ink px-3.5 py-2 text-[10.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                                >
                                    Perbarui Kata Sandi
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-start gap-3 border-b border-border pb-3">
                    <span className="grid size-8 place-items-center rounded-xl bg-mint"><ShieldCheck className="size-3.5 text-emerald-700" /></span>
                    <div>
                        <p className="text-[13px] font-semibold">Verifikasi Dua Langkah (2FA)</p>
                        <p className="text-[10.5px] text-muted-foreground">Lapisan keamanan tambahan saat masuk dari perangkat baru.</p>
                    </div>
                    <span className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-semibold ${props.twoFactorEnabled ? 'bg-mint text-emerald-700' : 'bg-secondary text-muted-foreground'}`}>
                        {props.twoFactorEnabled ? 'Aktif' : 'Nonaktif'}
                    </span>
                </div>
                <div className="mt-3">
                    <ManageTwoFactor canManageTwoFactor={props.canManageTwoFactor} requiresConfirmation={props.requiresConfirmation} twoFactorEnabled={props.twoFactorEnabled} />
                </div>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-start gap-3 border-b border-border pb-3">
                    <span className="grid size-8 place-items-center rounded-xl bg-sky"><KeyRound className="size-3.5 text-[#3b62c9]" /></span>
                    <div>
                        <p className="text-[13px] font-semibold">Passkey</p>
                        <p className="text-[10.5px] text-muted-foreground">Masuk tanpa kata sandi memakai biometrik perangkat.</p>
                    </div>
                    <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[9px] font-semibold text-muted-foreground">{props.passkeys?.length ?? 0} perangkat</span>
                </div>
                <div className="mt-3">
                    <ManagePasskeys canManagePasskeys={props.canManagePasskeys} passkeys={props.passkeys} />
                </div>
            </section>
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Keamanan & Autentikasi',
            href: edit(),
        },
    ],
};
