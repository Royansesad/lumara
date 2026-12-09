export type Plan = {
    id: number;
    slug: string;
    name: string;
    tagline: string | null;
    price_monthly: number;
    token_limit: number;
    features: string[] | null;
    is_popular: boolean;
};

export type WorkspaceSummary = {
    plan: { name: string; slug: string; price_monthly: number; renews_at: string | null };
    tokens_used: number;
    token_limit: number;
    percent: number;
    sessions: number;
    images: number;
    projects: number;
};

export type LumaraUser = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user';
    headline: string | null;
    last_seen_at: string | null;
    bio: string | null;
    avatar_url: string | null;
    initials: string;
};

export type ConversationSummary = {
    uuid: string;
    title: string;
    mode: string;
    status: string;
    is_favorite: boolean;
    tokens: number;
    updated_at: string | null;
};

export type ChatMessage = {
    id: number;
    role: 'user' | 'assistant' | 'system';
    content: string;
    tokens: number | null;
    latency_ms?: number | null;
    model_slug: string | null;
    created_at: string | null;
};

export type ConversationDetail = {
    uuid: string;
    title: string;
    mode: string;
    status: string;
    share_token: string | null;
    model_slug: string | null;
    tokens: number;
    is_favorite: boolean;
    messages: ChatMessage[];
};

export type ModelOption = {
    id: string;
    label: string;
    kind: string;
    pricing: number;
    context?: number | null;
    provider?: string;
    provider_id?: number | null;
};

export type ProviderRecord = {
    id: number;
    name: string;
    preset: string;
    base_url: string;
    masked_key: string;
    has_key: boolean;
    is_default: boolean;
    enabled: boolean;
    last_checked_at: string | null;
    last_error: string | null;
};

export type ProjectRecord = {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    status: string;
    color: string;
    is_favorite: boolean;
    conversations_count: number;
    generations_count: number;
    updated_at: string | null;
};

export type GenerationRecord = {
    uuid: string;
    prompt: string;
    status: string;
    aspect_ratio: string;
    style: string | null;
    model_slug?: string | null;
    latency_ms?: number | null;
    error: string | null;
    images: string[];
    created_at: string | null;
};
