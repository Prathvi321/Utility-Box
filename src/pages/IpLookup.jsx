import React, { useState, useEffect } from 'react';
import { Network, Search, Loader2, AlertCircle, Globe, MapPin, Server, RefreshCw, Copy, Check } from 'lucide-react';

export default function IpLookup() {
    const [ipInput, setIpInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState(null);
    const [copied, setCopied] = useState(false);

    const lookupIp = async (targetIp = '') => {
        setLoading(true);
        setError('');
        try {
            let ip = targetIp.trim();
            if (!ip) {
                const ipifyRes = await fetch('https://api.ipify.org?format=json');
                if (ipifyRes.ok) {
                    const j = await ipifyRes.json();
                    ip = j.ip || '';
                }
            }

            const geoRes = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`);
            if (!geoRes.ok) throw new Error(`HTTP ${geoRes.status}`);
            const geo = await geoRes.json();
            if (geo.success === false) {
                throw new Error(geo.message || 'Invalid IP address.');
            }
            setInfo(geo);
            if (!targetIp && geo.ip) setIpInput(geo.ip);
        } catch (err) {
            setError(err?.message || 'Failed to resolve IP information.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        lookupIp('');
    }, []);

    const copyIp = () => {
        if (!info?.ip) return;
        navigator.clipboard?.writeText(info.ip).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Network size={22} />
                </div>
                <div className="min-w-0">
                    <h1>IP &amp; Network Lookup</h1>
                    <p>Check your public IP via ipify and inspect geolocation, ISP, ASN, and timezone diagnostics</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        lookupIp(ipInput);
                    }}
                    className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm"
                >
                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={ipInput}
                            onChange={(e) => setIpInput(e.target.value)}
                            placeholder="Enter any IPv4 / IPv6 address (or leave empty for yours)..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-mono focus:outline-none focus:border-sage-500"
                        />
                    </div>
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Lookup IP</span>
                    </button>
                    <button type="button" onClick={() => lookupIp('')} disabled={loading} className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                        <RefreshCw size={14} /> My IP
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {info && (
                    <div className="space-y-4">
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Public IP Address</span>
                                <div className="text-2xl sm:text-3xl font-black font-mono text-sage-900 mt-1">{info.ip}</div>
                                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-sage-50 border border-sage-200 text-sage-700 text-xs font-bold">
                                    {info.type || 'IPv4'}
                                </span>
                            </div>
                            <button type="button" onClick={copyIp} className="px-4 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                <span>{copied ? 'Copied' : 'Copy IP'}</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-stone-400 uppercase">
                                    <MapPin size={14} className="text-sage-600" /> Location
                                </div>
                                <p className="text-sm font-bold text-stone-900">{[info.city, info.region, info.country].filter(Boolean).join(', ') || '—'}</p>
                                <p className="text-xs text-stone-500 font-mono">Coords: {info.latitude}, {info.longitude}</p>
                            </div>

                            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-stone-400 uppercase">
                                    <Server size={14} className="text-sage-600" /> Network / ISP
                                </div>
                                <p className="text-sm font-bold text-stone-900">{info.connection?.isp || info.connection?.org || '—'}</p>
                                <p className="text-xs text-stone-500 font-mono">ASN: {info.connection?.asn ? `AS${info.connection.asn}` : '—'}</p>
                            </div>

                            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-stone-400 uppercase">
                                    <Globe size={14} className="text-sage-600" /> Timezone &amp; Currency
                                </div>
                                <p className="text-sm font-bold text-stone-900">{info.timezone?.id || '—'}</p>
                                <p className="text-xs text-stone-500">UTC {info.timezone?.utc || ''} • {info.continent || ''}</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
