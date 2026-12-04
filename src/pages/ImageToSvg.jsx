import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    Shapes, Upload, Download, RefreshCw, X, AlertCircle, ShieldCheck,
    ZoomIn, ZoomOut, RotateCcw, Trash2, GitMerge, Sliders, Palette,
    Loader2, Sparkles, Check
} from 'lucide-react';
import DropZone from '../components/DropZone';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];

function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function buildSvgFromLayers(layers, width, height) {
    const active = layers.filter(l => !l.removed);
    const paths = active
        .map(l => `  <path id="${l.id}" fill="${l.hex}" fill-rule="evenodd" d="${l.d}"/>`)
        .join('\n');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n${paths}\n</svg>`;
}

export default function ImageToSvg() {
    // File & preview state
    const [sourceFile, setSourceFile] = useState(null);
    const [sourceUrl, setSourceUrl] = useState('');
    const [error, setError] = useState('');

    // Worker & progress state
    const workerRef = useRef(null);
    const jobIdRef = useRef(0);
    const [runtimeStatus, setRuntimeStatus] = useState({ ready: false, loading: false, percent: 0, message: '' });
    const [jobStatus, setJobStatus] = useState({ running: false, step: 0, total: 8, message: '' });

    // Vectorization parameters
    const [numColors, setNumColors] = useState(8);
    const [smoothness, setSmoothness] = useState(2.2);
    const [speckSize, setSpeckSize] = useState(60);
    const [tolerance, setTolerance] = useState(2.6);
    const [cornerSharpness, setCornerSharpness] = useState(60); // 0..100 -> maps to 65..15 deg

    // Result & Palette Editor state
    const [resultMeta, setResultMeta] = useState(null); // { width, height, scale }
    const [originalLayers, setOriginalLayers] = useState([]);
    const [layers, setLayers] = useState([]);
    const [mergeSourceId, setMergeSourceId] = useState(null);

    // Synced Zoom & Pan state
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const isPanningRef = useRef(false);
    const panStartRef = useRef({ x: 0, y: 0 });
    const originalPaneRef = useRef(null);
    const svgPaneRef = useRef(null);

    const cornerAngle = useMemo(() => {
        // Higher sharpness (100) => smaller angle threshold (15 deg) => more corners preserved
        // Lower sharpness (0) => larger angle threshold (65 deg) => smoother curves
        return Math.round(65 - (cornerSharpness / 100) * 50);
    }, [cornerSharpness]);

    const svgOutput = useMemo(() => {
        if (!resultMeta || layers.length === 0) return '';
        return buildSvgFromLayers(layers, resultMeta.width, resultMeta.height);
    }, [layers, resultMeta]);

    const svgByteSize = useMemo(() => {
        if (!svgOutput) return 0;
        return new Blob([svgOutput], { type: 'image/svg+xml' }).size;
    }, [svgOutput]);

    const activePathCount = useMemo(() => layers.filter(l => !l.removed).length, [layers]);

    const spawnWorker = useCallback(() => {
        if (workerRef.current) {
            workerRef.current.terminate();
        }
        const worker = new Worker('/workers/svg-vectorizer.worker.js');
        worker.onmessage = (event) => {
            const msg = event.data;
            if (msg.type === 'load_progress') {
                setRuntimeStatus({
                    ready: msg.percent >= 100,
                    loading: msg.percent < 100,
                    percent: msg.percent,
                    message: msg.message
                });
            } else if (msg.type === 'ready') {
                setRuntimeStatus({ ready: true, loading: false, percent: 100, message: 'Ready' });
            } else if (msg.type === 'step_progress') {
                if (msg.id !== jobIdRef.current) return;
                setJobStatus({ running: true, step: msg.step, total: msg.total, message: msg.message });
            } else if (msg.type === 'result') {
                if (msg.id !== jobIdRef.current) return;
                const { width, height, scale, layers: tracedLayers } = msg.result;
                const initialized = tracedLayers.map(l => ({ ...l, removed: false }));
                setResultMeta({ width, height, scale });
                setOriginalLayers(initialized);
                setLayers(initialized);
                setMergeSourceId(null);
                setJobStatus({ running: false, step: 8, total: 8, message: 'Complete' });
            } else if (msg.type === 'error') {
                if (msg.id && msg.id !== jobIdRef.current) return;
                setError(msg.error || 'An error occurred during vectorization.');
                setJobStatus({ running: false, step: 0, total: 8, message: '' });
                setRuntimeStatus(prev => ({ ...prev, loading: false }));
            }
        };
        worker.onerror = (err) => {
            setError(err?.message || 'Web Worker crashed. Try a smaller image or fewer colors.');
            setJobStatus({ running: false, step: 0, total: 8, message: '' });
            setRuntimeStatus({ ready: false, loading: false, percent: 0, message: '' });
        };
        workerRef.current = worker;
        return worker;
    }, []);

    useEffect(() => {
        const w = spawnWorker();
        setRuntimeStatus({ ready: false, loading: true, percent: 5, message: 'Initializing Pyodide...' });
        w.postMessage({ type: 'init' });

        return () => {
            w.terminate();
            workerRef.current = null;
        };
    }, [spawnWorker]);

    useEffect(() => {
        return () => {
            if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        };
    }, [sourceUrl]);

    const runVectorize = useCallback(async (fileToProcess, customParams) => {
        if (!fileToProcess) return;
        setError('');
        setMergeSourceId(null);

        const w = workerRef.current || spawnWorker();
        const id = ++jobIdRef.current;
        setJobStatus({ running: true, step: 0, total: 8, message: 'Preparing image...' });

        try {
            const buffer = await fileToProcess.arrayBuffer();
            w.postMessage({
                type: 'vectorize',
                id,
                imageBytes: buffer,
                params: customParams || {
                    numColors,
                    smoothness,
                    speckSize,
                    tolerance,
                    cornerAngle
                }
            }, [buffer]);
        } catch (err) {
            setError('Failed to read image file.');
            setJobStatus({ running: false, step: 0, total: 8, message: '' });
        }
    }, [numColors, smoothness, speckSize, tolerance, cornerAngle, spawnWorker]);

    const handleCancel = () => {
        jobIdRef.current++;
        setJobStatus({ running: false, step: 0, total: 8, message: '' });
        const w = spawnWorker();
        setRuntimeStatus({ ready: false, loading: true, percent: 5, message: 'Restarting worker...' });
        w.postMessage({ type: 'init' });
    };

    const handleFileSelected = (incoming) => {
        const file = incoming instanceof FileList ? incoming[0] : (Array.isArray(incoming) ? incoming[0] : incoming);
        if (!file) return;

        const nameLower = (file.name || '').toLowerCase();
        const isValidType = ALLOWED_TYPES.includes(file.type) || nameLower.endsWith('.png') || nameLower.endsWith('.jpg') || nameLower.endsWith('.jpeg');
        if (!isValidType) {
            setError('Unsupported file type. Please upload a PNG or JPG image.');
            return;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
            setError(`File is too large (${formatBytes(file.size)}). Maximum allowed size is 15 MB.`);
            return;
        }

        if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        const url = URL.createObjectURL(file);
        setSourceFile(file);
        setSourceUrl(url);
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setError('');
        runVectorize(file);
    };

    const handleLoadSample = async () => {
        try {
            setError('');
            const res = await fetch('/sample.png');
            if (!res.ok) throw new Error('Sample image not found.');
            const blob = await res.blob();
            const file = new File([blob], 'sample.png', { type: 'image/png' });
            handleFileSelected(file);
        } catch (err) {
            setError('Could not load sample.png.');
        }
    };

    /* ── Palette Editor Actions ── */
    const handleRecolor = (id, newHex) => {
        setLayers(prev => prev.map(l => l.id === id ? { ...l, hex: newHex } : l));
    };

    const handleRemoveColor = (id) => {
        setLayers(prev => prev.map(l => l.id === id ? { ...l, removed: !l.removed } : l));
        if (mergeSourceId === id) setMergeSourceId(null);
    };

    const handleMergeInto = (targetId) => {
        if (!mergeSourceId || mergeSourceId === targetId) {
            setMergeSourceId(null);
            return;
        }
        const targetLayer = layers.find(l => l.id === targetId);
        if (!targetLayer) return;

        setLayers(prev => prev.map(l =>
            l.id === mergeSourceId ? { ...l, hex: targetLayer.hex } : l
        ));
        setMergeSourceId(null);
    };

    const handleResetPalette = () => {
        setLayers(originalLayers);
        setMergeSourceId(null);
    };

    const handleDownloadSvg = () => {
        if (!svgOutput) return;
        const blob = new Blob([svgOutput], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const baseName = sourceFile?.name ? sourceFile.name.replace(/\.[^.]+$/, '') : 'vector';
        const link = document.createElement('a');
        link.href = url;
        link.download = `${baseName}.svg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
    };

    /* ── Synced Zoom & Pan Handlers ── */
    useEffect(() => {
        const onWheelNative = (e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 1.15 : 0.87;
            setZoom(z => Math.min(8, Math.max(0.25, Number((z * delta).toFixed(2)))));
        };
        const el1 = originalPaneRef.current;
        const el2 = svgPaneRef.current;
        if (el1) el1.addEventListener('wheel', onWheelNative, { passive: false });
        if (el2) el2.addEventListener('wheel', onWheelNative, { passive: false });
        return () => {
            if (el1) el1.removeEventListener('wheel', onWheelNative);
            if (el2) el2.removeEventListener('wheel', onWheelNative);
        };
    }, [sourceUrl]);

    const handlePointerDown = (e) => {
        isPanningRef.current = true;
        panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e) => {
        if (!isPanningRef.current) return;
        setPan({
            x: e.clientX - panStartRef.current.x,
            y: e.clientY - panStartRef.current.y
        });
    };

    const handlePointerUp = () => {
        isPanningRef.current = false;
    };

    const checkerboardStyle = {
        backgroundImage:
            'linear-gradient(45deg, #e7e5e4 25%, transparent 25%), ' +
            'linear-gradient(-45deg, #e7e5e4 25%, transparent 25%), ' +
            'linear-gradient(45deg, transparent 75%, #e7e5e4 75%), ' +
            'linear-gradient(-45deg, transparent 75%, #e7e5e4 75%)',
        backgroundSize: '16px 16px',
        backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
        backgroundColor: '#f5f5f4'
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            {/* Compact Header */}
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <Shapes size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>Image to SVG</h1>
                        <p>Convert PNG or JPG into clean, flat-color vector SVGs — 100% private in your browser</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleLoadSample}
                        disabled={jobStatus.running}
                        className="px-3 py-1.5 bg-sage-50 hover:bg-sage-100 text-sage-700 border border-sage-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                        <Sparkles size={13} />
                        <span>Try sample.png</span>
                    </button>
                    <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                        <ShieldCheck size={14} className="text-emerald-600" />
                        <span>Local Pyodide • Zero Uploads</span>
                    </div>
                </div>
            </div>

            {/* First-visit Runtime Loading or Active Progress Banner */}
            {(runtimeStatus.loading || jobStatus.running) && (
                <div className="mb-3 p-3 bg-sage-50 border border-sage-200 rounded-xl flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs font-bold text-sage-900 mb-1">
                            <span className="flex items-center gap-2 truncate">
                                <Loader2 size={14} className="animate-spin text-sage-600 shrink-0" />
                                {jobStatus.running
                                    ? `Step ${jobStatus.step}/${jobStatus.total}: ${jobStatus.message}`
                                    : runtimeStatus.message}
                            </span>
                            <span className="shrink-0 ml-2">
                                {jobStatus.running
                                    ? `${Math.round((jobStatus.step / jobStatus.total) * 100)}%`
                                    : `${runtimeStatus.percent}%`}
                            </span>
                        </div>
                        <div className="w-full bg-sage-200 rounded-full h-1.5 overflow-hidden">
                            <div
                                className="bg-sage-600 h-1.5 rounded-full transition-all duration-300"
                                style={{
                                    width: `${jobStatus.running
                                        ? Math.max(8, Math.round((jobStatus.step / jobStatus.total) * 100))
                                        : runtimeStatus.percent}%`
                                }}
                            />
                        </div>
                    </div>
                    {jobStatus.running && (
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="px-3 py-1.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-bold shrink-0 transition-colors"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            )}

            {/* Error Banner */}
            {error && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between text-xs font-semibold text-red-700">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button onClick={() => setError('')} className="p-1 hover:bg-red-100 rounded">
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* Main Grid */}
            <div className="grid lg:grid-cols-[360px_1fr] gap-3 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
                {/* Left Sidebar: Upload, Controls & Palette Editor */}
                <div className="bg-white/70 rounded-2xl border border-stone-100 p-4 flex flex-col gap-4 lg:overflow-y-auto services-scrollbar">
                    {/* Upload */}
                    <div>
                        <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-2 flex items-center gap-1.5">
                            <Upload size={13} /> Upload Image
                        </h3>
                        <DropZone
                            onFileDrop={handleFileSelected}
                            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                            multiple={false}
                            compact={Boolean(sourceFile)}
                            title={sourceFile ? sourceFile.name : 'Click or drop PNG / JPG'}
                            subtitle={sourceFile ? `${formatBytes(sourceFile.size)} • Click to replace` : 'Max 15 MB • Stays on device'}
                        />
                    </div>

                    {/* Controls */}
                    <div className="space-y-3 pt-2 border-t border-stone-100">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 flex items-center gap-1.5">
                                <Sliders size={13} /> Vector Controls
                            </h3>
                            {sourceFile && (
                                <button
                                    type="button"
                                    onClick={() => runVectorize(sourceFile)}
                                    disabled={jobStatus.running}
                                    className="px-2.5 py-1 bg-sage-900 hover:bg-sage-800 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all"
                                >
                                    <RefreshCw size={11} className={jobStatus.running ? 'animate-spin' : ''} />
                                    <span>Re-trace</span>
                                </button>
                            )}
                        </div>

                        {/* Number of Colors */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                                <span>Colors</span>
                                <span className="text-sage-700">{numColors}</span>
                            </div>
                            <input
                                type="range"
                                min="2"
                                max="32"
                                step="1"
                                value={numColors}
                                onChange={(e) => setNumColors(Number(e.target.value))}
                                className="w-full accent-sage-600 cursor-pointer"
                            />
                            <div className="flex justify-between text-[10px] text-stone-400">
                                <span>2 (Minimal)</span>
                                <span>8–16 (Flat)</span>
                                <span>32 (Detailed)</span>
                            </div>
                        </div>

                        {/* Smoothness */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                                <span>Boundary Smoothness</span>
                                <span className="text-sage-700">{smoothness.toFixed(1)}</span>
                            </div>
                            <input
                                type="range"
                                min="0.5"
                                max="5.0"
                                step="0.1"
                                value={smoothness}
                                onChange={(e) => setSmoothness(Number(e.target.value))}
                                className="w-full accent-sage-600 cursor-pointer"
                            />
                        </div>

                        {/* Speck Size */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                                <span>Speck Filter (min px)</span>
                                <span className="text-sage-700">{speckSize} px</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="200"
                                step="5"
                                value={speckSize}
                                onChange={(e) => setSpeckSize(Number(e.target.value))}
                                className="w-full accent-sage-600 cursor-pointer"
                            />
                        </div>

                        {/* Curve Tolerance */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                                <span>Curve Tolerance</span>
                                <span className="text-sage-700">{tolerance.toFixed(1)}</span>
                            </div>
                            <input
                                type="range"
                                min="0.5"
                                max="6.0"
                                step="0.1"
                                value={tolerance}
                                onChange={(e) => setTolerance(Number(e.target.value))}
                                className="w-full accent-sage-600 cursor-pointer"
                            />
                        </div>

                        {/* Corner Sharpness */}
                        <div>
                            <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                                <span>Corner Sharpness</span>
                                <span className="text-sage-700">{cornerSharpness}% ({cornerAngle}°)</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                step="5"
                                value={cornerSharpness}
                                onChange={(e) => setCornerSharpness(Number(e.target.value))}
                                className="w-full accent-sage-600 cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* Palette Editor */}
                    {layers.length > 0 && (
                        <div className="space-y-2.5 pt-2 border-t border-stone-100">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 flex items-center gap-1.5">
                                    <Palette size={13} /> Palette Editor ({activePathCount})
                                </h3>
                                <button
                                    type="button"
                                    onClick={handleResetPalette}
                                    className="text-[11px] font-bold text-stone-500 hover:text-sage-700"
                                >
                                    Reset
                                </button>
                            </div>

                            {mergeSourceId && (
                                <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] font-semibold text-amber-800 flex items-center justify-between">
                                    <span>Select a target swatch to merge into</span>
                                    <button onClick={() => setMergeSourceId(null)} className="underline">Cancel</button>
                                </div>
                            )}

                            <div className="space-y-1.5 max-h-56 overflow-y-auto services-scrollbar pr-1">
                                {layers.map(layer => {
                                    const isMergeSource = mergeSourceId === layer.id;
                                    const isMergeTarget = mergeSourceId && !isMergeSource && !layer.removed;

                                    return (
                                        <div
                                            key={layer.id}
                                            className={`flex items-center justify-between gap-2 p-2 rounded-xl border text-xs transition-all ${
                                                layer.removed
                                                    ? 'bg-stone-50 border-stone-200 opacity-50'
                                                    : isMergeSource
                                                    ? 'bg-amber-50 border-amber-300'
                                                    : 'bg-white border-stone-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <input
                                                    type="color"
                                                    value={layer.hex}
                                                    disabled={layer.removed}
                                                    onChange={(e) => handleRecolor(layer.id, e.target.value)}
                                                    className="w-6 h-6 rounded cursor-pointer border border-stone-300 p-0 bg-transparent shrink-0"
                                                    title="Recolor layer"
                                                />
                                                <div className="min-w-0">
                                                    <div className="font-mono font-bold text-stone-800 text-[11px] uppercase">
                                                        {layer.hex}
                                                    </div>
                                                    <div className="text-[10px] text-stone-400">
                                                        {layer.areaPct}% area
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0">
                                                {isMergeTarget ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleMergeInto(layer.id)}
                                                        className="px-2 py-1 bg-sage-600 text-white rounded-lg text-[10px] font-bold flex items-center gap-1"
                                                    >
                                                        <Check size={11} /> Target
                                                    </button>
                                                ) : (
                                                    <>
                                                        {!layer.removed && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setMergeSourceId(isMergeSource ? null : layer.id)}
                                                                className={`p-1.5 rounded-lg transition-colors ${
                                                                    isMergeSource
                                                                        ? 'bg-amber-200 text-amber-900'
                                                                        : 'text-stone-400 hover:text-sage-700 hover:bg-stone-100'
                                                                }`}
                                                                title="Merge into another color"
                                                            >
                                                                <GitMerge size={13} />
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveColor(layer.id)}
                                                            className={`p-1.5 rounded-lg transition-colors ${
                                                                layer.removed
                                                                    ? 'text-sage-600 hover:bg-sage-50'
                                                                    : 'text-stone-400 hover:text-red-600 hover:bg-red-50'
                                                            }`}
                                                            title={layer.removed ? 'Restore color' : 'Remove color (make transparent)'}
                                                        >
                                                            {layer.removed ? <RotateCcw size={13} /> : <Trash2 size={13} />}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Pane: Side-by-Side Synced Viewer + Stats + Download */}
                <div className="bg-white/70 rounded-2xl border border-stone-100 p-4 flex flex-col min-h-[420px] lg:min-h-0 overflow-hidden">
                    {/* Top Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 mb-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 flex-wrap">
                            {sourceFile && (
                                <span className="px-2.5 py-1 bg-stone-100 rounded-lg">
                                    Input: <strong>{formatBytes(sourceFile.size)}</strong>
                                </span>
                            )}
                            {svgOutput && (
                                <>
                                    <span className="px-2.5 py-1 bg-sage-50 text-sage-800 border border-sage-200 rounded-lg">
                                        SVG: <strong>{formatBytes(svgByteSize)}</strong>
                                    </span>
                                    <span className="px-2.5 py-1 bg-stone-100 rounded-lg">
                                        Paths: <strong>{activePathCount}</strong>
                                    </span>
                                    {resultMeta && (
                                        <span className="px-2.5 py-1 bg-stone-100 rounded-lg">
                                            {resultMeta.width}×{resultMeta.height} ({resultMeta.scale}x trace)
                                        </span>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setZoom(z => Math.max(0.25, Number((z - 0.25).toFixed(2))))}
                                className="p-1.5 bg-stone-100 hover:bg-stone-200 rounded-lg text-stone-700"
                                title="Zoom Out"
                            >
                                <ZoomOut size={15} />
                            </button>
                            <span className="text-xs font-mono font-bold text-stone-700 min-w-[46px] text-center">
                                {Math.round(zoom * 100)}%
                            </span>
                            <button
                                type="button"
                                onClick={() => setZoom(z => Math.min(8, Number((z + 0.25).toFixed(2))))}
                                className="p-1.5 bg-stone-100 hover:bg-stone-200 rounded-lg text-stone-700"
                                title="Zoom In"
                            >
                                <ZoomIn size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                                className="p-1.5 bg-stone-100 hover:bg-stone-200 rounded-lg text-stone-700"
                                title="Reset View"
                            >
                                <RotateCcw size={15} />
                            </button>

                            <button
                                type="button"
                                onClick={handleDownloadSvg}
                                disabled={!svgOutput}
                                className="ml-1 px-3.5 py-1.5 bg-sage-900 hover:bg-sage-800 disabled:opacity-40 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
                            >
                                <Download size={14} />
                                <span>Download SVG</span>
                            </button>
                        </div>
                    </div>

                    {/* Side-by-side Synced Panes */}
                    {!sourceUrl ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-stone-400">
                            <Shapes size={44} className="stroke-1 mb-3 text-stone-300" />
                            <p className="text-sm font-bold text-stone-600">No image loaded yet</p>
                            <p className="text-xs text-stone-400 max-w-sm mt-1">
                                Upload a PNG or JPG on the left (or click <strong>Try sample.png</strong>) to vectorize it locally in your browser.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-h-0">
                            {/* Original Pane */}
                            <div className="flex flex-col min-h-[220px] border border-stone-200 rounded-xl overflow-hidden bg-stone-50">
                                <div className="px-3 py-1.5 bg-white border-b border-stone-200 text-[11px] font-bold text-stone-600 flex justify-between">
                                    <span>Original Raster</span>
                                    <span className="text-stone-400">Drag to pan • Scroll to zoom</span>
                                </div>
                                <div
                                    ref={originalPaneRef}
                                    onPointerDown={handlePointerDown}
                                    onPointerMove={handlePointerMove}
                                    onPointerUp={handlePointerUp}
                                    onPointerCancel={handlePointerUp}
                                    style={checkerboardStyle}
                                    className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center touch-none select-none"
                                >
                                    <img
                                        src={sourceUrl}
                                        alt="Original raster"
                                        draggable={false}
                                        style={{
                                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                            transformOrigin: 'center center'
                                        }}
                                        className="max-w-[85%] max-h-[85%] object-contain pointer-events-none"
                                    />
                                </div>
                            </div>

                            {/* Vector SVG Pane */}
                            <div className="flex flex-col min-h-[220px] border border-stone-200 rounded-xl overflow-hidden bg-stone-50">
                                <div className="px-3 py-1.5 bg-white border-b border-stone-200 text-[11px] font-bold text-sage-800 flex justify-between">
                                    <span>Vector SVG Output</span>
                                    <span className="text-stone-400">Synced view</span>
                                </div>
                                <div
                                    ref={svgPaneRef}
                                    onPointerDown={handlePointerDown}
                                    onPointerMove={handlePointerMove}
                                    onPointerUp={handlePointerUp}
                                    onPointerCancel={handlePointerUp}
                                    style={checkerboardStyle}
                                    className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center touch-none select-none"
                                >
                                    {svgOutput ? (
                                        <div
                                            style={{
                                                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                                transformOrigin: 'center center'
                                            }}
                                            className="w-[85%] h-[85%] flex items-center justify-center pointer-events-none [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:h-auto"
                                            dangerouslySetInnerHTML={{ __html: svgOutput }}
                                        />
                                    ) : (
                                        <div className="text-xs text-stone-400 font-semibold flex items-center gap-2">
                                            {jobStatus.running ? (
                                                <>
                                                    <Loader2 size={16} className="animate-spin text-sage-600" />
                                                    <span>Vectorizing...</span>
                                                </>
                                            ) : (
                                                <span>Click Re-trace to generate SVG</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
