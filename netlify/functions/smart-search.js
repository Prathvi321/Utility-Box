import https from 'https';

// Simplified list of services for the prompt to keep token count low and execution fast
const servicesMetadata = [
    { id: 'pdf-merger', title: 'PDF Merger', description: 'Combine multiple PDF files into one', keywords: ['pdf', 'merge', 'combine', 'join', 'document'] },
    { id: 'pdf-to-images', title: 'PDF to Images', description: 'Convert PDF pages to ZIP file of images', keywords: ['pdf', 'convert', 'image', 'jpg', 'png', 'extract'] },
    { id: 'qr-generator', title: 'QR Code Generator', description: 'Generate QR codes for text, URLs, and more', keywords: ['qr', 'code', 'generate', 'barcode', 'url', 'scan'] },
    { id: 'image-compressor', title: 'Image Compressor', description: 'Reduce image file sizes without quality loss', keywords: ['image', 'compress', 'reduce', 'size', 'optimize'] },
    { id: 'text-to-speech', title: 'Text to Speech', description: 'Convert text into audio files', keywords: ['text', 'speech', 'audio', 'voice', 'sound', 'tts'] },
    { id: 'color-picker', title: 'Color Picker', description: 'Pick colors from images and get hex codes', keywords: ['color', 'pick', 'hex', 'rgb', 'palette', 'eyedropper'] },
    { id: 'watermark-adder', title: 'Watermark Adder', description: 'Add custom watermarks to your images', keywords: ['watermark', 'image', 'logo', 'brand', 'overlay'] },
    { id: 'image-converter', title: 'Image Converter', description: 'Convert images between different formats', keywords: ['image', 'convert', 'format', 'jpg', 'png', 'webp', 'ico'] },
    { id: 'image-to-pdf', title: 'Image to PDF', description: 'Convert multiple images into a single PDF', keywords: ['image', 'pdf', 'convert', 'combine', 'merge'] },
    { id: 'whatsapp-generator', title: 'WhatsApp Generator', description: 'Generate WhatsApp links and QR codes', keywords: ['whatsapp', 'link', 'qr', 'code', 'message', 'chat'] },
    { id: 'remove-background', title: 'Remove Background', description: 'Remove image backgrounds automatically with AI', keywords: ['background', 'remove', 'ai', 'transparent', 'eraser', 'clear'] },
    { id: 'invoice-generator', title: 'Invoice Generator', description: 'Generate professional GST invoices instantly', keywords: ['invoice', 'gst', 'bill', 'receipt', 'generator'] },
    { id: 'framesnap', title: 'FrameSnap', description: 'Extract high-quality frames from any video instantly.', keywords: ['video', 'frame', 'extract', 'snapshot', 'images', 'framesnap'] },
    { id: 'database-converter', title: 'Database Converter', description: 'Convert SQL ↔ JSON instantly in your browser.', keywords: ['database', 'sql', 'json', 'convert', 'data'] },
    { id: 'base64-converter', title: 'Base64 Encoder/Decoder', description: 'Encode and decode text or file contents locally in your browser.', keywords: ['base64', 'encode', 'decode', 'text', 'file', 'binary'] },
    { id: 'url-encoder', title: 'URL Encoder/Decoder', description: 'Encode and decode URLs, query strings, and URL components.', keywords: ['url', 'encode', 'decode', 'uri', 'query'] },
    { id: 'hash-generator', title: 'Hash Generator', description: 'Generate secure SHA hashes from text in your browser.', keywords: ['hash', 'sha', 'sha-256', 'checksum', 'crypto'] },
    { id: 'csv-json-converter', title: 'CSV to JSON Converter', description: 'Convert CSV data into JSON and JSON arrays back into CSV.', keywords: ['csv', 'json', 'convert', 'table', 'data'] },
    { id: 'dns-tracker', title: 'DNS Tracker', description: 'Track and verify DNS records globally.', keywords: ['dns', 'domain', 'tracker', 'records', 'whois', 'lookup'] },
    { id: 'ai-purger', title: 'AI Media Purger', description: 'Strip AI footprints, prompt trails, device parameters, and EXIF coordinates from images and videos.', keywords: ['metadata', 'exif', 'strip', 'clean', 'ai', 'privacy', 'gps', 'remove'] },
    { id: 'markdown-to-pdf', title: 'Markdown to PDF', description: 'Convert Markdown files into print-ready PDFs with cover page, table of contents, and syntax-highlighted code.', keywords: ['markdown', 'pdf', 'convert', 'document', 'export', 'print', 'md'] },
    { id: 'document-to-pdf', title: 'Document to PDF', description: 'Convert Word (.docx), PowerPoint (.pptx), Excel (.xlsx, .csv), and Text files to PDF', keywords: ['document', 'word', 'docx', 'powerpoint', 'pptx', 'excel', 'xlsx', 'xls', 'csv', 'txt', 'convert', 'pdf', 'slides', 'sheets', 'doc2pdf'] },
    { id: 'image-to-svg', title: 'Image to SVG', description: 'Convert PNG or JPG into clean, flat-color vector SVGs locally in your browser', keywords: ['svg', 'vector', 'vectorize', 'trace', 'png', 'jpg', 'convert', 'flat', 'bezier', 'path', 'logo'] },
    { id: 'openrouter-models', title: 'AI Model Explorer', description: 'View models available on any API key (OpenRouter, Gemini, Groq, Hugging Face, OpenAI, Mistral & more)', keywords: ['openrouter', 'gemini', 'groq', 'huggingface', 'openai', 'mistral', 'ai', 'models', 'free', 'llm', 'api', 'key'] },
    { id: 'github-explorer', title: 'GitHub Explorer', description: 'Inspect GitHub user profiles, repo stats, release histories, and public gists without authentication', keywords: ['github', 'repo', 'repository', 'profile', 'releases', 'gists', 'stars', 'forks'] },
    { id: 'ip-lookup', title: 'IP & Network Lookup', description: 'Check your public IP via ipify and inspect geolocation, ISP, ASN, and network diagnostics', keywords: ['ip', 'my ip', 'ipify', 'ipinfo', 'network', 'isp', 'asn', 'geolocation', 'diagnostic'] },
    { id: 'weather-forecast', title: 'Weather & Geocoding', description: 'Live weather, coordinates, and 7-day forecast for any city via Open-Meteo (no API key)', keywords: ['weather', 'forecast', 'temperature', 'climate', 'rain', 'wind', 'geocoding', 'open-meteo', 'city'] },
    { id: 'cdn-lookup', title: 'CDN & Package Lookup', description: 'Search npm packages via jsDelivr and cdnjs libraries to inspect versions and copy CDN links', keywords: ['cdn', 'cdnjs', 'jsdelivr', 'npm', 'package', 'library', 'version', 'script', 'esm'] },
    { id: 'badge-generator', title: 'Shields Badge Maker', description: 'Generate dynamic SVG status badges for READMEs and docs via Shields.io', keywords: ['badge', 'shields', 'shields.io', 'readme', 'svg', 'status', 'markdown', 'label'] },
    { id: 'quickchart-studio', title: 'QuickChart & QR Studio', description: 'Generate Chart.js charts (QuickChart) and QR codes (QRServer) via shareable URL parameters', keywords: ['chart', 'quickchart', 'chart.js', 'bar', 'line', 'pie', 'qrserver', 'qr', 'graph', 'plot'] },
    { id: 'ssl-lookup', title: 'SSL & Subdomain Lookup', description: 'Query crt.sh Certificate Transparency logs for SSL certificate history and subdomains', keywords: ['ssl', 'tls', 'certificate', 'crt.sh', 'subdomain', 'domain', 'https', 'security'] },
    { id: 'http-tester', title: 'HTTP Request Tester', description: 'Test HTTP headers, payloads, and REST methods via HTTPBin & Postman Echo', keywords: ['http', 'httpbin', 'postman', 'api', 'rest', 'headers', 'get', 'post', 'debug'] },
    { id: 'package-inspector', title: 'Package Inspector', description: 'Fetch npm quality scores (npms.io) and PyPI package dependencies & release metadata', keywords: ['npm', 'npms', 'pypi', 'python', 'package', 'dependencies', 'score', 'metadata'] },
    { id: 'currency-crypto', title: 'Currency & Crypto Rates', description: 'Live fiat exchange rates (Frankfurter) and crypto prices (CoinGecko)', keywords: ['currency', 'exchange', 'rate', 'forex', 'usd', 'inr', 'eur', 'crypto', 'bitcoin', 'coingecko'] },
    { id: 'avatar-generator', title: 'DiceBear Avatar Studio', description: 'Generate deterministic SVG avatars from any seed string via DiceBear URLs', keywords: ['avatar', 'dicebear', 'svg', 'profile', 'mock', 'seed', 'icon'] },
    { id: 'diagram-renderer', title: 'Kroki Diagram Renderer', description: 'Render Mermaid, PlantUML, Graphviz, and D2 diagrams into crisp SVGs via Kroki.io', keywords: ['diagram', 'mermaid', 'plantuml', 'graphviz', 'd2', 'kroki', 'flowchart', 'svg'] },
    { id: 'sqlite-studio', title: 'SQLite Browser Studio', description: 'Run SQLite in WebAssembly to query CSVs, inspect .db files, and run SQL locally', keywords: ['sqlite', 'sql', 'db', 'database', 'csv', 'query', 'wasm', 'sql.js'] },
    { id: 'ocr-extractor', title: 'OCR Text Extractor', description: 'Extract text from images and screenshots 100% locally using Tesseract.js', keywords: ['ocr', 'text', 'extract', 'tesseract', 'image', 'screenshot', 'scan'] },
    { id: 'barcode-scanner', title: 'Barcode & QR Scanner', description: 'Decode QR codes and barcodes from images or webcams locally in your browser', keywords: ['qr', 'barcode', 'scanner', 'decode', 'webcam', 'camera', 'scan'] },
    { id: 'cron-parser', title: 'Cron Expression Parser', description: 'Translate cron strings into plain English and preview upcoming run timestamps', keywords: ['cron', 'schedule', 'crontab', 'parser', 'time', 'interval'] },
    { id: 'fake-data', title: 'Fake Data Generator', description: 'Generate realistic mock JSON, SQL inserts, and CSV datasets in the browser', keywords: ['fake', 'mock', 'faker', 'data', 'json', 'sql', 'csv', 'seed'] },
    { id: 'color-contrast', title: 'Color & WCAG Contrast', description: 'Convert HEX/RGB/HSL/OKLCH values and check WCAG AA/AAA contrast ratios', keywords: ['color', 'contrast', 'wcag', 'accessibility', 'oklch', 'hsl', 'rgb', 'hex'] },
    { id: 'exif-reader', title: 'EXIF & Metadata Reader', description: 'Inspect camera metadata, lens settings, and GPS tags from photos privately', keywords: ['exif', 'metadata', 'gps', 'camera', 'photo', 'inspect', 'tags'] },
    { id: 'pincode-lookup', title: 'Postal PIN Code Lookup', description: 'Search Indian PIN codes or Post Office branch names with structured details and raw JSON viewer', keywords: ['pincode', 'pin', 'postal', 'post office', 'india', 'branch', 'district', 'state', 'zip'] }
];

