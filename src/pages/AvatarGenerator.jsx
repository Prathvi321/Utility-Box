import React, { useState, useMemo } from 'react';
import { UserCircle2, Shuffle, Copy, Check, Download } from 'lucide-react';

const STYLES = ['adventurer', 'avataaars', 'bottts', 'fun-emoji', 'identicon', 'lorelei', 'notionists', 'pixel-art', 'thumbs'];

export default function AvatarGenerator() {
    const [seed, setSeed] = useState('UtilityBox');
    const [style, setStyle] = useState('notionists');
    const [bgColor, setBgColor] = useState('e6ede6');
    const [copied, setCopied] = useState(false);

    const avatarUrl = useMemo(() => {
        return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed || 'seed')}&backgroundColor=${bgColor.replace('#', '')}`;
    }, [seed, style, bgColor]);

    const randomize = () => {
        setSeed(Math.random().toString(36).substring(2, 10));
    };

    const copyUrl = () => {
        navigator.clipboard?.writeText(avatarUrl).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    const downloadSvg = async () => {
        const res = await fetch(avatarUrl);
        const svg = await res.text();
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `avatar-${seed || 'dicebear'}.svg`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <UserCircle2 size={22} />
                </div>
                <div className="min-w-0">
                    <h1>DiceBear Avatar Studio</h1>
                    <p>Generate deterministic SVG avatars from any seed string via DiceBear URLs</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-[360px_1fr] gap-4 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 space-y-4">
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">Seed String</label>
                        <div className="flex gap-2">
                            <input type="text" value={seed} onChange={(e) => setSeed(e.target.value)} className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-mono" />
                            <button type="button" onClick={randomize} className="px-3 py-2 bg-stone-100 hover:bg-stone-200 rounded-xl" title="Random seed">
                                <Shuffle size={16} />
                            </button>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">Avatar Style</label>
                        <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-medium">
                            {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">Background Color</label>
                        <input type="color" value={`#${bgColor.replace('#', '')}`} onChange={(e) => setBgColor(e.target.value.replace('#', ''))} className="w-full h-10 rounded-xl border border-stone-200 cursor-pointer" />
                    </div>
                </div>

                <div className="bg-white/80 border border-stone-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                    <div className="flex-1 flex items-center justify-center bg-stone-50 border border-stone-200 rounded-2xl p-6">
                        <img src={avatarUrl} alt="DiceBear avatar" className="w-56 h-56 rounded-3xl shadow-md border border-stone-200 bg-white" />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                        <code className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono text-stone-600 truncate">{avatarUrl}</code>
                        <button type="button" onClick={copyUrl} className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0">
                            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                            <span>{copied ? 'Copied' : 'Copy URL'}</span>
                        </button>
                        <button type="button" onClick={downloadSvg} className="px-4 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0">
                            <Download size={14} /> Download SVG
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
