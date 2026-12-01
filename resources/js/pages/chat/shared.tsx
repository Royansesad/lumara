import { Head, Link } from '@inertiajs/react';
import { Sparkles } from 'lucide-react';
import { highlightCode, splitContent } from '@/lib/code-blocks';
import type { ChatMessage } from '@/types/lumara';

type Props = {
    conversation: {
        title: string;
        mode: string;
        model_slug: string | null;
        created_at: string | null;
        messages: ChatMessage[];
    };
};

export default function SharedChat({ conversation }: Props) {
    return (
        <>
            <Head title={`${conversation.title} · Dibagikan`} />

            <div className="min-h-screen bg-background">
                <header className="border-b border-border bg-card/80">
                    <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-5 py-3">
                        <Link href="/" className="inline-flex items-center gap-2 text-[12px] font-semibold">
                            <span className="grid size-7 place-items-center rounded-lg bg-violet-soft">
                                <Sparkles className="size-3.5 text-accent-foreground" />
                            </span>
                            Lumara AI
                        </Link>
                        <span className="rounded-full border border-border px-2.5 py-1 text-[9.5px] text-muted-foreground">Percakapan dibagikan · baca saja</span>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-3xl px-5 py-8">
                    <h1 className="text-[24px] font-semibold tracking-[-0.02em]">{conversation.title}</h1>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="pill bg-secondary px-2 py-0.5 text-[9.5px]">{conversation.mode}</span>
                        <span>{conversation.model_slug ?? 'model default'}</span>
                        {conversation.created_at && <span>· {new Date(conversation.created_at).toLocaleDateString('id-ID')}</span>}
                    </p>

                    <div className="mt-6 space-y-5">
                        {conversation.messages.map((message) => (
                            <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex gap-2.5'}>
                                {message.role !== 'user' && (
                                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-violet-soft">
                                        <Sparkles className="size-3.5 text-accent-foreground" />
                                    </span>
                                )}

                                <div className={message.role === 'user' ? 'max-w-[86%] rounded-[16px] border border-border bg-card px-4 py-3' : 'min-w-0 max-w-[92%]'}>
                                    {message.role !== 'user' && (
                                        <p className="text-[10.5px] text-muted-foreground">
                                            Lumara AI{message.model_slug ? ` · ${message.model_slug}` : ''}
                                        </p>
                                    )}
                                    <div className="mt-1 space-y-2.5">
                                        {splitContent(message.content).map((part, index) =>
                                            part.type === 'code' ? (
                                                <SharedCode key={index} language={part.language} code={part.content} />
                                            ) : (
                                                <p key={index} className="whitespace-pre-wrap text-[13.5px] leading-6 text-foreground/90">{part.content}</p>
                                            ),
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <footer className="mt-10 rounded-[16px] border border-border bg-card px-4 py-4 text-center text-[11px] text-muted-foreground">
                        Percakapan ini dibagikan sebagai tautan baca-saja.{' '}
                        <Link href="/" className="text-violet underline underline-offset-2">Coba Lumara AI</Link>
                    </footer>
                </main>
            </div>
        </>
    );
}

function SharedCode({ language, code }: { language: string; code: string }) {
    const highlighted = highlightCode(code, language);

    return (
        <div className="lumara-code overflow-hidden rounded-[14px] bg-[#111114] text-[#e8e8ee]">
            <div className="flex items-center gap-2 px-3 py-2">
                <span className="size-2 rounded-full bg-[#ff5f57]" />
                <span className="size-2 rounded-full bg-[#febc2e]" />
                <span className="size-2 rounded-full bg-[#28c840]" />
                <span className="ml-1 font-mono text-[10px] text-white/45">{language === 'kode' ? 'kode' : language}</span>
            </div>
            <pre className="lumara-scroll overflow-x-auto px-4 pb-4 pt-2 font-mono text-[11px] leading-[1.75] text-white/85">
                {highlighted === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: highlighted }} />}
            </pre>
        </div>
    );
}
