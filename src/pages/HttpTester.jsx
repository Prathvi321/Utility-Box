import React, { useState } from 'react';
import { Terminal, Send, Loader2, AlertCircle } from 'lucide-react';

const PRESETS = [
    { label: 'HTTPBin GET', method: 'GET', url: 'https://httpbin.org/get?tool=utilitybox' },
    { label: 'HTTPBin Headers', method: 'GET', url: 'https://httpbin.org/headers' },
    { label: 'HTTPBin UUID', method: 'GET', url: 'https://httpbin.org/uuid' },
    { label: 'HTTPBin POST', method: 'POST', url: 'https://httpbin.org/post' },
    { label: 'JSONPlaceholder GET', method: 'GET', url: 'https://jsonplaceholder.typicode.com/posts/1' }
];

export default function HttpTester() {
    const [method, setMethod] = useState('GET');
    const [url, setUrl] = useState('https://httpbin.org/get?tool=utilitybox');
    const [headersText, setHeadersText] = useState('{\n  "Accept": "application/json",\n  "X-Custom-Header": "UtilityBox"\n}');
    const [bodyText, setBodyText] = useState('{\n  "message": "Hello from UtilityBox"\n}');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [response, setResponse] = useState(null);

    const sendRequest = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setError('');
        setResponse(null);
        const start = performance.now();

        try {
            let parsedHeaders = {};
            if (headersText.trim()) {
                parsedHeaders = JSON.parse(headersText);
            }
            const opts = { method, headers: parsedHeaders };
            if (method !== 'GET' && method !== 'HEAD' && bodyText.trim()) {
                opts.body = bodyText;
                if (!opts.headers['Content-Type']) opts.headers['Content-Type'] = 'application/json';
            }

            const res = await fetch(url.trim(), opts);
            const elapsed = Math.round(performance.now() - start);
            const text = await res.text();
            let formatted = text;
            try {
                formatted = JSON.stringify(JSON.parse(text), null, 2);
            } catch {
                // leave raw text
            }
            const resHeaders = {};
            res.headers.forEach((v, k) => { resHeaders[k] = v; });

            setResponse({
                status: res.status,
                statusText: res.statusText,
                elapsed,
                headers: resHeaders,
                body: formatted
            });
        } catch (err) {
            setError(err?.message || 'Request failed (check URL or CORS policy).');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Terminal size={22} />
                </div>
                <div className="min-w-0">
                    <h1>HTTP Request Tester</h1>
                    <p>Debug REST payloads, headers, user agents, and responses with HTTPBin &amp; Postman Echo</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-3 pr-1">
                <div className="flex flex-wrap gap-1.5">
                    {PRESETS.map(p => (
                        <button key={p.label} type="button" onClick={() => { setMethod(p.method); setUrl(p.url); }} className="px-2.5 py-1 bg-white hover:bg-sage-50 border border-stone-200 rounded-lg text-xs font-bold text-stone-700">
                            {p.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={sendRequest} className="bg-white/80 border border-stone-200 rounded-2xl p-3.5 flex flex-col sm:flex-row gap-2">
                    <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-black text-sage-900">
                        {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-mono focus:outline-none focus:border-sage-500" placeholder="https://httpbin.org/get" />
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50">
                        {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                        <span>Send</span>
                    </button>
                </form>

                <div className="grid md:grid-cols-2 gap-3">
                    <div className="bg-white border border-stone-200 rounded-2xl p-3">
                        <label className="text-[11px] font-bold text-stone-400 uppercase block mb-1.5">Request Headers (JSON)</label>
                        <textarea rows="4" value={headersText} onChange={(e) => setHeadersText(e.target.value)} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono resize-none focus:outline-none" />
                    </div>
                    <div className="bg-white border border-stone-200 rounded-2xl p-3">
                        <label className="text-[11px] font-bold text-stone-400 uppercase block mb-1.5">Request Body (POST/PUT/PATCH)</label>
                        <textarea rows="4" value={bodyText} onChange={(e) => setBodyText(e.target.value)} disabled={method === 'GET'} className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono resize-none focus:outline-none disabled:opacity-50" />
                    </div>
                </div>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {response && (
                    <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center gap-3 text-xs font-bold">
                            <span className={`px-2.5 py-1 rounded-lg ${response.status < 400 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                {response.status} {response.statusText}
                            </span>
                            <span className="text-stone-500 font-mono">{response.elapsed} ms</span>
                        </div>
                        <pre className="p-3 bg-stone-900 text-stone-100 rounded-xl text-xs font-mono overflow-auto max-h-72">
                            {response.body}
                        </pre>
                    </div>
                )}
            </div>
        </div>
    );
}
