import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';
import 'highlight.js/styles/github-dark.css';
import { copyText } from '@/lib/clipboard';
import { cn } from '@/lib/utils';

export function Markdown({ content, className }: { content: string; className?: string }) {
    return (
        <div className={cn('lumara-markdown', className)}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                    pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
                    a: ({ children, href }) => (
                        <a href={href} target="_blank" rel="noreferrer" className="text-violet underline underline-offset-2">
                            {children}
                        </a>
                    ),
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}

function CodeBlock({ children }: { children: React.ReactNode }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        const text = extractText(children);
        const copied = await copyText(text);

        if (!copied) {
            toast.error('Gagal menyalin kode ke clipboard.');

            return;
        }

        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
    };

    return (
        <div className="relative">
            <button
                type="button"
                onClick={copy}
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10px] text-white/80 transition hover:bg-white/20"
            >
                {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                {copied ? 'Tersalin' : 'Salin'}
            </button>
            <pre>{children}</pre>
        </div>
    );
}

function extractText(node: React.ReactNode): string {
    if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
    }

    if (Array.isArray(node)) {
        return node.map(extractText).join('');
    }

    if (node && typeof node === 'object' && 'props' in node) {
        return extractText((node as { props: { children?: React.ReactNode } }).props.children);
    }

    return '';
}
