import React, { useState, useMemo } from 'react';
import { Award, Copy, Check, Download } from 'lucide-react';

const STYLES = ['flat', 'flat-square', 'plastic', 'for-the-badge', 'social'];

export default function BadgeGenerator() {
    const [label, setLabel] = useState('build');
    const [message, setMessage] = useState('passing');
    const [color, setColor] = useState('2F5D45');
    const [labelColor, setLabelColor] = useState('1E1D1A');
    const [style, setStyle] = useState('for-the-badge');
    const [logo, setLogo] = useState('');
    const [copiedType, setCopiedType] = useState('');

    const [imgError, setImgError] = useState(false);

    const badgeUrl = useMemo(() => {
        const cleanColor = color.replace('#', '').trim() || '2F5D45';
        const cleanLabelColor = labelColor.replace('#', '').trim() || '1E1D1A';
        const params = new URLSearchParams({
            label: label.trim(),
            message: message.trim() || 'badge',
            color: cleanColor,
            labelColor: cleanLabelColor,
            style,
        });
        if (logo.trim()) params.set('logo', logo.trim());
        return `https://img.shields.io/static/v1?${params.toString()}`;
    }, [label, message, color, labelColor, style, logo]);

    const markdownSnippet = `![${label}: ${message}](${badgeUrl})`;
    const htmlSnippet = `<img src="${badgeUrl}" alt="${label}: ${message}" />`;

    const copyText = (text, type) => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setCopiedType(type);
        setTimeout(() => setCopiedType(''), 1400);
    };

    const downloadSvg = async () => {
        try {
            const res = await fetch(badgeUrl);
            const svgText = await res.text();
            const blob = new Blob([svgText], { type: 'image/svg+xml' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${(label || 'badge').toLowerCase().replace(/\s+/g, '-')}.svg`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
        } catch {
            window.open(badgeUrl, '_blank');
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Award size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Shields Badge Maker</h1>
                    <p>Design dynamic SVG status badges for READMEs and docs via Shields.io with zero authentication</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-[380px_1fr] gap-4 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 space-y-3.5 overflow-y-auto services-scrollbar">
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">Left Label</label>
                        <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">Right Message</label>
                        <input type="text" value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs font-bold text-stone-700 block mb-1">Message Color</label>
                            <input type="color" value={`#${color.replace('#', '')}`} onChange={(e) => setColor(e.target.value.replace('#', ''))} className="w-full h-9 rounded-xl border border-stone-200 cursor-pointer" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-stone-700 block mb-1">Label Color</label>
                            <input type="color" value={`#${labelColor.replace('#', '')}`} onChange={(e) => setLabelColor(e.target.value.replace('#', ''))} className="w-full h-9 rounded-xl border border-stone-200 cursor-pointer" />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">Style</label>
                        <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-medium">
                            {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-stone-700 block mb-1">SimpleIcons Logo Slug (optional)</label>
                        <input type="text" value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="e.g. github, react, typescript" className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-mono" />
                    </div>
                </div>

                <div className="min-w-0 bg-white/80 border border-stone-200 rounded-2xl p-6 flex flex-col justify-between gap-6 overflow-y-auto services-scrollbar">
                    <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center bg-stone-50 border border-stone-200 rounded-2xl p-8 gap-4">
                        <img
                            key={badgeUrl}
                            src={badgeUrl}
                            alt="Shields.io badge preview"
                            onLoad={() => setImgError(false)}
                            onError={() => setImgError(true)}
                            className="max-w-full h-auto"
                        />
                        {imgError && (
                            <p className="text-xs text-red-600 font-medium">Could not load badge preview from Shields.io.</p>
                        )}
                        <button type="button" onClick={downloadSvg} className="mt-2 px-4 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                            <Download size={14} /> Download SVG
                        </button>
                    </div>

                    <div className="space-y-2.5 min-w-0">
                        {[
                            { key: 'url', label: 'Badge URL', val: badgeUrl },
                            { key: 'md', label: 'Markdown', val: markdownSnippet },
                            { key: 'html', label: 'HTML', val: htmlSnippet }
                        ].map(item => (
                            <div key={item.key} className="flex items-start justify-between gap-3 p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs min-w-0">
                                <span className="font-bold text-stone-500 w-20 shrink-0 pt-0.5">{item.label}</span>
                                <code className="font-mono text-stone-700 break-all whitespace-normal flex-1 min-w-0 leading-relaxed">{item.val}</code>
                                <button type="button" onClick={() => copyText(item.val, item.key)} className="px-2.5 py-1 bg-white border border-stone-200 rounded-lg font-bold text-stone-700 hover:bg-stone-100 shrink-0 flex items-center gap-1">
                                    {copiedType === item.key ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                    <span>{copiedType === item.key ? 'Copied' : 'Copy'}</span>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