export async function handler(event, context) {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== "POST") {
        return { statusCode: 405, headers, body: JSON.stringify({ error: "Method Not Allowed" }) };
    }

    try {
        let body;
        try {
            body = JSON.parse(event.body);
        } catch (e) {
            return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON body" }) };
        }

        const { query } = body;
        if (!query || query.trim() === "") {
            return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing query" }) };
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.error("Missing GEMINI_API_KEY environment variable");
            return { statusCode: 500, headers, body: JSON.stringify({ error: "Server configuration error: Missing API Key" }) };
        }

        // Formulate the structured query for Gemini
        const systemInstruction = 
            "You are a routing system for a utility website. The user will specify a task they want to perform. " +
            "Based on the task, return ONLY a JSON list containing the exact IDs of the matching service(s) from the catalog. " +
            "If multiple services apply (e.g. compressing an image and converting it), return all matching IDs. " +
            "If no service matches, return an empty array []. " +
            "Your output must be ONLY the raw JSON array (no markdown code blocks, no explanation). Example: [\"pdf-merger\", \"image-to-pdf\"]";

        const promptText = `User task query: "${query}"\n\nCatalog:\n${JSON.stringify(servicesMetadata, null, 2)}`;

        const postData = JSON.stringify({
            contents: [{
                parts: [{ text: `${systemInstruction}\n\n${promptText}` }]
            }],
            generationConfig: {
                responseMimeType: "application/json"
            }
        });

        const MODELS = [
            'gemini-3-flash',
            'gemini-2.5-flash',
            'gemini-2.5-flash-lite'
        ];

        const callModel = (model) => new Promise((resolve) => {
            const options = {
                hostname: 'generativelanguage.googleapis.com',
                path: `/v1beta/models/${model}:generateContent?key=${apiKey}`,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(postData)
                }
            };

            const req = https.request(options, (res) => {
                let data = '';
                res.on('data', (chunk) => { data += chunk; });
                res.on('end', () => resolve({ statusCode: res.statusCode || 500, data }));
            });

            req.on('error', (e) => {
                resolve({ statusCode: 500, data: JSON.stringify({ error: e.message }) });
            });

            req.write(postData);
            req.end();
        });

        let lastResponse = { statusCode: 503, data: '' };
        for (const model of MODELS) {
            const res = await callModel(model);
            lastResponse = res;
            if (res.statusCode >= 200 && res.statusCode < 300) {
                try {
                    const result = JSON.parse(res.data);
                    const textResponse = result?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
                    const serviceIds = JSON.parse(textResponse.trim());
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({ matches: serviceIds })
                    };
                } catch (err) {
                    console.error(`Failed to parse Gemini response from ${model}:`, res.data, err);
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({ matches: [] })
                    };
                }
            }
            console.warn(`Smart-search model ${model} returned ${res.statusCode}, trying next fallback...`);
            if (res.statusCode === 400 || res.statusCode === 401 || res.statusCode === 403) {
                break;
            }
        }

        console.error("Smart-search Gemini API Error:", lastResponse.statusCode, lastResponse.data);
        return {
            statusCode: lastResponse.statusCode || 503,
            headers,
            body: JSON.stringify({ error: `Upstream API Error: ${lastResponse.data}` })
        };

    } catch (error) {
        console.error("Function Error:", error);
        return { statusCode: 500, headers, body: JSON.stringify({ error: `Internal Server Error: ${error.message}` }) };
    }
}
