import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { ScanBarcode, Camera, CameraOff, Copy, Check, AlertCircle } from 'lucide-react';
import DropZone from '../components/DropZone';

export default function BarcodeScanner() {
    const [decoded, setDecoded] = useState('');
    const [scanningCam, setScanningCam] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const scannerRef = useRef(null);

    const stopCamera = async () => {
        if (scannerRef.current) {
            try {
                await scannerRef.current.stop();
                await scannerRef.current.clear();
            } catch {
                // ignore
            }
            scannerRef.current = null;
        }
        setScanningCam(false);
    };

    useEffect(() => {
        return () => { stopCamera(); };
    }, []);

    const scanImageFile = async (incoming) => {
        const file = incoming instanceof FileList ? incoming[0] : incoming;
        if (!file) return;
        await stopCamera();
        setError('');
        setDecoded('');

        try {
            const scanner = new Html5Qrcode('qr-file-reader-hidden');
            const result = await scanner.scanFile(file, true);
            setDecoded(result);
            scanner.clear();
        } catch {
            setError('No QR code or barcode could be detected in this image.');
        }
    };

    const startCamera = async () => {
        setError('');
        setDecoded('');
        try {
            const scanner = new Html5Qrcode('qr-cam-reader');
            scannerRef.current = scanner;
            setScanningCam(true);
            await scanner.start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 240, height: 240 } },
                (text) => {
                    setDecoded(text);
                    stopCamera();
                },
                () => {}
            );
        } catch (err) {
            setScanningCam(false);
            setError(err?.message || 'Camera access denied or unavailable.');
        }
    };

    const copyDecoded = () => {
        if (!decoded) return;
        navigator.clipboard?.writeText(decoded).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <ScanBarcode size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>Barcode &amp; QR Scanner</h1>
                        <p>Decode QR codes and barcodes from uploaded images or your webcam — 100% locally</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={scanningCam ? stopCamera : startCamera}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                        scanningCam ? 'bg-red-600 text-white' : 'bg-sage-900 text-white'
                    }`}
                >
                    {scanningCam ? <CameraOff size={14} /> : <Camera size={14} />}
                    <span>{scanningCam ? 'Stop Camera' : 'Scan with Webcam'}</span>
                </button>
            </div>

            {error && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                    <AlertCircle size={16} /> <span>{error}</span>
                </div>
            )}

            <div className="grid lg:grid-cols-2 gap-4 flex-1 min-h-0">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col gap-3">
                    <DropZone onFileDrop={scanImageFile} accept="image/*" multiple={false} title="Drop QR or Barcode image" subtitle="Decodes locally via html5-qrcode" />
                    <div id="qr-cam-reader" className={`rounded-xl overflow-hidden ${scanningCam ? 'block' : 'hidden'}`} />
                    <div id="qr-file-reader-hidden" className="hidden" />
                </div>

                <div className="bg-white/80 border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div>
                        <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Decoded Result</h3>
                        <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl min-h-[160px] text-sm font-mono text-stone-800 break-all">
                            {decoded || 'Scan a QR code or barcode to view its decoded content here.'}
                        </div>
                    </div>
                    {decoded && (
                        <button type="button" onClick={copyDecoded} className="w-full py-2.5 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                            <span>{copied ? 'Copied' : 'Copy Decoded Text'}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
