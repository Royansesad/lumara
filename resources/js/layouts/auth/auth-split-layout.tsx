import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, BadgeCheck, ChevronLeft, Lock, ShieldCheck, Star, Terminal } from 'lucide-react';
import type { AuthLayoutProps } from '@/types';
import { cn } from '@/lib/utils';

export default function AuthSplitLayout({ children, title, description }: AuthLayoutProps) {
    const { url } = usePage();
    const isRegister = url.startsWith('/register');

    return (
        <div className="flex min-h-dvh items-center justify-center bg-[radial-gradient(120%_80%_at_50%_0%,#f3f0fd_0%,#f7f5fc_45%,#fbfafd_100%)] p-5">
            <div className="mx-auto grid w-full max-w-[1248px] overflow-hidden rounded-[24px] bg-white shadow-[0_40px_120px_-80px_rgba(40,25,90,0.45)] lg:grid-cols-2">
                {/* Form column */}
                <div className="flex flex-col px-6 py-8 sm:px-10 lg:min-h-[776px] lg:px-[66px] lg:py-[44px]">
                    <div className="flex items-center justify-between gap-4">
                        <Link href="/" className="flex items-center gap-3">
                            <span className="grid size-10 place-items-center rounded-[13px] bg-[#14141a] text-[18px] font-semibold text-white">L</span>
                            <span className="text-[18px] font-semibold tracking-[-0.02em]">
                                Lumara <span className="text-[#7c5cff]">AI</span>
                            </span>
                        </Link>

                        {isRegister ? (
                            <p className="flex items-center gap-1.5 text-[11.5px] text-[#6d6d78]">
                                Sudah punya akun?
                                <Link href="/login" className="inline-flex items-center gap-1 font-medium text-[#6b4ce6] hover:underline">
                                    Masuk
                                    <span className="text-[13px] leading-none">→</span>
                                </Link>
                            </p>
                        ) : (
                            <Link href="/" className="inline-flex items-center gap-1 text-[11.5px] text-[#6d6d78] transition hover:text-[#14141a]">
                                Beranda
                                <ArrowUpRight className="size-3" />
                            </Link>
                        )}
                    </div>

                    <div className="mx-auto w-full max-w-[500px] flex-1 py-14">
                        <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em] text-[#14141a]">{title}</h1>
                        {description && <p className="mt-2.5 max-w-[420px] text-[12.5px] leading-6 text-[#6d6d78]">{description}</p>}

                        <div className="mt-7">{children}</div>
                    </div>

                    {isRegister ? (
                        <div className="flex items-center justify-between gap-3 text-[11px] text-[#8a8a95]">
                            <span className="inline-flex items-center gap-1.5">
                                <Lock className="size-3" />
                                Koneksi terenkripsi SSL 256-bit
                            </span>
                            <span>v2.6.4</span>
                        </div>
                    ) : (
                        <div className="h-[18px]" />
                    )}
                </div>

                {/* Showcase column */}
                <div className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
                    <div
                        className={cn(
                            'absolute inset-0',
                            isRegister
                                ? 'bg-[linear-gradient(160deg,#f3eefc_0%,#f5eef9_45%,#f3efe9_75%,#eef4ef_100%)]'
                                : 'bg-[radial-gradient(130%_100%_at_15%_0%,#efe9fd_0%,#ece7fb_50%,#e8f1ec_100%)]',
                        )}
                    />

                    <div className="relative flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-medium text-[#14141a] shadow-[0_10px_24px_-20px_rgba(30,20,70,0.5)]">
                            <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                            Sistem Operasional Optimal
                        </span>
                        {isRegister ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7c5cff] px-3.5 py-1.5 text-[11px] font-medium text-white">
                                <ShieldCheck className="size-3" />
                                Enterprise Ready
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#6b4ce6]">
                                <BadgeCheck className="size-3.5" />
                                Enterprise Ready
                            </span>
                        )}
                    </div>

                    <div className="relative my-auto py-10">
                        <div className="overflow-hidden rounded-[16px] bg-white shadow-[0_30px_70px_-50px_rgba(40,25,90,0.6)]">
                            {isRegister && <div className="h-1.5 w-full bg-[linear-gradient(90deg,#5b3fc9,#7c5cff_45%,#8fd0a8)]" />}

                            <div className="p-7">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eee9fd] px-3 py-1 text-[10.5px] font-medium text-[#6b4ce6]">
                                        {isRegister ? <span className="grid size-3.5 place-items-center rounded-full bg-[#7c5cff] text-[7px] text-white">L</span> : <ChevronLeft className="size-3" />}
                                        Lumara Workspace v2.6
                                    </span>
                                    <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-[#8a8a95]">Latency • {isRegister ? '0.2s' : '0.4s'}</span>
                                </div>

                                <p className="mt-5 text-[19px] font-semibold leading-[1.55] tracking-[-0.02em] text-[#14141a]">
                                    {isRegister ? (
                                        <>
                                            &ldquo;Tingkatkan kecepatan alur kreasi hingga <span className="text-[#6b4ce6]">4× lebih cepat</span> dengan asisten cerdas
                                            multimodal.&rdquo;
                                        </>
                                    ) : (
                                        <>
                                            &ldquo;Mempercepat alur kreasi konten hingga <span className="text-[#6b4ce6]">4× lebih efisien</span> dengan model multimodal
                                            cerdas.&rdquo;
                                        </>
                                    )}
                                </p>

                                <div className="mt-5 rounded-[10px] bg-[#f6f5f9] p-3.5">
                                    {isRegister ? (
                                        <>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded-md bg-[#7c5cff] px-2 py-0.5 text-[9px] font-semibold text-white">AKTIF</span>
                                                <span className="text-[11px] font-medium text-[#3f3f49]">Generasi Dokumen Teknis &amp; Arsitektur</span>
                                                <span className="ml-auto inline-flex items-center gap-1 text-[9.5px] font-medium text-[#2f9e63]">
                                                    <BadgeCheck className="size-3" />
                                                    98.4% Akurat
                                                </span>
                                            </div>
                                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e6e3ee]">
                                                <div className="h-full w-[86%] rounded-full bg-[#7c5cff]" />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[9.5px] text-[#8a8a95]">
                                                <span>1.240 tokens / detik</span>
                                                <span>Context: 128k</span>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="flex items-center gap-2">
                                                <Terminal className="size-3.5 shrink-0 text-[#7c5cff]" />
                                                <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#3f3f49]">
                                                    /generate visual kampanye multi-channel --format portn
                                                </span>
                                                <span className="rounded bg-[#dcf3e6] px-1.5 py-0.5 text-[9px] font-semibold text-[#2f9e63]">AKTIF</span>
                                            </div>
                                            <div className="mt-3 flex items-center justify-between text-[10.5px] text-[#4b4b56]">
                                                <span>Sintesis Output Multimodal</span>
                                                <span className="font-semibold text-[#14141a]">96.8%</span>
                                            </div>
                                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e6e3ee]">
                                                <div className="h-full w-[96%] rounded-full bg-[#7c5cff]" />
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="mt-5 flex items-center gap-3">
                                    <div className="flex -space-x-2">
                                        {[
                                            { tag: 'RA', tint: 'bg-[#e2d9fb] text-[#4b2fb5]' },
                                            { tag: 'NS', tint: 'bg-[#d6e8fb] text-[#2659a8]' },
                                            { tag: 'DK', tint: 'bg-[#fbe2cf] text-[#a2602a]' },
                                        ].map((avatar) => (
                                            <span
                                                key={avatar.tag}
                                                className={cn('grid size-7 place-items-center rounded-full border-2 border-white text-[8px] font-semibold', avatar.tint)}
                                            >
                                                {avatar.tag}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="leading-tight">
                                        <p className="flex items-center gap-1 text-[10.5px] font-semibold">
                                            <Star className="size-2.5 fill-[#f2b33d] text-[#f2b33d]" />
                                            4.9/5
                                        </p>
                                        <p className="text-[9.5px] text-[#8a8a95]">{isRegister ? '12.000+ kreator & pengembang aktif' : '12.000+ kreator aktif'}</p>
                                    </div>
                                    <span
                                        className={cn(
                                            'ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9.5px] font-medium',
                                            isRegister ? 'text-[#2f9e63]' : 'bg-white text-[#2f9e63] shadow-sm',
                                        )}
                                    >
                                        <BadgeCheck className="size-3" />
                                        Terverifikasi
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="relative flex items-center justify-between gap-3 text-[11px] text-[#7a7a85]">
                        <span className="inline-flex items-center gap-1.5">
                            <Lock className="size-3" />
                            Terenkripsi AES-256
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="size-3" />
                            {isRegister ? 'Kepatuhan ISO 27001 & SOC2 Type II' : 'Kepatuhan Regulasi ISO 27001'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
