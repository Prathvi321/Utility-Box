import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BarChart3, QrCode, Copy, Check, Download, Loader2 } from 'lucide-react';

const PALETTE = ['#2F5D45', '#7B9669', '#A9762F', '#E07A5F', '#3D405B', '#81B29A'];

export default function QuickChartStudio() {
    const [tab, setTab] = useState('chart'); // 'chart' | 'qr'

    // Chart.js via QuickChart
    const [chartType, setChartType] = useState('bar');
    const [chartTitle, setChartTitle] = useState('Monthly Revenue');
    const [labelsStr, setLabelsStr] = useState('Jan, Feb, Mar, Apr, May');
    const [valuesStr, setValuesStr] = useState('12, 19, 15, 25, 32');

    // QR via QRServer
    const [qrData, setQrData] = useState('https://utilityboxy.netlify.app');
    const [qrSize, setQrSize] = useState(300);

    const [copied, setCopied] = useState(false);
    const [imgLoading, setImgLoading] = useState(false);
    const [imgError, setImgError] = useState(false);
    const [debouncedChartUrl, setDebouncedChartUrl] = useState('');
    const fallbackCanvasRef = useRef(null);
    const imgSettledRef = useRef(false);

    const rawChartUrl = useMemo(() => {
        const labels = labelsStr.split(',').map(s => s.trim()).filter(Boolean);
        const data = valuesStr.split(',').map(s => Number(s.trim()) || 0);
        const cfg = {
            type: chartType,
            data: {
                labels,
                datasets: [{
                    label: chartTitle || 'Dataset',
                    data,
                    backgroundColor: chartType === 'pie' || chartType === 'doughnut'
                        ? PALETTE
                        : 'rgba(47, 93, 69, 0.78)',
                    borderColor: '#2F5D45',
                    borderWidth: 2
                }]
            },
            options: {
                title: { display: Boolean(chartTitle), text: chartTitle }
            }
        };
        return `https://quickchart.io/chart?w=700&h=420&bkg=white&c=${encodeURIComponent(JSON.stringify(cfg))}`;
    }, [chartType, chartTitle, labelsStr, valuesStr]);

    useEffect(() => {
        if (tab !== 'chart') return;
        imgSettledRef.current = false;
        setImgError(false);
        setImgLoading(true);

        const debounceTimer = setTimeout(() => {
            setDebouncedChartUrl(rawChartUrl);
        }, 250);

        const timeoutTimer = setTimeout(() => {
            if (!imgSettledRef.current) {
                setImgLoading(false);
                setImgError(true);
            }
        }, 3500);

        return () => {
            clearTimeout(debounceTimer);
            clearTimeout(timeoutTimer);
        };
    }, [rawChartUrl, tab]);

    const qrUrl = useMemo(() => {
        return `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${encodeURIComponent(qrData || ' ')}`;
    }, [qrData, qrSize]);

    const activeUrl = tab === 'chart' ? rawChartUrl : qrUrl;
    const displayUrl = tab === 'chart' ? debouncedChartUrl : qrUrl;

    // Local Canvas fallback if QuickChart.io is blocked/unreachable in the user's browser
    useEffect(() => {
        if (tab !== 'chart' || !imgError || !fallbackCanvasRef.current) return;
        const canvas = fallbackCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const W = 700;
        const H = 420;
        canvas.width = W;
        canvas.height = H;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        const labels = labelsStr.split(',').map(s => s.trim()).filter(Boolean);
        const values = valuesStr.split(',').map(s => Number(s.trim()) || 0);
        if (values.length === 0) return;

        if (chartTitle) {
            ctx.fillStyle = '#1E1D1A';
            ctx.font = 'bold 18px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(chartTitle, W / 2, 34);
        }

        const padL = 60, padR = 30, padT = 55, padB = 50;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const maxV = Math.max(1, ...values);

        if (chartType === 'pie' || chartType === 'doughnut') {
            const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
            const cx = W / 2, cy = H / 2 + 10, rad = Math.min(plotW, plotH) * 0.42;
            let angle = -Math.PI / 2;
            values.forEach((v, i) => {
                const slice = (Math.max(0, v) / total) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.arc(cx, cy, rad, angle, angle + slice);
                ctx.closePath();
                ctx.fillStyle = PALETTE[i % PALETTE.length];
                ctx.fill();
                angle += slice;
            });
            if (chartType === 'doughnut') {
                ctx.beginPath();
                ctx.arc(cx, cy, rad * 0.5, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
            }
        } else if (chartType === 'radar') {
            const cx = W / 2, cy = H / 2 + 15, rad = Math.min(plotW, plotH) * 0.4;
            const n = Math.max(3, values.length);
            ctx.strokeStyle = '#e7e5e4';
            for (let ring = 1; ring <= 4; ring++) {
                ctx.beginPath();
                for (let i = 0; i < n; i++) {
                    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                    const r = (rad * ring) / 4;
                    const x = cx + Math.cos(a) * r;
                    const y = cy + Math.sin(a) * r;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.stroke();
            }
            ctx.beginPath();
            values.forEach((v, i) => {
                const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                const r = (Math.max(0, v) / maxV) * rad;
                const x = cx + Math.cos(a) * r;
                const y = cy + Math.sin(a) * r;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.fillStyle = 'rgba(47, 93, 69, 0.28)';
            ctx.fill();
            ctx.strokeStyle = '#2F5D45';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.fillStyle = '#57534e';
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'center';
            labels.forEach((lbl, i) => {
                const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                ctx.fillText(lbl, cx + Math.cos(a) * (rad + 18), cy + Math.sin(a) * (rad + 18));
            });
        } else {
            ctx.strokeStyle = '#e7e5e4';
            ctx.beginPath();
            ctx.moveTo(padL, padT);
            ctx.lineTo(padL, padT + plotH);
            ctx.lineTo(padL + plotW, padT + plotH);
            ctx.stroke();

            const step = plotW / values.length;
            if (chartType === 'line') {
                ctx.strokeStyle = '#2F5D45';
                ctx.lineWidth = 3;
                ctx.beginPath();
                values.forEach((v, i) => {
                    const x = padL + step * i + step / 2;
                    const y = padT + plotH - (v / maxV) * plotH;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                });
                ctx.stroke();
            } else {
                const bw = Math.max(16, step * 0.58);
                values.forEach((v, i) => {
                    const x = padL + step * i + (step - bw) / 2;
                    const bh = (Math.max(0, v) / maxV) * plotH;
                    const y = padT + plotH - bh;
                    ctx.fillStyle = 'rgba(47, 93, 69, 0.85)';
                    ctx.fillRect(x, y, bw, bh);
                });
            }

            ctx.fillStyle = '#57534e';
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'center';
            labels.forEach((lbl, i) => {
                const x = padL + step * i + step / 2;
                ctx.fillText(lbl, x, padT + plotH + 22);
            });
        }
    }, [tab, imgError, chartType, chartTitle, labelsStr, valuesStr]);

    const copyUrl = () => {
        navigator.clipboard?.writeText(activeUrl).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    const downloadImage = async () => {
        if (tab === 'chart' && imgError && fallbackCanvasRef.current) {
            const link = document.createElement('a');
            link.href = fallbackCanvasRef.current.toDataURL('image/png');
            link.download = 'chart.png';
            link.click();
            return;
        }
        try {
            const res = await fetch(activeUrl);
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = tab === 'chart' ? 'quickchart.png' : 'qrserver.png';
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
        } catch {
            window.open(activeUrl, '_blank');
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        {tab === 'chart' ? <BarChart3 size={22} /> : <QrCode size={22} />}
                    </div>
                    <div className="min-w-0">
                        <h1>QuickChart &amp; QR Studio</h1>
                        <p>Generate Chart.js charts (QuickChart.io) and QR codes (QRServer) via shareable URL parameters</p>
                    </div>
                </div>

                <div className="flex bg-stone-100 p-1 rounded-xl">
                    <button type="button" onClick={() => { setTab('chart'); setImgError(false); }} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${tab === 'chart' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>
                        <BarChart3 size={14} /> QuickChart
                    </button>
                    <button type="button" onClick={() => { setTab('qr'); setImgError(false); }} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${tab === 'qr' ? 'bg-white text-sage-900 shadow-sm' : 'text-stone-500'}`}>
                        <QrCode size={14} /> QRServer
                    </button>
                </div>
            </div>

            <div className="grid lg:grid-cols-[360px_1fr] gap-4 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 space-y-3.5 overflow-y-auto services-scrollbar">
                    {tab === 'chart' ? (
                        <>
                            <div>
                                <label className="text-xs font-bold text-stone-700 block mb-1">Chart Type</label>
                                <select value={chartType} onChange={(e) => setChartType(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-medium">
                                    <option value="bar">Bar</option>
                                    <option value="line">Line</option>
                                    <option value="pie">Pie</option>
                                    <option value="doughnut">Doughnut</option>
                                    <option value="radar">Radar</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-stone-700 block mb-1">Chart Title</label>
                                <input type="text" value={chartTitle} onChange={(e) => setChartTitle(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-stone-700 block mb-1">Labels (comma-separated)</label>
                                <input type="text" value={labelsStr} onChange={(e) => setLabelsStr(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-mono" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-stone-700 block mb-1">Values (comma-separated)</label>
                                <input type="text" value={valuesStr} onChange={(e) => setValuesStr(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm font-mono" />
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <label className="text-xs font-bold text-stone-700 block mb-1">Text or URL</label>
                                <textarea rows="3" value={qrData} onChange={(e) => setQrData(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm resize-none" />
                            </div>
                            <div>
                                <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                                    <span>Size</span>
                                    <span>{qrSize}×{qrSize}px</span>
                                </div>
                                <input type="range" min="150" max="600" step="50" value={qrSize} onChange={(e) => setQrSize(Number(e.target.value))} className="w-full accent-sage-600" />
                            </div>
                        </>
                    )}
                </div>

                <div className="min-w-0 bg-white/80 border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center bg-stone-50 border border-stone-200 rounded-2xl p-4 overflow-hidden relative">
                        {tab === 'chart' && imgLoading && !imgError && (
                            <div className="absolute inset-0 flex items-center justify-center bg-stone-50/70 z-10 text-xs font-bold text-stone-500 gap-2">
                                <Loader2 size={16} className="animate-spin text-sage-600" /> Rendering chart...
                            </div>
                        )}
                        {tab === 'chart' && imgError ? (
                            <div className="flex flex-col items-center gap-2">
                                <canvas ref={fallbackCanvasRef} className="max-w-full max-h-[340px] rounded-xl shadow-sm bg-white border border-stone-200" />
                                <span className="text-[11px] text-stone-500 font-semibold">Rendered locally (quickchart.io unreachable or timed out)</span>
                            </div>
                        ) : (
                            displayUrl && (
                                <img
                                    key={displayUrl}
                                    src={displayUrl}
                                    alt={tab === 'chart' ? 'QuickChart preview' : 'QRServer preview'}
                                    onLoad={() => { imgSettledRef.current = true; setImgLoading(false); }}
                                    onError={() => { imgSettledRef.current = true; setImgLoading(false); setImgError(true); }}
                                    className="max-w-full max-h-[360px] object-contain rounded-xl shadow-sm bg-white"
                                />
                            )
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                        <code className="flex-1 min-w-0 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono text-stone-600 truncate">
                            {activeUrl}
                        </code>
                        <button type="button" onClick={copyUrl} className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0">
                            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                            <span>{copied ? 'Copied' : 'Copy URL'}</span>
                        </button>
                        <button type="button" onClick={downloadImage} className="px-4 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0">
                            <Download size={14} /> Download PNG
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
