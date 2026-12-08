import React, { useState } from 'react';
import Tesseract from 'tesseract.js';
import { ScanText, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import DropZone from '../components/DropZone';

export default function OcrExtractor() {
    const [imageUrl, setImageUrl] = useState('');
    const [lang, setLang] = useState('eng');
    const [progress, setProgress] = useState(0);
    const [loading, setLoading] = useState(false);
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    const runOcr = async (file) => {
        const f = file instanceof FileList ? file[0] : file;
        if (!f) return;
        setError('');
        setText('');
        setLoading(true);
        setProgress(0);
        if (imageUrl) URL.revokeObjectURL(imageUrl);
        const url = URL.createObjectURL(f);
        setImageUrl(url);

        try {
            const res = await Tesseract.recognize(f, lang, {
                logger: (m) => {
                    if (m.status === 'recognizing text') {
                        setProgress(Math.round((m.progress || 0) * 100));
                    }
                }
            });
            setText(res?.data?.text || '');
        } catch (err) {
            setError(err?.message || 'OCR extraction failed.');
        } finally {
            setLoading(false);
        }
    };

    const copyText = () => {
        if (!text) return;
        navigator.clipboard?.writeText(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <ScanText size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>OCR Text Extractor</h1>
                        <p>Extract text from images and screenshots 100% locally in your browser using Tesseract.js</p>
                    </div>
                </div>
                <select value={lang} onChange={(e) => setLang(e.target.value)} className="px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-bold">
                    <option value="eng">English (eng)</option>
                    <option value="spa">Spanish (spa)</option>
                    <option value="fra">French (fra)</option>
                    <option value="deu">German (deu)</option>
                    <option value="hin">Hindi (hin)</option>
                </select>
            </div>

            {error && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                    <AlertCircle size={16} /> <span>{error}</span>
                </div>
            )}

            <div className="grid lg:grid-cols-[380px_1fr] gap-4 flex-1 min-h-0">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col gap-3">
                    <DropZone onFileDrop={runOcr} accept="image/*" multiple={false} compact={Boolean(imageUrl)} title="Drop image or screenshot" subtitle="PNG, JPG, WebP • Runs locally" />
                    {imageUrl && (
                        <div className="flex-1 bg-stone-50 border border-stone-200 rounded-xl p-2 flex items-center justify-center overflow-hidden">
                            <img src={imageUrl} alt="OCR source" className="max-w-full max-h-64 object-contain" />
                        </div>
                    )}
                </div>

                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                            {loading ? `Recognizing text... ${progress}%` : 'Extracted Text'}
                        </span>
                        <button type="button" onClick={copyText} disabled={!text} className="px-3 py-1.5 bg-sage-900 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                            {copied ? <Check size={13} /> : <Copy size={13} />}
                            <span>{copied ? 'Copied' : 'Copy Text'}</span>
                        </button>
                    </div>
                    {loading ? (
                        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-stone-500">
                            <Loader2 size={24} className="animate-spin text-sage-600" />
                            <span>Processing locally ({progress}%)...</span>
                        </div>
                    ) : (
                        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Extracted text will appear here..." className="flex-1 w-full p-4 bg-stone-50 border border-stone-200 rounded-xl text-sm font-mono resize-none focus:outline-none" />
                    )}
                </div>
            </div>
        </div>
    );
}
