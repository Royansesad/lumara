// Credit: https://usehooks-ts.com/
import { useState } from 'react';
import { copyText } from '@/lib/clipboard';

export type CopiedValue = string | null;
export type CopyFn = (text: string) => Promise<boolean>;
export type UseClipboardReturn = [CopiedValue, CopyFn];

export function useClipboard(): UseClipboardReturn {
    const [copiedText, setCopiedText] = useState<CopiedValue>(null);

    const copy: CopyFn = async (text) => {
        const copied = await copyText(text);

        setCopiedText(copied ? text : null);

        return copied;
    };

    return [copiedText, copy];
}
