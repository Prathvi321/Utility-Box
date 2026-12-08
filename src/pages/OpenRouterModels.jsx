import React, { useState, useEffect, useMemo } from 'react';
import {
    Cpu, Eye, EyeOff, Loader2, Search, X, AlertCircle, Copy, Check
} from 'lucide-react';

const STORAGE_KEY = 'utilitybox_api_model_explorer';

const PROVIDERS = [
    { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-v1-...', supportsPublic: true },
    { id: 'gemini', label: 'Google Gemini', placeholder: 'AIza...', supportsPublic: false },
    { id: 'groq', label: 'Groq', placeholder: 'gsk_...', supportsPublic: false },
    { id: 'huggingface', label: 'Hugging Face', placeholder: 'hf_...', supportsPublic: true },
    { id: 'openai', label: 'OpenAI', placeholder: 'sk-...', supportsPublic: false },
    { id: 'mistral', label: 'Mistral AI', placeholder: 'Mistral API key...', supportsPublic: false },
    { id: 'together', label: 'Together AI', placeholder: 'Together API key...', supportsPublic: false },
    { id: 'custom', label: 'Custom (OpenAI-Compatible)', placeholder: 'Bearer API key...', supportsPublic: false }
];

function detectProviderFromKey(key) {
    const k = key.trim();
    if (k.startsWith('sk-or-v1-') || k.startsWith('sk-or-')) return 'openrouter';
    if (k.startsWith('AIza')) return 'gemini';
    if (k.startsWith('gsk_')) return 'groq';
    if (k.startsWith('hf_')) return 'huggingface';
    if (k.startsWith('sk-proj-') || k.startsWith('sk-')) return 'openai';
    return null;
}

function isFreeOpenRouterModel(model) {
    if (!model) return false;
    if (typeof model.id === 'string' && model.id.endsWith(':free')) return true;
    const prompt = parseFloat(model?.pricing?.prompt);
    const completion = parseFloat(model?.pricing?.completion);
    return prompt === 0 && completion === 0;
}

function formatContextLength(tokens) {
    if (!tokens || Number.isNaN(Number(tokens))) return '—';
    const n = Number(tokens);
    if (n >= 1_000_000) {
        const m = n / 1_000_000;
        return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
    }
    if (n >= 1_000) {
        return `${Math.round(n / 1_000)}K`;
    }
    return String(n);
}

function normalizeModel(raw, providerId) {
    if (providerId === 'openrouter') {
        const id = raw.id || '';
        const owner = id.includes('/') ? id.split('/')[0] : 'openrouter';
        const arch = raw?.architecture || {};
        const inputs = Array.isArray(arch.input_modalities) ? arch.input_modalities.map(s => s.toLowerCase()) : [];
        const modStr = typeof arch.modality === 'string' ? arch.modality.toLowerCase() : '';
        const params = Array.isArray(raw?.supported_parameters) ? raw.supported_parameters : [];
        const caps = [];
        if (inputs.some(m => m.includes('image')) || modStr.includes('image')) caps.push('Vision');
        if (inputs.some(m => m.includes('audio')) || modStr.includes('audio')) caps.push('Audio');
        if (params.some(p => p.toLowerCase().includes('reasoning'))) caps.push('Reasoning');
        if (params.some(p => p.toLowerCase().includes('tool'))) caps.push('Tools');
        if (isFreeOpenRouterModel(raw)) caps.push('Free');

        return {
            id,
            name: raw.name || id,
            owner,
            description: raw.description || '',
            context_length: raw.context_length || null,
            max_completion_tokens: raw?.top_provider?.max_completion_tokens || null,
            modality: raw?.architecture?.modality || 'text->text',
            supported_parameters: params,
            capabilities: caps,
            created: raw.created || 0,
            isFree: isFreeOpenRouterModel(raw)
        };
    }

    if (providerId === 'gemini') {
        const id = (raw.name || '').replace(/^models\//, '');
        const methods = Array.isArray(raw.supportedGenerationMethods) ? raw.supportedGenerationMethods : [];
        const caps = [];
        if (methods.includes('generateContent')) caps.push('Chat / Generate');
        if (methods.includes('embedContent')) caps.push('Embeddings');
        if (methods.includes('bidiGenerateContent')) caps.push('Live / Streaming');
        return {
            id,
            name: raw.displayName || id,
            owner: 'google',
            description: raw.description || '',
            context_length: raw.inputTokenLimit || null,
            max_completion_tokens: raw.outputTokenLimit || null,
            modality: methods.includes('embedContent') ? 'text->embedding' : 'multimodal->text',
            supported_parameters: methods,
            capabilities: caps,
            created: 0,
            isFree: false
        };
    }

    if (providerId === 'huggingface') {
        const id = raw.id || raw.modelId || '';
        const owner = raw.owned_by || (id.includes('/') ? id.split('/')[0] : 'huggingface');
        const caps = [];
        if (raw.pipeline_tag) caps.push(raw.pipeline_tag);
        if (Array.isArray(raw.providers) && raw.providers.length > 0) caps.push(`${raw.providers.length} providers`);
        return {
            id,
            name: id,
            owner,
            description: raw.pipeline_tag ? `Pipeline: ${raw.pipeline_tag}` : '',
            context_length: raw.context_length || null,
            max_completion_tokens: null,
            modality: raw.pipeline_tag || 'text-generation',
            supported_parameters: [],
            capabilities: caps,
            created: raw.created || 0,
            isFree: false
        };
    }

    // Standard OpenAI-compatible (Groq, OpenAI, Mistral, Together, Custom)
    const id = raw.id || '';
    const owner = raw.owned_by || (id.includes('/') ? id.split('/')[0] : providerId);
    const caps = [];
    if (raw.active === true) caps.push('Active');
    if (raw.capabilities?.vision) caps.push('Vision');
    if (raw.capabilities?.function_calling) caps.push('Tools');
    return {
        id,
        name: raw.name || id,
        owner,
        description: raw.description || (raw.owned_by ? `Owned by ${raw.owned_by}` : ''),
        context_length: raw.context_window || raw.max_context_length || raw.context_length || null,
        max_completion_tokens: raw.max_completion_tokens || null,
        modality: 'text->text',
        supported_parameters: [],
        capabilities: caps,
        created: raw.created || 0,
        isFree: false
    };
}

export default function OpenRouterModels() {
    const [selectedProvider, setSelectedProvider] = useState('openrouter');
    const [customBaseUrl, setCustomBaseUrl] = useState('https://api.openai.com/v1');
    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [rememberKey, setRememberKey] = useState(false);
    const [keyStatus, setKeyStatus] = useState('');
    const [freeOnly, setFreeOnly] = useState(true);

    const [models, setModels] = useState([]);
    const [sourceLabel, setSourceLabel] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [ownerFilter, setOwnerFilter] = useState('all');
    const [sortBy, setSortBy] = useState('name_asc');

    const [copiedId, setCopiedId] = useState('');
    const [selectedModel, setSelectedModel] = useState(null);

    const activeProviderMeta = useMemo(
        () => PROVIDERS.find(p => p.id === selectedProvider) || PROVIDERS[0],
        [selectedProvider]
    );

    const handleKeyChange = (val) => {
        setApiKey(val);
        const detected = detectProviderFromKey(val);
        if (detected && detected !== selectedProvider && selectedProvider !== 'custom') {
            setSelectedProvider(detected);
        }
    };

    const fetchModels = async (mode, overrideProvider, overrideKey) => {
        setError(null);
        const prov = overrideProvider || selectedProvider;
        const keyToUse = (overrideKey !== undefined ? overrideKey : apiKey).trim();

        if (overrideKey === undefined) {
            try {
                if (rememberKey && keyToUse) {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify({ provider: prov, key: keyToUse, customBaseUrl }));
                } else if (!rememberKey) {
                    localStorage.removeItem(STORAGE_KEY);
                }
            } catch {
                // ignore
            }
        }

        if (mode === 'user' && !keyToUse) {
            setError({
                title: 'API key required',
                message: `Paste your ${PROVIDERS.find(p => p.id === prov)?.label || ''} API key above.`
            });
            return;
        }

        setIsLoading(true);
        setKeyStatus('');

        try {
            let list = [];
            let statusBadge = '';

            if (prov === 'openrouter') {
                const endpoint = mode === 'user'
                    ? 'https://openrouter.ai/api/v1/models/user'
                    : 'https://openrouter.ai/api/v1/models';
                const headers = mode === 'user' ? { Authorization: `Bearer ${keyToUse}` } : {};
                const [res, keyRes] = await Promise.all([
                    fetch(endpoint, { headers }),
                    mode === 'user'
                        ? fetch('https://openrouter.ai/api/v1/key', { headers }).catch(() => null)
                        : Promise.resolve(null)
                ]);
                if (!res.ok) throw new Error(await extractHttpError(res));
                const json = await res.json();
                list = (Array.isArray(json?.data) ? json.data : []).map(m => normalizeModel(m, 'openrouter'));
                if (keyRes && keyRes.ok) {
                    const kj = await keyRes.json();
                    statusBadge = kj?.data?.label ? `OpenRouter · ${kj.data.label}` : 'OpenRouter Key Active';
                }
                setSourceLabel(mode === 'user' ? 'OpenRouter (API Key)' : 'OpenRouter (Public)');
            } else if (prov === 'gemini') {
                const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(keyToUse)}&pageSize=100`);
                if (!res.ok) throw new Error(await extractHttpError(res));
                const json = await res.json();
                list = (Array.isArray(json?.models) ? json.models : []).map(m => normalizeModel(m, 'gemini'));
                statusBadge = 'Gemini Key Active';
                setSourceLabel('Google Gemini API');
            } else if (prov === 'groq') {
                const res = await fetch('https://api.groq.com/openai/v1/models', {
                    headers: { Authorization: `Bearer ${keyToUse}` }
                });
                if (!res.ok) throw new Error(await extractHttpError(res));
                const json = await res.json();
                list = (Array.isArray(json?.data) ? json.data : []).map(m => normalizeModel(m, 'groq'));
                statusBadge = 'Groq Key Active';
                setSourceLabel('Groq Cloud API');
            } else if (prov === 'huggingface') {
                if (mode === 'user') {
                    const [res, whoRes] = await Promise.all([
                        fetch('https://router.huggingface.co/v1/models', {
                            headers: { Authorization: `Bearer ${keyToUse}` }
                        }),
                        fetch('https://huggingface.co/api/whoami-v2', {
                            headers: { Authorization: `Bearer ${keyToUse}` }
                        }).catch(() => null)
                    ]);
                    if (!res.ok) throw new Error(await extractHttpError(res));
                    const json = await res.json();
                    list = (Array.isArray(json?.data) ? json.data : []).map(m => normalizeModel(m, 'huggingface'));
                    if (whoRes && whoRes.ok) {
                        const wj = await whoRes.json();
                        statusBadge = wj?.name ? `HF · ${wj.name}` : 'HF Token Active';
                    } else {
                        statusBadge = 'HF Token Active';
                    }
                    setSourceLabel('Hugging Face Router (API Key)');
                } else {
                    const res = await fetch('https://router.huggingface.co/v1/models');
                    if (!res.ok) throw new Error(await extractHttpError(res));
                    const json = await res.json();
                    list = (Array.isArray(json?.data) ? json.data : []).map(m => normalizeModel(m, 'huggingface'));
                    setSourceLabel('Hugging Face Router (Public)');
                }
            } else {
                const baseMap = {
                    openai: 'https://api.openai.com/v1',
                    mistral: 'https://api.mistral.ai/v1',
                    together: 'https://api.together.xyz/v1',
                    custom: customBaseUrl.replace(/\/+$/, '')
                };
                const baseUrl = baseMap[prov] || baseMap.openai;
                const res = await fetch(`${baseUrl}/models`, {
                    headers: { Authorization: `Bearer ${keyToUse}` }
                });
                if (!res.ok) throw new Error(await extractHttpError(res));
                const json = await res.json();
                const rawList = Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
                list = rawList.map(m => normalizeModel(m, prov));
                statusBadge = `${PROVIDERS.find(p => p.id === prov)?.label || prov} Key Active`;
                setSourceLabel(PROVIDERS.find(p => p.id === prov)?.label || prov);
            }

            setKeyStatus(statusBadge);
            setModels(list);
            setOwnerFilter('all');
            setIsLoading(false);
        } catch (err) {
            setIsLoading(false);
            setError({
                title: 'Failed to load models',
                message: err?.message || 'Unable to reach provider API. Check your key, CORS settings, or network.'
            });
        }
    };

    async function extractHttpError(res) {
        let msg = `HTTP ${res.status}`;
        try {
            const j = await res.json();
            if (j?.error?.message) msg = j.error.message;
            else if (typeof j?.error === 'string') msg = j.error;
            else if (j?.message) msg = j.message;
        } catch {
            // ignore
        }
        return msg;
    }

    useEffect(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed?.key) {
                    setSelectedProvider(parsed.provider || 'openrouter');
                    if (parsed.customBaseUrl) setCustomBaseUrl(parsed.customBaseUrl);
                    setApiKey(parsed.key);
                    setRememberKey(true);
                    fetchModels('user', parsed.provider || 'openrouter', parsed.key);
                }
            }
        } catch {
            // ignore
        }
    }, []);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && selectedModel) {
                setSelectedModel(null);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [selectedModel]);

    const owners = useMemo(() => {
        return Array.from(new Set(models.map(m => m.owner).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    }, [models]);

    const filteredModels = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        const list = models.filter(model => {
            if (selectedProvider === 'openrouter' && freeOnly && !model.isFree) {
                return false;
            }
            if (q) {
                const hay = `${model.name} ${model.id} ${model.description}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (ownerFilter !== 'all' && model.owner !== ownerFilter) {
                return false;
            }
            return true;
        });

        return [...list].sort((a, b) => {
            if (sortBy === 'context_desc') {
                return (Number(b.context_length) || 0) - (Number(a.context_length) || 0);
            }
            if (sortBy === 'newest') {
                return (Number(b.created) || 0) - (Number(a.created) || 0);
            }
            return (a.name || a.id).localeCompare(b.name || b.id);
        });
    }, [models, selectedProvider, freeOnly, searchQuery, ownerFilter, sortBy]);

    const copyToClipboard = (text, e) => {
        if (e) e.stopPropagation();
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(() => {});
        } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
        setCopiedId(text);
        setTimeout(() => setCopiedId(prev => (prev === text ? '' : prev)), 1400);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            {/* Compact Header */}
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <Cpu size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>AI Model Explorer</h1>
                        <p>Inspect models available on any API key — OpenRouter, Gemini, Groq, Hugging Face, OpenAI, Mistral &amp; more</p>
                    </div>
                </div>

                {keyStatus && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{keyStatus}</span>
                    </div>
                )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                {/* Provider & API Key Bar */}
                <section className="bg-white/80 border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            fetchModels('user');
                        }}
                        className="space-y-3"
                    >
                        <div className="flex flex-col md:flex-row gap-2.5">
                            <select
                                value={selectedProvider}
                                onChange={(e) => setSelectedProvider(e.target.value)}
                                aria-label="Select AI provider"
                                className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm font-bold text-stone-800 focus:outline-none focus:border-sage-500 md:w-52 shrink-0"
                            >
                                {PROVIDERS.map(p => (
                                    <option key={p.id} value={p.id}>{p.label}</option>
                                ))}
                            </select>

                            <div className="relative flex-1">
                                <input
                                    type={showKey ? 'text' : 'password'}
                                    value={apiKey}
                                    onChange={(e) => handleKeyChange(e.target.value)}
                                    autoComplete="off"
                                    spellCheck={false}
                                    placeholder={activeProviderMeta.placeholder}
                                    aria-label="API Key"
                                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder-stone-400 font-mono focus:outline-none focus:ring-2 focus:ring-sage-500/20 focus:border-sage-500 transition"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowKey(s => !s)}
                                    aria-label="Toggle API key visibility"
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-800 transition"
                                >
                                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="px-5 py-2.5 rounded-xl bg-sage-900 hover:bg-sage-800 text-white text-sm font-bold transition flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                            >
                                {isLoading && <Loader2 size={15} className="animate-spin" />}
                                <span>{isLoading ? 'Loading...' : 'Load My Models'}</span>
                            </button>
                        </div>

                        {selectedProvider === 'custom' && (
                            <div>
                                <input
                                    type="url"
                                    value={customBaseUrl}
                                    onChange={(e) => setCustomBaseUrl(e.target.value)}
                                    placeholder="https://api.example.com/v1"
                                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-mono text-stone-800 focus:outline-none focus:border-sage-500"
                                />
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                                <label className="inline-flex items-center gap-2 text-stone-600 hover:text-stone-900 cursor-pointer select-none font-medium">
                                    <input
                                        type="checkbox"
                                        checked={rememberKey}
                                        onChange={(e) => setRememberKey(e.target.checked)}
                                        className="rounded border-stone-300 text-sage-700 focus:ring-sage-500"
                                    />
                                    <span>Remember locally</span>
                                </label>

                                {selectedProvider === 'openrouter' && (
                                    <label className="inline-flex items-center gap-2 text-stone-600 hover:text-stone-900 cursor-pointer select-none font-medium">
                                        <input
                                            type="checkbox"
                                            checked={freeOnly}
                                            onChange={(e) => setFreeOnly(e.target.checked)}
                                            className="rounded border-stone-300 text-sage-700 focus:ring-sage-500"
                                        />
                                        <span>Free models only</span>
                                    </label>
                                )}

                                {activeProviderMeta.supportsPublic && (
                                    <>
                                        <span className="text-stone-300 hidden sm:inline">•</span>
                                        <button
                                            type="button"
                                            disabled={isLoading}
                                            onClick={() => fetchModels('public')}
                                            className="text-sage-700 hover:text-sage-900 underline underline-offset-4 font-semibold transition text-left disabled:opacity-50"
                                        >
                                            Or view public {activeProviderMeta.label} catalog
                                        </button>
                                    </>
                                )}
                            </div>
                            <p className="text-stone-400">
                                Keys are sent directly from your browser to the provider—never to our servers.
                            </p>
                        </div>
                    </form>
                </section>

                {/* Error Banner */}
                {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-red-800">
                        <div className="flex items-start gap-2.5">
                            <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                            <div>
                                <span className="font-bold">{error.title}</span>
                                <span className="mx-1 text-red-300">—</span>
                                <span>{error.message}</span>
                            </div>
                        </div>
                        <button type="button" onClick={() => setError(null)} className="text-red-400 hover:text-red-600 p-0.5">
                            <X size={16} />
                        </button>
                    </div>
                )}

                {/* Controls Bar */}
                {models.length > 0 && (
                    <section className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <div className="relative flex-1">
                                <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search models..."
                                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-sage-500/20 focus:border-sage-500 transition"
                                />
                            </div>

                            <select
                                value={ownerFilter}
                                onChange={(e) => setOwnerFilter(e.target.value)}
                                aria-label="Filter by provider"
                                className="px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-800 focus:outline-none focus:border-sage-500"
                            >
                                <option value="all">All Owners / Families</option>
                                {owners.map(o => (
                                    <option key={o} value={o}>{o}</option>
                                ))}
                            </select>

                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                aria-label="Sort models"
                                className="px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-stone-800 focus:outline-none focus:border-sage-500"
                            >
                                <option value="name_asc">Name (A–Z)</option>
                                <option value="context_desc">Largest Context</option>
                                <option value="newest">Newest</option>
                            </select>
                        </div>

                        <div className="flex items-center justify-between text-xs text-stone-500 px-0.5 font-medium">
                            <span>
                                Showing {filteredModels.length} of {models.length} {models.length === 1 ? 'model' : 'models'}
                            </span>
                            <span className="text-stone-400">{sourceLabel}</span>
                        </div>
                    </section>
                )}

                {/* Loading Skeleton */}
                {isLoading && (
                    <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {[1, 2, 3].map(n => (
                            <div key={n} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3 animate-pulse">
                                <div className="h-3 w-20 bg-stone-100 rounded" />
                                <div className="h-5 w-3/4 bg-stone-100 rounded" />
                                <div className="h-4 w-full bg-stone-100 rounded" />
                                <div className="pt-2 flex gap-2">
                                    <div className="h-5 w-16 bg-stone-100 rounded-md" />
                                    <div className="h-5 w-14 bg-stone-100 rounded-md" />
                                </div>
                            </div>
                        ))}
                    </section>
                )}

                {/* Empty State */}
                {!isLoading && filteredModels.length === 0 && (
                    <section className="bg-white/80 border border-stone-200 rounded-2xl py-14 px-6 text-center">
                        <p className="text-sm font-bold text-stone-800">
                            {models.length > 0 ? 'No matching models' : 'No models loaded yet'}
                        </p>
                        <p className="mt-1 text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
                            {models.length > 0
                                ? 'Try clearing the search term, owner filter, or "Free models only" checkbox.'
                                : 'Paste any API key (OpenRouter, Gemini, Groq, Hugging Face, OpenAI, Mistral, Together) above to inspect available models.'}
                        </p>
                    </section>
                )}

                {/* Model Cards Grid */}
                {!isLoading && filteredModels.length > 0 && (
                    <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pb-4">
                        {filteredModels.map(model => {
                            const ctx = formatContextLength(model.context_length);
                            const isCopied = copiedId === model.id;

                            return (
                                <article
                                    key={model.id}
                                    onClick={() => setSelectedModel(model)}
                                    className="group bg-white border border-stone-200 hover:border-sage-400 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all cursor-pointer hover:shadow-md"
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                                            <span className="font-semibold">{model.owner}</span>
                                            <span className="font-mono">{ctx} context</span>
                                        </div>

                                        <div>
                                            <h2 className="text-[15px] font-bold text-stone-900 leading-snug line-clamp-1 group-hover:text-sage-800">
                                                {model.name}
                                            </h2>
                                            <div className="mt-1.5 flex items-center gap-1.5">
                                                <code className="text-xs font-mono text-stone-500 truncate">{model.id}</code>
                                                <button
                                                    type="button"
                                                    onClick={(e) => copyToClipboard(model.id, e)}
                                                    className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-semibold transition flex items-center gap-1 ${
                                                        isCopied
                                                            ? 'text-emerald-700 border-emerald-200 bg-emerald-50'
                                                            : 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                                                    }`}
                                                    title="Copy Model ID"
                                                >
                                                    {isCopied ? <Check size={11} /> : <Copy size={11} />}
                                                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {model.capabilities.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            {model.capabilities.map(c => (
                                                <span key={c} className="px-2 py-0.5 rounded-md bg-sage-50 border border-sage-200/70 text-sage-800 text-[11px] font-semibold">
                                                    {c}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </section>
                )}
            </div>

            {/* Detail Modal */}
            {selectedModel && (
                <div
                    onClick={() => setSelectedModel(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden"
                    >
                        <div className="p-5 sm:p-6 pb-4 border-b border-stone-200 flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                                    {selectedModel.owner}
                                </span>
                                <h2 className="mt-0.5 text-lg font-bold text-stone-900 leading-snug">
                                    {selectedModel.name}
                                </h2>
                                <div className="mt-2 flex items-center gap-2">
                                    <code className="text-xs font-mono text-stone-600 bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-lg truncate">
                                        {selectedModel.id}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(selectedModel.id)}
                                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition shrink-0 ${
                                            copiedId === selectedModel.id
                                                ? 'text-emerald-700 border-emerald-200 bg-emerald-50'
                                                : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-800'
                                        }`}
                                    >
                                        {copiedId === selectedModel.id ? 'Copied' : 'Copy'}
                                    </button>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedModel(null)}
                                aria-label="Close modal"
                                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm">
                            <div>
                                <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-1.5">Description</h3>
                                <p className="text-stone-700 leading-relaxed whitespace-pre-line">
                                    {selectedModel.description || 'No description provided.'}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                                    <span className="text-xs text-stone-500 block">Context Length</span>
                                    <span className="mt-0.5 block font-mono text-sm font-bold text-stone-900">
                                        {selectedModel.context_length ? Number(selectedModel.context_length).toLocaleString() : '—'}
                                    </span>
                                </div>
                                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                                    <span className="text-xs text-stone-500 block">Max Completion</span>
                                    <span className="mt-0.5 block font-mono text-sm font-bold text-stone-900">
                                        {selectedModel.max_completion_tokens
                                            ? Number(selectedModel.max_completion_tokens).toLocaleString()
                                            : '—'}
                                    </span>
                                </div>
                                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 col-span-2 sm:col-span-1">
                                    <span className="text-xs text-stone-500 block">Modality</span>
                                    <span className="mt-0.5 block text-sm font-bold text-stone-900 truncate">
                                        {selectedModel.modality}
                                    </span>
                                </div>
                            </div>

                            {Array.isArray(selectedModel.supported_parameters) && selectedModel.supported_parameters.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">Supported Parameters / Methods</h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        {selectedModel.supported_parameters.map(p => (
                                            <span key={p} className="px-2 py-0.5 rounded-md bg-stone-50 border border-stone-200 text-stone-700 font-mono text-xs">
                                                {p}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
