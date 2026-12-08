import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, Loader2, AlertCircle, CloudSun, Copy, Check, Code2 } from 'lucide-react';

export default function PincodeLookup() {
    const [query, setQuery] = useState('110001');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null); // { message, postOffices, raw }
    const [showRaw, setShowRaw] = useState(false);
    const [copied, setCopied] = useState(false);

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        const q = query.trim();
        if (!q) return;

        setLoading(true);
        setError('');
        setResult(null);

        try {
            const isPin = /^\d{6}$/.test(q);
            const endpoint = isPin
                ? `https://api.postalpincode.in/pincode/${encodeURIComponent(q)}`
                : `https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`;

            const res = await fetch(endpoint);
            if (!res.ok) throw new Error(`Postal PIN Code API error (HTTP ${res.status})`);
            const json = await res.json();
            const entry = Array.isArray(json) ? json[0] : json;

            if (!entry || entry.Status !== 'Success' || !Array.isArray(entry.PostOffice) || entry.PostOffice.length === 0) {
                throw new Error(entry?.Message || 'No post office records found for this query.');
            }

            setResult({
                message: entry.Message,
                postOffices: entry.PostOffice,
                raw: json
            });
        } catch (err) {
            setError(err?.message || 'Failed to fetch PIN code details.');
        } finally {
            setLoading(false);
        }
    };

    const copyJson = () => {
        if (!result?.raw) return;
        navigator.clipboard?.writeText(JSON.stringify(result.raw, null, 2)).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    const primaryOffice = result?.postOffices?.[0];

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <MapPin size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Postal PIN Code Lookup</h1>
                    <p>Search Indian PIN codes or Post Office branch names via api.postalpincode.in — no API key required</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form onSubmit={handleSearch} className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Enter 6-digit PIN code (e.g. 110001) or Branch Name (e.g. Connaught Place)..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium focus:outline-none focus:border-sage-500"
                        />
                    </div>
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Search</span>
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {result && primaryOffice && (
                    <div className="space-y-4">
                        {/* Summary Header */}
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className="text-xs font-bold text-sage-700 uppercase tracking-wider">{result.message}</div>
                                <h2 className="text-xl font-bold text-stone-900 mt-0.5">
                                    {primaryOffice.District}, {primaryOffice.State} ({primaryOffice.Pincode})
                                </h2>
                                <p className="text-xs text-stone-500 mt-0.5">
                                    Region: {primaryOffice.Region} • Division: {primaryOffice.Division} • Circle: {primaryOffice.Circle}
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Link
                                    to={`/weather-forecast?city=${encodeURIComponent(primaryOffice.Pincode)}`}
                                    className="px-3.5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                                >
                                    <CloudSun size={14} /> Check Weather
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setShowRaw(s => !s)}
                                    className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Code2 size={14} /> {showRaw ? 'Hide JSON' : 'Raw JSON'}
                                </button>
                            </div>
                        </div>

                        {showRaw && (
                            <div className="bg-stone-900 rounded-2xl p-4 space-y-2">
                                <div className="flex justify-between items-center text-xs text-stone-400">
                                    <span className="font-mono font-bold">API JSON Response</span>
                                    <button type="button" onClick={copyJson} className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-lg font-bold flex items-center gap-1">
                                        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                        <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                                    </button>
                                </div>
                                <pre className="text-xs font-mono text-stone-100 overflow-auto max-h-64">
                                    {JSON.stringify(result.raw, null, 2)}
                                </pre>
                            </div>
                        )}

                        {/* Structured Post Offices Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {result.postOffices.map((po, idx) => (
                                <div key={`${po.Name}-${po.Pincode}-${idx}`} className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="font-bold text-sm text-stone-900">{po.Name}</h3>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                            po.DeliveryStatus === 'Delivery'
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : 'bg-stone-100 text-stone-600'
                                        }`}>
                                            {po.DeliveryStatus}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 text-xs text-stone-600 pt-1">
                                        <div><span className="text-stone-400">PIN:</span> <strong className="font-mono">{po.Pincode}</strong></div>
                                        <div><span className="text-stone-400">Type:</span> {po.BranchType}</div>
                                        <div><span className="text-stone-400">Block:</span> {po.Block || '—'}</div>
                                        <div><span className="text-stone-400">District:</span> {po.District}</div>
                                        <div className="col-span-2"><span className="text-stone-400">State:</span> {po.State}, {po.Country}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
