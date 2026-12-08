import React, { useState } from 'react';
import { Boxes, Search, Loader2, AlertCircle, ExternalLink } from 'lucide-react';

export default function PackageInspector() {
    const [registry, setRegistry] = useState('npm'); // 'npm' | 'pypi'
    const [pkgName, setPkgName] = useState('axios');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);

    const inspect = async (e) => {
        if (e) e.preventDefault();
        const q = pkgName.trim();
        if (!q) return;
        setLoading(true);
        setError('');
        setResult(null);

        try {
            if (registry === 'npm') {
                const res = await fetch(`https://api.npms.io/v2/package/${encodeURIComponent(q)}`);
                if (!res.ok) throw new Error(res.status === 404 ? `npm package "${q}" not found.` : `npms.io error (${res.status})`);
                const json = await res.json();
                const meta = json.collected?.metadata || {};
                setResult({
                    registry: 'npm',
                    name: meta.name || q,
                    version: meta.version,
                    description: meta.description,
                    license: meta.license,
                    homepage: meta.links?.homepage || meta.links?.npm,
                    dependencies: Object.entries(meta.dependencies || {}),
                    scores: json.score?.detail ? {
                        final: Math.round((json.score.final || 0) * 100),
                        quality: Math.round((json.score.detail.quality || 0) * 100),
                        popularity: Math.round((json.score.detail.popularity || 0) * 100),
                        maintenance: Math.round((json.score.detail.maintenance || 0) * 100)
                    } : null
                });
            } else {
                const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(q)}/json`);
                if (!res.ok) throw new Error(res.status === 404 ? `PyPI package "${q}" not found.` : `PyPI error (${res.status})`);
                const json = await res.json();
                const info = json.info || {};
                setResult({
                    registry: 'pypi',
                    name: info.name || q,
                    version: info.version,
                    description: info.summary,
                    license: info.license || '—',
                    homepage: info.project_url || info.home_page,
                    dependencies: (info.requires_dist || []).map(d => [d, '']),
                    scores: null,
                    releasesCount: Object.keys(json.releases || {}).length
                });
            }
        } catch (err) {
            setError(err?.message || 'Failed to inspect package.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Boxes size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Package Inspector (npm &amp; PyPI)</h1>
                    <p>Inspect package quality scores, dependencies, and release metadata via npms.io and PyPI JSON API</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form onSubmit={inspect} className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                    <div className="flex bg-stone-100 p-1 rounded-xl shrink-0">
                        <button type="button" onClick={() => setRegistry('npm')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${registry === 'npm' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>npm (npms.io)</button>
                        <button type="button" onClick={() => setRegistry('pypi')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${registry === 'pypi' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>PyPI</button>
                    </div>
                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input type="text" value={pkgName} onChange={(e) => setPkgName(e.target.value)} placeholder={registry === 'npm' ? 'e.g. axios, react, zod' : 'e.g. requests, fastapi, numpy'} className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-mono focus:outline-none focus:border-sage-500" />
                    </div>
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Inspect</span>
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {result && (
                    <div className="space-y-4">
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-xl font-bold text-stone-900 font-mono">{result.name}</h2>
                                    <span className="px-2.5 py-0.5 bg-sage-50 border border-sage-200 text-sage-800 rounded-full text-xs font-bold">v{result.version}</span>
                                </div>
                                <p className="text-sm text-stone-600 mt-1">{result.description || 'No description'}</p>
                                <div className="flex gap-3 text-xs text-stone-400 mt-2 font-semibold">
                                    <span>License: {result.license || '—'}</span>
                                    {result.releasesCount !== undefined && <span>Releases: {result.releasesCount}</span>}
                                </div>
                            </div>
                            {result.homepage && (
                                <a href={result.homepage} target="_blank" rel="noreferrer" className="px-3.5 py-2 bg-sage-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                                    Open <ExternalLink size={13} />
                                </a>
                            )}
                        </div>

                        {result.scores && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {[
                                    { label: 'Overall Score', val: result.scores.final },
                                    { label: 'Quality', val: result.scores.quality },
                                    { label: 'Popularity', val: result.scores.popularity },
                                    { label: 'Maintenance', val: result.scores.maintenance }
                                ].map(s => (
                                    <div key={s.label} className="bg-white border border-stone-200 rounded-2xl p-4">
                                        <div className="text-xs font-bold text-stone-400">{s.label}</div>
                                        <div className="text-2xl font-black font-mono text-sage-800 mt-1">{s.val}%</div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="bg-white border border-stone-200 rounded-2xl p-4">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-2.5">
                                Dependencies ({result.dependencies.length})
                            </h3>
                            {result.dependencies.length === 0 ? (
                                <p className="text-xs text-stone-400">No runtime dependencies listed.</p>
                            ) : (
                                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto services-scrollbar">
                                    {result.dependencies.map(([dep, ver], i) => (
                                        <span key={`${dep}-${i}`} className="px-2.5 py-1 bg-stone-50 border border-stone-200 rounded-lg text-xs font-mono text-stone-700">
                                            {dep}{ver ? `@${ver}` : ''}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
