import React, { useState } from 'react';
import { Shield, Search, Loader2, AlertCircle, Globe, Calendar } from 'lucide-react';

export default function SslLookup() {
    const [domain, setDomain] = useState('example.com');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [certs, setCerts] = useState([]);
    const [subdomains, setSubdomains] = useState([]);

    const handleLookup = async (e) => {
        if (e) e.preventDefault();
        const d = domain.trim().replace(/^https?:\/\//i, '').split('/')[0];
        if (!d) return;

        setLoading(true);
        setError('');
        setCerts([]);
        setSubdomains([]);

        try {
            let list = [];
            let usedCertSpotter = false;

            // Primary: CertSpotter CT API (fast, JSON, CORS *)
            try {
                const csRes = await fetch(
                    `https://api.certspotter.com/v1/issuances?domain=${encodeURIComponent(d)}&include_subdomains=true&expand=dns_names&expand=issuer`
                );
                if (csRes.ok) {
                    const csData = await csRes.json();
                    if (Array.isArray(csData) && csData.length > 0) {
                        usedCertSpotter = true;
                        list = csData.map(item => ({
                            id: item.id,
                            common_name: item.dns_names?.[0] || d,
                            name_value: (item.dns_names || []).join('\n'),
                            issuer_name: item.issuer?.name || item.issuer?.friendly_name || 'Verified CA',
                            not_before: item.not_before,
                            not_after: item.not_after
                        }));
                    }
                }
            } catch {
                // fallback to crt.sh below
            }

            // Fallback: crt.sh
            if (!usedCertSpotter) {
                const targetUrl = `https://crt.sh/?q=${encodeURIComponent(d)}&output=json`;
                let res;
                try {
                    res = await fetch(targetUrl);
                } catch {
                    res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`);
                }
                if (!res.ok) throw new Error(`Certificate Transparency lookup failed (HTTP ${res.status})`);
                const data = await res.json();
                list = Array.isArray(data) ? data : [];
            }

            const subsSet = new Set();
            list.forEach(item => {
                String(item.name_value || '').split('\n').forEach(name => {
                    const clean = name.trim().toLowerCase();
                    if (clean) subsSet.add(clean);
                });
            });

            setSubdomains(Array.from(subsSet).sort());
            setCerts(list.slice(0, 40));
        } catch (err) {
            setError(err?.message || 'Failed to query Certificate Transparency logs.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Shield size={22} />
                </div>
                <div className="min-w-0">
                    <h1>SSL &amp; Subdomain Lookup</h1>
                    <p>Query Certificate Transparency logs via crt.sh to inspect SSL certificate history and subdomains</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form onSubmit={handleLookup} className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={domain}
                            onChange={(e) => setDomain(e.target.value)}
                            placeholder="Enter domain (e.g. github.com)..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-mono focus:outline-none focus:border-sage-500"
                        />
                    </div>
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Inspect SSL Logs</span>
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {subdomains.length > 0 && (
                    <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5">
                        <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 flex items-center gap-1.5">
                            <Globe size={13} /> Discovered Hostnames / Subdomains ({subdomains.length})
                        </h3>
                        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto services-scrollbar">
                            {subdomains.map(s => (
                                <span key={s} className="px-2.5 py-1 bg-sage-50 border border-sage-200 text-sage-800 rounded-lg text-xs font-mono">
                                    {s}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {certs.length > 0 && (
                    <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                        <div className="px-4 py-3 border-b border-stone-200 bg-stone-50 text-xs font-bold text-stone-700">
                            Recent Certificates ({certs.length})
                        </div>
                        <div className="divide-y divide-stone-100 max-h-96 overflow-y-auto services-scrollbar">
                            {certs.map((c, idx) => (
                                <div key={`${c.id}-${idx}`} className="p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="font-bold text-stone-900 truncate">{c.common_name || c.name_value}</div>
                                        <div className="text-stone-500 truncate mt-0.5">{c.issuer_name}</div>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] font-mono text-stone-500 shrink-0">
                                        <Calendar size={12} />
                                        <span>{c.not_before?.slice(0, 10)} → {c.not_after?.slice(0, 10)}</span>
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
