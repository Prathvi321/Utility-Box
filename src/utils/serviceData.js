import {
    FileStack,
    Images,
    QrCode,
    Minimize2,
    Mic,
    Pipette,
    Stamp,
    RefreshCw,
    FileText,
    MessageCircle,
    Eraser,
    Receipt,
    Video,
    Database,
    Globe,
    Binary,
    Link2,
    Fingerprint,
    Table2,
    ShieldCheck,
    FileCode,
    FileCheck2,
    Shapes
} from 'lucide-react';

export const services = [
    {
        id: 'pdf-merger',
        title: 'PDF Merger',
        description: 'Combine multiple PDF files into one',
        icon: FileStack,
        color: 'indigo',
        keywords: ['pdf', 'merge', 'combine', 'join', 'unite', 'document', 'file']
    },
    {
        id: 'pdf-to-images',
        title: 'PDF to Images',
        description: 'Convert PDF pages to ZIP file of images',
        icon: Images,
        color: 'green',
        keywords: ['pdf', 'convert', 'image', 'jpg', 'png', 'extract', 'pages', 'zip']
    },
    {
        id: 'qr-generator',
        title: 'QR Code Generator',
        description: 'Generate QR codes for text, URLs, and more',
        icon: QrCode,
        color: 'purple',
        keywords: ['qr', 'code', 'generate', 'barcode', 'url', 'text', 'scan']
    },
    {
        id: 'image-compressor',
        title: 'Image Compressor',
        description: 'Reduce image file sizes without quality loss',
        icon: Minimize2,
        color: 'blue',
        keywords: ['image', 'compress', 'reduce', 'size', 'optimize', 'jpg', 'png', 'quality']
    },
    {
        id: 'text-to-speech',
        title: 'Text to Speech',
        description: 'Convert text into audio files',
        icon: Mic,
        color: 'red',
        requiresInternet: true,
        keywords: ['text', 'speech', 'audio', 'voice', 'sound', 'read', 'tts', 'convert']
    },
    {
        id: 'color-picker',
        title: 'Color Picker',
        description: 'Pick colors from images and get hex codes',
        icon: Pipette,
        color: 'pink',
        keywords: ['color', 'pick', 'hex', 'rgb', 'palette', 'image', 'eyedropper']
    },
    {
        id: 'watermark-adder',
        title: 'Watermark Adder',
        description: 'Add custom watermarks to your images',
        icon: Stamp,
        color: 'cyan',
        keywords: ['watermark', 'image', 'logo', 'brand', 'overlay', 'protect', 'add']
    },
    {
        id: 'image-converter',
        title: 'Image Converter',
        description: 'Convert images between different formats',
        icon: RefreshCw,
        color: 'teal',
        keywords: ['image', 'convert', 'format', 'jpg', 'png', 'webp', 'ico', 'change']
    },
    {
        id: 'image-to-pdf',
        title: 'Image to PDF',
        description: 'Convert multiple images into a single PDF',
        icon: FileText,
        color: 'amber',
        keywords: ['image', 'pdf', 'convert', 'combine', 'merge', 'document', 'multiple']
    },
    {
        id: 'whatsapp-generator',
        title: 'WhatsApp Generator',
        description: 'Generate WhatsApp links and QR codes',
        icon: MessageCircle,
        color: 'green',
        keywords: ['whatsapp', 'link', 'qr', 'code', 'message', 'chat', 'wa.me', 'pretyped']
    },
    {
        id: 'remove-background',
        title: 'Remove Background',
        description: 'Remove image backgrounds automatically with AI',
        icon: Eraser,
        color: 'orange',
        requiresInternet: true,
        keywords: ['background', 'remove', 'ai', 'transparent', 'eraser', 'clear', 'cutout']
    },
    {
        id: 'invoice-generator',
        title: 'Invoice Generator',
        description: 'Generate professional GST invoices instantly',
        icon: Receipt,
        color: 'indigo',
        keywords: ['invoice', 'gst', 'bill', 'receipt', 'generator', 'tax', 'business']
    },
    {
        id: 'framesnap',
        title: 'FrameSnap',
        description: 'Extract high-quality frames from any video instantly.',
        icon: Video,
        color: 'indigo',
        keywords: ['video', 'frame', 'extract', 'snapshot', 'images', 'mp4', 'framesnap']
    },
    {
        id: 'database-converter',
        title: 'Database Converter',
        description: 'Convert SQL ↔ JSON instantly in your browser.',
        icon: Database,
        color: 'blue',
        keywords: ['database', 'sql', 'json', 'convert', 'data', 'bridge']
    },
    {
        id: 'base64-converter',
        title: 'Base64 Encoder/Decoder',
        description: 'Encode and decode text or file contents locally in your browser.',
        icon: Binary,
        color: 'blue',
        keywords: ['base64', 'encode', 'decode', 'text', 'file', 'binary', 'converter']
    },
    {
        id: 'url-encoder',
        title: 'URL Encoder/Decoder',
        description: 'Encode and decode URLs, query strings, and URL components.',
        icon: Link2,
        color: 'purple',
        keywords: ['url', 'encode', 'decode', 'uri', 'query', 'percent', 'component']
    },
    {
        id: 'hash-generator',
        title: 'Hash Generator',
        description: 'Generate secure SHA hashes from text in your browser.',
        icon: Fingerprint,
        color: 'amber',
        keywords: ['hash', 'sha', 'sha-256', 'sha-1', 'checksum', 'crypto', 'digest']
    },
    {
        id: 'csv-json-converter',
        title: 'CSV to JSON Converter',
        description: 'Convert CSV data into JSON and JSON arrays back into CSV.',
        icon: Table2,
        color: 'green',
        keywords: ['csv', 'json', 'convert', 'spreadsheet', 'table', 'data', 'export']
    },
    {
        id: 'dns-tracker',
        title: 'DNS Tracker',
        description: 'Track and verify DNS records globally.',
        icon: Globe,
        color: 'blue',
        requiresInternet: true,
        keywords: ['dns', 'domain', 'tracker', 'records', 'whois', 'lookup', 'security']
    },
    {
        id: 'ai-purger',
        title: 'AI Media Purger',
        description: 'Strip AI footprints, prompt trails, device parameters, and EXIF coordinates from images and videos.',
        icon: ShieldCheck,
        color: 'forest',
        keywords: ['metadata', 'exif', 'strip', 'clean', 'ai', 'privacy', 'coordinates', 'gps', 'remove', 'purger']
    },
    {
        id: 'markdown-to-pdf',
        title: 'Markdown to PDF',
        description: 'Convert Markdown files into print-ready PDFs with cover page, table of contents, and syntax-highlighted code.',
        icon: FileCode,
        color: 'sage',
        keywords: ['markdown', 'pdf', 'convert', 'document', 'export', 'print', 'md', 'code', 'toc', 'cover']
    },
    {
        id: 'document-to-pdf',
        title: 'Document to PDF',
        description: 'Convert Word (.docx), PowerPoint (.pptx), Excel (.xlsx, .csv), and Text files to PDF',
        icon: FileCheck2,
        color: 'sage',
        keywords: ['document', 'word', 'docx', 'powerpoint', 'pptx', 'excel', 'xlsx', 'xls', 'csv', 'txt', 'convert', 'pdf', 'slides', 'sheets', 'doc2pdf']
    },
    {
        id: 'image-to-svg',
        title: 'Image to SVG',
        description: 'Convert PNG or JPG into clean, flat-color vector SVGs locally in your browser',
        icon: Shapes,
        color: 'sage',
        keywords: ['svg', 'vector', 'vectorize', 'trace', 'png', 'jpg', 'convert', 'flat', 'bezier', 'path', 'logo']
    }
];
