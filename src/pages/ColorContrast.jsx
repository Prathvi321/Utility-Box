import React, { useState, useMemo } from 'react';
import { parse, formatHex, formatRgb, formatHsl, converter, wcagContrast } from 'culori';
import { Contrast, Copy, Check } from 'lucide-react';

const toOklch = converter('oklch');

export default function ColorContrast() {
    const [fg, setFg] = useState('#1E1D1A');
    const [bg, setBg] = useState('#F6F4EE');
    const [copied, setCopied] = useState('');

    const analysis = useMemo(() => {
        const fgParsed = parse(fg);
        const bgParsed = parse(bg);
        if (!fgParsed || !bgParsed) return null;

        const ratio = wcagContrast(fgParsed, bgParsed);
        const oklch = toOklch(fgParsed);
        const oklchStr = oklch
            ? `oklch(${(oklch.l * 100).toFixed(1)}% ${oklch.c.toFixed(3)} ${(oklch.h || 0).toFixed(1)})`
            : '—';

        return {
            ratio: ratio.toFixed(2),
            aaNormal: ratio >= 4.5,
            aaaNormal: ratio >= 7.0,
            aaLarge: ratio >= 3.0,
            formats: {
                HEX: formatHex(fgParsed),
                RGB: formatRgb(fgParsed),
                HSL: formatHsl(fgParsed),
                OKLCH: oklchStr
            }
        };
    }, [fg, bg]);

    const copyVal = (v) => {
        navigator.clipboard?.writeText(v).catch(() => {});
        setCopied(v);
        setTimeout(() => setCopied(''), 1200);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Contrast size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Color &amp; WCAG Contrast</h1>
                    <p>Convert HEX / RGB / HSL / OKLCH color spaces and check WCAG AA/AAA contrast ratios</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4 flex-1 min-h-0 overflow-y-auto">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-stone-700 block mb-1.5">Foreground Color</label>
                            <div className="flex gap-2">
                                <input type="color" value={analysis?.formats.HEX || '#000000'} onChange={(e) => setFg(e.target.value)} className="w-11 h-10 rounded-xl border border-stone-200 cursor-pointer" />
                                <input type="text" value={fg} onChange={(e) => setFg(e.target.value)} className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-mono" />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-stone-700 block mb-1.5">Background Color</label>
                            <div className="flex gap-2">
                                <input type="color" value={bg.startsWith('#') ? bg : '#ffffff'} onChange={(e) => setBg(e.target.value)} className="w-11 h-10 rounded-xl border border-stone-200 cursor-pointer" />
                                <input type="text" value={bg} onChange={(e) => setBg(e.target.value)} className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-mono" />
                            </div>
                        </div>
                    </div>

                    {analysis && (
                        <div className="space-y-2 pt-2">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400">Foreground Formats</h3>
                            {Object.entries(analysis.formats).map(([k, v]) => (
                                <div key={k} className="flex items-center justify-between p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs">
                                    <span className="font-bold text-stone-500 w-16">{k}</span>
                                    <code className="font-mono text-stone-800 flex-1 truncate">{v}</code>
                                    <button type="button" onClick={() => copyVal(v)} className="px-2 py-1 bg-white border border-stone-200 rounded-lg font-bold">
                                        {copied === v ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {analysis && (
                    <div className="bg-white/80 border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                        <div style={{ backgroundColor: bg, color: fg }} className="flex-1 rounded-2xl border border-stone-200 p-6 flex flex-col justify-center">
                            <div className="text-2xl font-black mb-2">Sample Heading Text</div>
                            <p className="text-sm font-medium">The quick brown fox jumps over the lazy dog. Accessible contrast ensures clear readability.</p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl">
                                <div className="text-[10px] font-bold text-stone-400 uppercase">Ratio</div>
                                <div className="text-xl font-black font-mono text-stone-900">{analysis.ratio}:1</div>
                            </div>
                            {[
                                { label: 'AA Normal', pass: analysis.aaNormal },
                                { label: 'AAA Normal', pass: analysis.aaaNormal },
                                { label: 'AA Large', pass: analysis.aaLarge }
                            ].map(b => (
                                <div key={b.label} className={`p-3 rounded-xl border ${b.pass ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                                    <div className="text-[10px] font-bold uppercase">{b.label}</div>
                                    <div className="text-sm font-black mt-1">{b.pass ? 'PASS' : 'FAIL'}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
