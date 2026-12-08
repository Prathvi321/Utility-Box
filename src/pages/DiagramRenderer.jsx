import React, { useState } from 'react';
import { Workflow, Play, Download, Loader2, AlertCircle } from 'lucide-react';

const SAMPLES = {
    mermaid: `flowchart LR\n  A[Upload File] --> B{Process Locally}\n  B --> C[Export SVG]\n  B --> D[Export PDF]`,
    graphviz: `digraph G {\n  rankdir=LR;\n  User -> Browser -> WASM -> Output;\n}`,
    plantuml: `@startuml\nUser -> UtilityBox : Request\nUtilityBox --> User : Instant Result\n@enduml`,
    d2: `user -> app: Upload\napp -> wasm: Process\nwasm -> user: Result`
};

export default function DiagramRenderer() {
    const [diagramType, setDiagramType] = useState('mermaid');
    const [source, setSource] = useState(SAMPLES.mermaid);
    const [svgCode, setSvgCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const renderDiagram = async () => {
        if (!source.trim()) return;
        setLoading(true);
        setError('');
        try {
            const res = await fetch(`https://kroki.io/${diagramType}/svg`, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain' },
                body: source
            });
            if (!res.ok) throw new Error(await res.text() || `Kroki error (${res.status})`);
            setSvgCode(await res.text());
        } catch (err) {
            setError(err?.message || 'Failed to render diagram.');
        } finally {
            setLoading(false);
        }
    };

    const downloadSvg = () => {
        if (!svgCode) return;
        const blob = new Blob([svgCode], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `diagram-${diagramType}.svg`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <Workflow size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>Kroki Diagram Renderer</h1>
                        <p>Render Mermaid, PlantUML, Graphviz, and D2 diagrams into crisp SVGs via Kroki.io</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <select value={diagramType} onChange={(e) => { setDiagramType(e.target.value); setSource(SAMPLES[e.target.value] || ''); }} className="px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-bold">
                        <option value="mermaid">Mermaid</option>
                        <option value="graphviz">Graphviz (DOT)</option>
                        <option value="plantuml">PlantUML</option>
                        <option value="d2">D2</option>
                    </select>
                    <button type="button" onClick={renderDiagram} disabled={loading} className="px-4 py-1.5 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                        {loading ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                        <span>Render SVG</span>
                    </button>
                    {svgCode && (
                        <button type="button" onClick={downloadSvg} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                            <Download size={13} /> SVG
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                    <AlertCircle size={16} /> <span>{error}</span>
                </div>
            )}

            <div className="grid lg:grid-cols-2 gap-3 flex-1 min-h-0">
                <textarea value={source} onChange={(e) => setSource(e.target.value)} className="w-full h-full min-h-[260px] p-4 bg-white border border-stone-200 rounded-2xl text-xs font-mono focus:outline-none focus:border-sage-500 resize-none" />
                <div className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center justify-center overflow-auto">
                    {svgCode ? (
                        <div className="max-w-full max-h-full [&>svg]:max-w-full [&>svg]:h-auto" dangerouslySetInnerHTML={{ __html: svgCode }} />
                    ) : (
                        <p className="text-xs text-stone-400 font-semibold">Click Render SVG to preview diagram</p>
                    )}
                </div>
            </div>
        </div>
    );
}
