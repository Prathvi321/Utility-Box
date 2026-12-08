import React, { useState } from 'react';
import exifr from 'exifr';
import { Camera, AlertCircle, MapPin } from 'lucide-react';
import DropZone from '../components/DropZone';

export default function ExifReader() {
    const [fileName, setFileName] = useState('');
    const [metadata, setMetadata] = useState(null);
    const [error, setError] = useState('');

    const inspectFile = async (incoming) => {
        const file = incoming instanceof FileList ? incoming[0] : incoming;
        if (!file) return;
        setFileName(file.name);
        setError('');
        setMetadata(null);

        try {
            const data = await exifr.parse(file, { tiff: true, exif: true, gps: true });
            if (!data || Object.keys(data).length === 0) {
                setError('No EXIF or GPS metadata found in this image.');
                return;
            }
            setMetadata(data);
        } catch (err) {
            setError(err?.message || 'Failed to parse EXIF metadata.');
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Camera size={22} />
                </div>
                <div className="min-w-0">
                    <h1>EXIF &amp; Metadata Reader</h1>
                    <p>Inspect camera settings, timestamps, and GPS tags from photos privately in your browser</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-[360px_1fr] gap-4 flex-1 min-h-0">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 space-y-3">
                    <DropZone onFileDrop={inspectFile} accept="image/*" multiple={false} title={fileName || 'Drop a photo'} subtitle="JPG, TIFF, HEIC, PNG • Parsed locally" />
                    {error && (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-800 flex items-center gap-2">
                            <AlertCircle size={15} /> <span>{error}</span>
                        </div>
                    )}
                    {metadata?.latitude !== undefined && metadata?.longitude !== undefined && (
                        <div className="p-3 bg-sage-50 border border-sage-200 rounded-xl text-xs space-y-1">
                            <div className="font-bold text-sage-800 flex items-center gap-1"><MapPin size={13} /> GPS Coordinates Found</div>
                            <div className="font-mono text-stone-700">{metadata.latitude.toFixed(6)}, {metadata.longitude.toFixed(6)}</div>
                        </div>
                    )}
                </div>

                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 overflow-y-auto services-scrollbar">
                    {!metadata ? (
                        <p className="text-xs text-stone-400">Upload a photo to inspect its EXIF tags.</p>
                    ) : (
                        <div className="grid sm:grid-cols-2 gap-2">
                            {Object.entries(metadata).map(([k, v]) => (
                                <div key={k} className="p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs flex justify-between gap-2">
                                    <span className="font-bold text-stone-600 truncate">{k}</span>
                                    <span className="font-mono text-stone-800 truncate max-w-[180px]">{v instanceof Date ? v.toISOString() : String(v)}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
