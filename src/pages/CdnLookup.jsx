import React, { useState } from 'react';
import { Package, Search, Loader2, AlertCircle, Copy, Check, ExternalLink } from 'lucide-react';

export default function CdnLookup() {
    const [source, setSource] = useState('npm'); // 'npm' | 'cdnjs'
    const [query, setQuery] = useState('lodash');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [npmData, setNpmData] = useState(null);
    const [cdnjsResults, setCdnjsResults] = useState([]);
    const [copiedText, setCopiedText] = useState('');

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        const q = query.trim();
        if (!q) return;

        setLoading(true);
        setError('');
        setNpmData(null);
        setCdnjsResults([]);

        try {
            if (source === 'npm') {
                const res = await fetch(`https://data.jsdelivr.com/v1/packages/npm/${encodeURIComponent(q)}`);
                if (!res.ok) throw new Error(res.status === 404 ? `npm package "${q}" not found.` : `jsDelivr API error (${res.status})`);
                const data = await res.json();
                setNpmData({ name: q, tags: data.tags || {}, versions: (data.versions || []).slice(0, 15) });
            } else {
                const res = await fetch(`https://api.cdnjs.com/libraries?search=${encodeURIComponent(q)}&fields=version,description,homepage,latest&limit=15`);
                if (!res.ok) throw new Error(`cdnjs API error (${res.status})`);
                const data = await res.json();
                setCdnjsResults(data.results || []);
            }
        } catch (err) {
            setError(err?.message || 'Failed to query package registry.');
        } finally {
            setLoading(false);
        }
    };

    const copyUrl = (text) => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setCopiedText(text);
        setTimeout(() => setCopiedText(''), 1400);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Package size={22} />
                </div>
                <div className="min-w-0">
                    <h1>CDN &amp; Package Lookup</h1>
                    <p>Search npm packages via jsDelivr and cdnjs libraries to inspect versions and copy CDN links</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form onSubmit={handleSearch} className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                    <div className="flex bg-stone-100 p-1 rounded-xl shrink-0">
                        <button type="button" onClick={() => setSource('npm')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${source === 'npm' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>
                            jsDelivr (npm)
                        </button>
                        <button type="button" onClick={() => setSource('cdnjs')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${source === 'cdnjs' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>
                            cdnjs
                        </button>
                    </div>
                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={source === 'npm' ? 'Exact npm package name (e.g. react, axios, three)...' : 'Search cdnjs libraries (e.g. animejs, chart.js)...'}
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium focus:outline-none focus:border-sage-500"
                        />
                    </div>
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Lookup</span>
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {npmData && (
                    <div className="space-y-4">
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-lg font-bold text-stone-900 font-mono">{npmData.name}</h2>
                                {npmData.tags.latest && (
                                    <span className="px-3 py-1 bg-sage-50 border border-sage-200 text-sage-800 rounded-full text-xs font-bold">
                                        latest: {npmData.tags.latest}
                                    </span>
                                )}
                            </div>
                            {npmData.tags.latest && (
                                <div className="space-y-2">
                                    {[
                                        `https://cdn.jsdelivr.net/npm/${npmData.name}@${npmData.tags.latest}`,
                                        `https://esm.sh/${npmData.name}@${npmData.tags.latest}`
                                    ].map(cdnUrl => (
                                        <div key={cdnUrl} className="flex items-center justify-between gap-2 p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs">
                                            <code className="font-mono text-stone-700 truncate">{cdnUrl}</code>
                                            <button type="button" onClick={() => copyUrl(cdnUrl)} className="px-2.5 py-1 bg-white border border-stone-200 rounded-lg font-bold text-stone-700 hover:bg-stone-100 shrink-0 flex items-center gap-1">
                                                {copiedText === cdnUrl ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                                <span>{copiedText === cdnUrl ? 'Copied' : 'Copy'}</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white border border-stone-200 rounded-2xl p-4">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-3">Recent Versions</h3>
                            <div className="flex flex-wrap gap-2">
                                {npmData.versions.map(v => {
                                    const url = `https://cdn.jsdelivr.net/npm/${npmData.name}@${v}`;
                                    return (
                                        <button key={v} type="button" onClick={() => copyUrl(url)} className="px-2.5 py-1 bg-stone-50 hover:bg-sage-50 border border-stone-200 rounded-lg text-xs font-mono font-semibold text-stone-700" title={`Copy ${url}`}>
                                            {v}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {cdnjsResults.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {cdnjsResults.map(lib => (
                            <div key={lib.name} className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-sm text-stone-900">{lib.name} <span className="text-xs font-mono text-sage-700">v{lib.version}</span></span>
                                    {lib.homepage && (
                                        <a href={lib.homepage} target="_blank" rel="noreferrer" className="text-stone-400 hover:text-sage-700"><ExternalLink size={14} /></a>
                                    )}
                                </div>
                                <p className="text-xs text-stone-500 line-clamp-2">{lib.description}</p>
                                {lib.latest && (
                                    <div className="flex items-center justify-between gap-2 p-2 bg-stone-50 border border-stone-200 rounded-xl text-[11px]">
                                        <code className="truncate text-stone-600">{lib.latest}</code>
                                        <button type="button" onClick={() => copyUrl(lib.latest)} className="px-2 py-0.5 bg-white border border-stone-200 rounded font-bold shrink-0">
                                            {copiedText === lib.latest ? 'Copied' : 'Copy'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
