import React, { useState, useEffect } from 'react';
import { Coins, RefreshCw, Loader2, AlertCircle, ArrowRightLeft } from 'lucide-react';

const CURRENCIES = ['USD', 'EUR', 'INR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'SGD'];

export default function CurrencyCrypto() {
    const [amount, setAmount] = useState(100);
    const [fromCurr, setFromCurr] = useState('USD');
    const [toCurr, setToCurr] = useState('INR');
    const [rateResult, setRateResult] = useState(null);
    const [cryptos, setCryptos] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchFiatRate = async (amt, from, to) => {
        if (from === to) return { converted: amt, date: 'Live' };

        try {
            const res = await fetch(`https://api.frankfurter.dev/v1/latest?amount=${encodeURIComponent(amt)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
            if (res.ok) {
                const fx = await res.json();
                if (fx?.rates?.[to] !== undefined) {
                    return { converted: fx.rates[to], date: fx.date || 'Live' };
                }
            }
        } catch {
            // Fall through to secondary provider
        }

        try {
            const erRes = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`);
            if (erRes.ok) {
                const er = await erRes.json();
                const unitRate = er?.rates?.[to];
                if (typeof unitRate === 'number') {
                    return { converted: Number((amt * unitRate).toFixed(4)), date: 'Live (ER-API)' };
                }
            }
        } catch {
            // Fall through to jsDelivr currency-api
        }

        const cdnRes = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${from.toLowerCase()}.json`);
        if (!cdnRes.ok) throw new Error('Unable to fetch fiat exchange rate.');
        const cdnData = await cdnRes.json();
        const unitRate = cdnData?.[from.toLowerCase()]?.[to.toLowerCase()];
        if (typeof unitRate !== 'number') throw new Error(`Unsupported currency pair: ${from} → ${to}`);
        return { converted: Number((amt * unitRate).toFixed(4)), date: cdnData.date || 'Live' };
    };

    const fetchAll = async () => {
        setLoading(true);
        setError('');
        const amt = Number(amount) || 1;
        try {
            const [fxOutcome, cgOutcome] = await Promise.allSettled([
                fetchFiatRate(amt, fromCurr, toCurr),
                fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,cardano,dogecoin,ripple&vs_currencies=usd,inr,eur&include_24hr_change=true').then(async (r) => {
                    if (!r.ok) throw new Error(`CoinGecko HTTP ${r.status}`);
                    return r.json();
                })
            ]);

            const errors = [];
            if (fxOutcome.status === 'fulfilled') {
                setRateResult(fxOutcome.value);
            } else {
                errors.push(fxOutcome.reason?.message || 'Fiat rate unavailable.');
            }

            if (cgOutcome.status === 'fulfilled') {
                setCryptos(Object.entries(cgOutcome.value).map(([id, vals]) => ({ id, ...vals })));
            } else {
                errors.push(cgOutcome.reason?.message || 'Crypto prices unavailable.');
            }

            if (errors.length > 0) {
                setError(errors.join(' '));
            }
        } catch (err) {
            setError(err?.message || 'Failed to fetch market rates.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, [fromCurr, toCurr]);

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header justify-between">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <Coins size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>Currency &amp; Crypto Rates</h1>
                        <p>Live fiat exchange rates via Frankfurter and crypto prices via CoinGecko — zero API keys</p>
                    </div>
                </div>
                <button type="button" onClick={fetchAll} disabled={loading} className="px-3.5 py-1.5 bg-sage-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                    {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                    <span>Refresh</span>
                </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400">Fiat Currency Converter (Frankfurter)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_1fr_auto] gap-2.5 items-center">
                        <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm font-mono font-bold" />
                        <select value={fromCurr} onChange={(e) => setFromCurr(e.target.value)} className="px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-bold">
                            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <button type="button" onClick={() => { setFromCurr(toCurr); setToCurr(fromCurr); }} className="p-2 bg-stone-100 hover:bg-stone-200 rounded-xl flex justify-center">
                            <ArrowRightLeft size={16} />
                        </button>
                        <select value={toCurr} onChange={(e) => setToCurr(e.target.value)} className="px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-bold">
                            {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <button type="button" onClick={fetchAll} className="px-4 py-2 bg-sage-900 text-white rounded-xl text-xs font-bold">Convert</button>
                    </div>
                    {rateResult?.converted !== undefined && (
                        <div className="p-4 bg-sage-50 border border-sage-200 rounded-xl flex items-baseline justify-between">
                            <span className="text-sm font-bold text-stone-600">{amount} {fromCurr} =</span>
                            <span className="text-2xl font-black font-mono text-sage-900">{Number(rateResult.converted).toLocaleString(undefined, { maximumFractionDigits: 4 })} {toCurr}</span>
                        </div>
                    )}
                </div>

                {cryptos.length > 0 && (
                    <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                        <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400">Live Crypto Prices (CoinGecko)</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {cryptos.map(c => {
                                const chg = c.usd_24h_change || 0;
                                return (
                                    <div key={c.id} className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-stone-900 capitalize text-sm">{c.id}</span>
                                            <span className={`text-xs font-mono font-bold ${chg >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                                {chg >= 0 ? '+' : ''}{chg.toFixed(2)}%
                                            </span>
                                        </div>
                                        <div className="text-lg font-black font-mono text-sage-900 mt-1">${Number(c.usd).toLocaleString()}</div>
                                        <div className="text-[11px] font-mono text-stone-500">₹{Number(c.inr).toLocaleString()} • €{Number(c.eur).toLocaleString()}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
