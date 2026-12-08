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
    Shapes,
    Cpu,
    GitBranch,
    Network,
    CloudSun,
    Package,
    Award,
    BarChart3,
    Shield,
    Terminal,
    Boxes,
    Coins,
    UserCircle2,
    Workflow,
    ScanText,
    ScanBarcode,
    Clock,
    TableProperties,
    Contrast,
    Camera,
    MapPin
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
    },
    {
        id: 'openrouter-models',
        title: 'AI Model Explorer',
        description: 'View models available on any API key (OpenRouter, Gemini, Groq, Hugging Face, OpenAI, Mistral & more)',
        icon: Cpu,
        color: 'sage',
        requiresInternet: true,
        keywords: ['openrouter', 'gemini', 'groq', 'huggingface', 'openai', 'mistral', 'ai', 'models', 'free', 'llm', 'api', 'key']
    },
    {
        id: 'github-explorer',
        title: 'GitHub Explorer',
        description: 'Inspect GitHub user profiles, repo stats, release histories, and public gists without authentication',
        icon: GitBranch,
        color: 'sage',
        requiresInternet: true,
        keywords: ['github', 'repo', 'repository', 'profile', 'releases', 'gists', 'stars', 'forks', 'git', 'open source']
    },
    {
        id: 'ip-lookup',
        title: 'IP & Network Lookup',
        description: 'Check your public IP via ipify and inspect geolocation, ISP, ASN, and network diagnostics',
        icon: Network,
        color: 'sage',
        requiresInternet: true,
        keywords: ['ip', 'my ip', 'ipify', 'ipinfo', 'network', 'isp', 'asn', 'geolocation', 'location', 'diagnostic']
    },
    {
        id: 'weather-forecast',
        title: 'Weather & Geocoding',
        description: 'Live weather, coordinates, and 7-day forecast for any city or 6-digit Indian PIN code via Open-Meteo & Postal PIN Code API',
        icon: CloudSun,
        color: 'sage',
        requiresInternet: true,
        keywords: ['weather', 'forecast', 'temperature', 'climate', 'rain', 'wind', 'geocoding', 'open-meteo', 'city', 'pincode', 'postal']
    },
    {
        id: 'cdn-lookup',
        title: 'CDN & Package Lookup',
        description: 'Search npm packages via jsDelivr and cdnjs libraries to inspect versions and copy CDN links',
        icon: Package,
        color: 'sage',
        requiresInternet: true,
        keywords: ['cdn', 'cdnjs', 'jsdelivr', 'npm', 'package', 'library', 'version', 'script', 'esm', 'javascript']
    },
    {
        id: 'badge-generator',
        title: 'Shields Badge Maker',
        description: 'Generate dynamic SVG status badges for READMEs and docs via Shields.io',
        icon: Award,
        color: 'sage',
        requiresInternet: true,
        keywords: ['badge', 'shields', 'shields.io', 'readme', 'svg', 'status', 'markdown', 'label', 'github']
    },
    {
        id: 'quickchart-studio',
        title: 'QuickChart & QR Studio',
        description: 'Generate Chart.js charts (QuickChart) and QR codes (QRServer) via shareable URL parameters',
        icon: BarChart3,
        color: 'sage',
        requiresInternet: true,
        keywords: ['chart', 'quickchart', 'chart.js', 'bar', 'line', 'pie', 'qrserver', 'qr', 'graph', 'plot', 'url']
    },
    {
        id: 'ssl-lookup',
        title: 'SSL & Subdomain Lookup',
        description: 'Query crt.sh Certificate Transparency logs for SSL certificate history and subdomains',
        icon: Shield,
        color: 'sage',
        requiresInternet: true,
        keywords: ['ssl', 'tls', 'certificate', 'crt.sh', 'subdomain', 'domain', 'https', 'security', 'transparency']
    },
    {
        id: 'http-tester',
        title: 'HTTP Request Tester',
        description: 'Test HTTP headers, payloads, and REST methods via HTTPBin & Postman Echo',
        icon: Terminal,
        color: 'sage',
        requiresInternet: true,
        keywords: ['http', 'httpbin', 'postman', 'api', 'rest', 'headers', 'get', 'post', 'debug', 'payload']
    },
    {
        id: 'package-inspector',
        title: 'Package Inspector',
        description: 'Fetch npm quality scores (npms.io) and PyPI package dependencies & release metadata',
        icon: Boxes,
        color: 'sage',
        requiresInternet: true,
        keywords: ['npm', 'npms', 'pypi', 'python', 'package', 'dependencies', 'score', 'metadata', 'inspector']
    },
    {
        id: 'currency-crypto',
        title: 'Currency & Crypto Rates',
        description: 'Live fiat exchange rates (Frankfurter) and crypto prices (CoinGecko)',
        icon: Coins,
        color: 'sage',
        requiresInternet: true,
        keywords: ['currency', 'exchange', 'rate', 'forex', 'usd', 'inr', 'eur', 'crypto', 'bitcoin', 'coingecko', 'frankfurter']
    },
    {
        id: 'avatar-generator',
        title: 'DiceBear Avatar Studio',
        description: 'Generate deterministic SVG avatars from any seed string via DiceBear URLs',
        icon: UserCircle2,
        color: 'sage',
        requiresInternet: true,
        keywords: ['avatar', 'dicebear', 'svg', 'profile', 'mock', 'seed', 'icon', 'generator']
    },
    {
        id: 'diagram-renderer',
        title: 'Kroki Diagram Renderer',
        description: 'Render Mermaid, PlantUML, Graphviz, and D2 diagrams into crisp SVGs via Kroki.io',
        icon: Workflow,
        color: 'sage',
        requiresInternet: true,
        keywords: ['diagram', 'mermaid', 'plantuml', 'graphviz', 'd2', 'kroki', 'flowchart', 'svg', 'uml']
    },
    {
        id: 'sqlite-studio',
        title: 'SQLite Browser Studio',
        description: 'Run SQLite in WebAssembly to query CSVs, inspect .db files, and run SQL locally',
        icon: Database,
        color: 'sage',
        keywords: ['sqlite', 'sql', 'db', 'database', 'csv', 'query', 'wasm', 'sql.js', 'table']
    },
    {
        id: 'ocr-extractor',
        title: 'OCR Text Extractor',
        description: 'Extract text from images and screenshots 100% locally using Tesseract.js',
        icon: ScanText,
        color: 'sage',
        keywords: ['ocr', 'text', 'extract', 'tesseract', 'image', 'screenshot', 'scan', 'recognize']
    },
    {
        id: 'barcode-scanner',
        title: 'Barcode & QR Scanner',
        description: 'Decode QR codes and barcodes from images or webcams locally in your browser',
        icon: ScanBarcode,
        color: 'sage',
        keywords: ['qr', 'barcode', 'scanner', 'decode', 'webcam', 'camera', 'read', 'scan']
    },
    {
        id: 'cron-parser',
        title: 'Cron Expression Parser',
        description: 'Translate cron strings into plain English and preview upcoming run timestamps',
        icon: Clock,
        color: 'sage',
        keywords: ['cron', 'schedule', 'crontab', 'parser', 'time', 'interval', 'next run']
    },
    {
        id: 'fake-data',
        title: 'Fake Data Generator',
        description: 'Generate realistic mock JSON, SQL inserts, and CSV datasets in the browser',
        icon: TableProperties,
        color: 'sage',
        keywords: ['fake', 'mock', 'faker', 'data', 'json', 'sql', 'csv', 'seed', 'test', 'generator']
    },
    {
        id: 'color-contrast',
        title: 'Color & WCAG Contrast',
        description: 'Convert HEX/RGB/HSL/OKLCH values and check WCAG AA/AAA contrast ratios',
        icon: Contrast,
        color: 'sage',
        keywords: ['color', 'contrast', 'wcag', 'accessibility', 'oklch', 'hsl', 'rgb', 'hex', 'a11y']
    },
    {
        id: 'exif-reader',
        title: 'EXIF & Metadata Reader',
        description: 'Inspect camera metadata, lens settings, and GPS tags from photos privately',
        icon: Camera,
        color: 'sage',
        keywords: ['exif', 'metadata', 'gps', 'camera', 'photo', 'inspect', 'tags', 'exifr']
    },
    {
        id: 'pincode-lookup',
        title: 'Postal PIN Code Lookup',
        description: 'Search Indian PIN codes or Post Office branch names with structured details and raw JSON viewer',
        icon: MapPin,
        color: 'sage',
        requiresInternet: true,
        keywords: ['pincode', 'pin', 'postal', 'post office', 'india', 'branch', 'district', 'state', 'zip', 'lookup']
    }
];
