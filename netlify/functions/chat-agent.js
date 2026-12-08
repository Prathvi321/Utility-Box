import https from 'https';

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

        const { messages } = body;
        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing or invalid messages" }) };
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.error("Missing GEMINI_API_KEY environment variable");
            return { statusCode: 500, headers, body: JSON.stringify({ error: "Server configuration error: Missing API Key" }) };
        }

        // System Instruction for the AI agent (configuring its name and response style)
        const systemInstruction = {
            parts: [{
                text: "You are an intelligent, helpful AI Agent named 'Utility box AI' for the 'UtilityBox' utility website. " +
                      "When the user asks you about your name (e.g., 'what is your name?' or 'who are you?'), you MUST respond 'I am Utility box AI'. " +
                      "Your goal is to assist users by answering general questions on your own OR by calling specialized browser tools to perform tasks for them. " +
                      "If the user asks a normal query (e.g. 'Who is the President of India?' or 'What is 2+2?'), answer directly on your own; DO NOT call any tools. " +
                      "If the user wants to perform a specific action available as a tool, you MUST call the matching tool. " +
                      "Do not try to explain how the tool works or simulate its output textually. Simply call the tool. " +
                      "When you call a tool, the interface will display the interactive widget inside the chat conversation, allowing the user to complete their task. " +
                      "Always respond in a concise, friendly manner."
            }]
        };

        // Formulate the payload for Gemini API with all catalog tools
        const postData = JSON.stringify({
            contents: messages,
            systemInstruction: systemInstruction,
            tools: [{
                functionDeclarations: [
                    {
                        name: "compress_image",
                        description: "Trigger the image compression tool. Call this when the user asks to compress, shrink, optimize, or resize an image.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            maxSizeMB: {
                              type: "NUMBER",
                              description: "Target maximum file size of the compressed image in MB."
                            },
                            maxWidthOrHeight: {
                              type: "NUMBER",
                              description: "Target maximum resolution width/height in pixels. Default is 1920."
                            }
                          }
                        }
                    },
                    {
                        name: "generate_qr_code",
                        description: "Trigger the QR Code generator tool. Call this when the user requests a QR code for a URL or text input.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            url: {
                              type: "STRING",
                              description: "The exact URL or text to encode in the QR code."
                            }
                          },
                          required: ["url"]
                        }
                    },
                    {
                        name: "merge_pdf",
                        description: "Trigger the PDF merger tool. Call this when the user asks to merge, combine, or join multiple PDF files.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            outputName: {
                              type: "STRING",
                              description: "Suggested output filename for the merged PDF. E.g., 'Merged_Document.pdf'."
                            }
                          }
                        }
                    },
                    {
                        name: "extract_pdf_pages",
                        description: "Trigger the PDF page extractor tool. Call this when the user asks to extract specific pages from a PDF document.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            pageRanges: {
                              type: "STRING",
                              description: "The page numbers or ranges to extract (e.g., '4, 6, 8, 10' or '1-3, 5')."
                            },
                            outputName: {
                              type: "STRING",
                              description: "Suggested output filename for the extracted PDF."
                            }
                          },
                          required: ["pageRanges"]
                        }
                    },
                    {
                        name: "generate_pdf_from_text",
                        description: "Trigger the Text-to-PDF Generator tool. Call this when the user pastes text (like student tables, reports, notes, lists) and requests to compile, render, or generate a PDF file from it.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            text: {
                              type: "STRING",
                              description: "The formatted text content. AI should format raw tables or layout cleanly before providing it to the tool."
                            },
                            title: {
                              type: "STRING",
                              description: "An optional document title to print in the running header of each page."
                            },
                            outputName: {
                              type: "STRING",
                              description: "Suggested output filename. E.g., 'document.pdf'."
                            }
                          },
                          required: ["text"]
                        }
                    },
                    {
                        name: "convert_document_to_pdf",
                        description: "Trigger the Document to PDF Converter tool. Call this when the user asks to convert Word documents (.docx), PowerPoint presentations (.pptx), Excel spreadsheets (.xlsx, .xls, .csv), or text files (.txt, .md) into PDF.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            format: {
                              type: "STRING",
                              description: "The format or type of document to convert (e.g. 'docx', 'pptx', 'xlsx', 'txt')."
                            }
                          }
                        }
                    },
                    {
                        name: "text_to_speech",
                        description: "Trigger the Text-to-Speech tool. Call this when the user asks to convert text/script/message to audio/speech/voice.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            text: {
                              type: "STRING",
                              description: "The text to convert to audio."
                            },
                            voice: {
                              type: "STRING",
                              description: "The voice to use. Choose one of: 'Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus'."
                            }
                          },
                          required: ["text"]
                        }
                    },
                    {
                        name: "whatsapp_generate",
                        description: "Trigger WhatsApp Link & QR Generator tool. Call this when the user wants to generate a WhatsApp link or QR code with a phone number and message.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            phone: {
                              type: "STRING",
                              description: "The phone number with country code (e.g. '+919876543210')."
                            },
                            text: {
                              type: "STRING",
                              description: "Pre-typed WhatsApp text message."
                            }
                          },
                          required: ["phone"]
                        }
                    },
                    {
                        name: "base64_convert",
                        description: "Trigger Base64 Encoder/Decoder. Call this when the user wants to encode text to Base64 or decode Base64 back to text.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            text: {
                              type: "STRING",
                              description: "The input text."
                            },
                            mode: {
                              type: "STRING",
                              description: "Choose either 'encode' or 'decode'."
                            }
                          },
                          required: ["text", "mode"]
                        }
                    },
                    {
                        name: "url_encode_decode",
                        description: "Trigger URL Encoder/Decoder. Call this when the user wants to encode query strings or decode URI components.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            text: {
                              type: "STRING",
                              description: "The input URL or text."
                            },
                            mode: {
                              type: "STRING",
                              description: "Choose either 'encode' or 'decode'."
                            }
                          },
                          required: ["text", "mode"]
                        }
                    },
                    {
                        name: "hash_generate",
                        description: "Trigger Secure Hash Generator. Call this when the user wants to generate secure cryptographic SHA hashes (like SHA-256) from text.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            text: {
                              type: "STRING",
                              description: "The text to hash."
                            },
                            algorithm: {
                              type: "STRING",
                              description: "The hash algorithm (e.g., 'SHA-256', 'SHA-1', 'SHA-512')."
                            }
                          },
                          required: ["text"]
                        }
                    },
                    {
                        name: "csv_json_convert",
                        description: "Trigger CSV-to-JSON and JSON-to-CSV Converter. Call this when the user wants to convert spreadsheet tabular data to JSON, or JSON back to CSV.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            data: {
                              type: "STRING",
                              description: "CSV or JSON text."
                            },
                            direction: {
                              type: "STRING",
                              description: "Direction of conversion: 'csv-to-json' or 'json-to-csv'."
                            }
                          },
                          required: ["data"]
                        }
                    },
                    {
                        name: "dns_lookup",
                        description: "Trigger DNS Tracker and domain lookup tool. Call this when the user wants to query DNS records or perform WHOIS queries for a domain.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            domain: {
                              type: "STRING",
                              description: "The domain name (e.g. 'google.com')."
                            }
                          },
                          required: ["domain"]
                        }
                    },
                    {
                        name: "image_convert",
                        description: "Trigger Image Format Converter. Call this when the user wants to convert images between different extensions like PNG, JPG, WebP, ICO.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            targetFormat: {
                              type: "STRING",
                              description: "Target image format: 'png', 'jpg', 'webp', or 'ico'."
                            }
                          }
                        }
                    },
                    {
                        name: "remove_background",
                        description: "Trigger Background Eraser tool. Call this when the user wants to remove the background of an image using AI.",
                        parameters: {
                          type: "OBJECT"
                        }
                    },
                    {
                        name: "ai_purge_metadata",
                        description: "Trigger AI Media Purger metadata cleaning tool. Call this when the user wants to strip EXIF, prompt trails, or privacy metadata from files.",
                        parameters: {
                          type: "OBJECT"
                        }
                    },
                    {
                        name: "pdf_to_images",
                        description: "Trigger PDF-to-Images converter. Call this when the user wants to extract frames/pages from a PDF as images.",
                        parameters: {
                          type: "OBJECT"
                        }
                    },
                    {
                        name: "image_to_pdf",
                        description: "Trigger Image-to-PDF compiler. Call this when the user wants to compile multiple images into a single PDF document.",
                        parameters: {
                          type: "OBJECT"
                        }
                    },
                    {
                        name: "color_picker",
                        description: "Trigger Color Palette Picker. Call this when the user wants to pick hex or RGB color codes from an image.",
                        parameters: {
                          type: "OBJECT"
                        }
                    },
                    {
                        name: "database_convert",
                        description: "Trigger SQL-to-JSON database converter. Call this when the user wants to convert SQL schemas or insert scripts to JSON.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            sqlData: {
                              type: "STRING",
                              description: "The SQL script."
                            }
                          }
                        }
                    },
                    {
                        name: "framesnap",
                        description: "Trigger FrameSnap tool. Call this when the user wants to snapshot or extract high-quality frames from a video.",
                        parameters: {
                          type: "OBJECT"
                        }
                    },
                    {
                        name: "convert_image_to_svg",
                        description: "Trigger the Image to SVG vectorizer tool. Call this when the user asks to convert a PNG or JPG image into a flat-color vector SVG.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            numColors: {
                              type: "NUMBER",
                              description: "Number of colors to extract (2 to 32, default 8)."
                            }
                          }
                        }
                    },
                    {
                        name: "add_watermark",
                        description: "Trigger the Watermark Adder tool. Call this when the user asks to add a text watermark or overlay onto an image.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            text: {
                              type: "STRING",
                              description: "Watermark text to stamp on the image."
                            }
                          }
                        }
                    },
                    {
                        name: "generate_invoice",
                        description: "Trigger the GST Invoice Generator tool. Call this when the user asks to create, draft, or generate a GST invoice or bill.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            storeName: {
                              type: "STRING",
                              description: "Business or store name."
                            },
                            customerName: {
                              type: "STRING",
                              description: "Customer or client name."
                            }
                          }
                        }
                    },
                    {
                        name: "markdown_to_pdf",
                        description: "Trigger the Markdown to PDF converter tool. Call this when the user asks to convert Markdown (.md) text or a Markdown file into a styled PDF.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            markdown: {
                              type: "STRING",
                              description: "Markdown content to convert."
                            },
                            title: {
                              type: "STRING",
                              description: "Document title."
                            }
                          }
                        }
                    },
                    {
                        name: "openrouter_free_models",
                        description: "Trigger the AI Model Explorer tool. Call this when the user asks to find, list, browse, or check models available on OpenRouter, Google Gemini, Groq, Hugging Face, OpenAI, Mistral, or any AI API key.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            provider: {
                              type: "STRING",
                              description: "Optional provider: 'openrouter', 'gemini', 'groq', 'huggingface', 'openai', 'mistral', or 'together'."
                            },
                            query: {
                              type: "STRING",
                              description: "Optional search filter (e.g. 'deepseek', 'llama', 'gemini-2.5', 'vision')."
                            }
                          }
                        }
                    },
                    {
                        name: "github_explore",
                        description: "Trigger GitHub Explorer tool. Call this when the user asks to inspect a GitHub user profile, repository stats, release history, or public gists.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            target: {
                              type: "STRING",
                              description: "GitHub username (e.g. 'torvalds') or 'owner/repo' (e.g. 'facebook/react')."
                            }
                          }
                        }
                    },
                    {
                        name: "ip_lookup",
                        description: "Trigger IP & Network Lookup tool. Call this when the user asks 'what is my IP', wants to check their public IP, or inspect geolocation/ISP/ASN for an IP address.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            ip: {
                              type: "STRING",
                              description: "Optional IPv4 or IPv6 address. Leave empty to check the user's own IP."
                            }
                          }
                        }
                    },
                    {
                        name: "weather_forecast",
                        description: "Trigger Open-Meteo Weather & Geocoding tool. Call this when the user asks for current weather, temperature, or forecast for a city or 6-digit Indian PIN code.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            city: {
                              type: "STRING",
                              description: "City name (e.g. 'London', 'New Delhi') or 6-digit Indian PIN code (e.g. '110001')."
                            }
                          },
                          required: ["city"]
                        }
                    },
                    {
                        name: "cdn_package_lookup",
                        description: "Trigger CDN & Package Lookup tool (jsDelivr / cdnjs). Call this when the user asks for npm package versions, CDN script URLs, or cdnjs library links.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            query: {
                              type: "STRING",
                              description: "Package or library name (e.g. 'react', 'axios', 'lodash')."
                            }
                          }
                        }
                    },
                    {
                        name: "generate_badge",
                        description: "Trigger Shields.io Badge Maker tool. Call this when the user asks to create or generate a status badge or README badge.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            label: { type: "STRING", description: "Left-side badge label (e.g. 'build')." },
                            message: { type: "STRING", description: "Right-side badge message (e.g. 'passing')." },
                            color: { type: "STRING", description: "Hex color without # (e.g. '2F5D45' or 'brightgreen')." }
                          }
                        }
                    },
                    {
                        name: "quickchart_generate",
                        description: "Trigger QuickChart & QRServer tool. Call this when the user asks to generate a Chart.js chart image (bar, line, pie, doughnut) or a QRServer URL QR code.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            chartType: { type: "STRING", description: "'bar', 'line', 'pie', 'doughnut', or 'radar'." },
                            title: { type: "STRING", description: "Chart title." },
                            labels: { type: "STRING", description: "Comma-separated labels." },
                            values: { type: "STRING", description: "Comma-separated numeric values." }
                          }
                        }
                    },
                    {
                        name: "ssl_lookup",
                        description: "Trigger SSL & Subdomain Lookup (crt.sh). Call this when the user asks to check SSL certificates or discover subdomains for a domain.",
                        parameters: {
                          type: "OBJECT",
                          properties: { domain: { type: "STRING", description: "Domain name (e.g. 'example.com')." } },
                          required: ["domain"]
                        }
                    },
                    {
                        name: "http_test",
                        description: "Trigger HTTP Request Tester (HTTPBin / Postman Echo). Call this when the user wants to test HTTP headers, REST payloads, or inspect an API endpoint.",
                        parameters: {
                          type: "OBJECT",
                          properties: { url: { type: "STRING", description: "Target URL (default https://httpbin.org/get)." } }
                        }
                    },
                    {
                        name: "package_inspect",
                        description: "Trigger Package Inspector (npms.io / PyPI). Call this when the user asks for npm package quality scores, dependencies, or PyPI package metadata.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            registry: { type: "STRING", description: "'npm' or 'pypi'." },
                            pkg: { type: "STRING", description: "Package name." }
                          }
                        }
                    },
                    {
                        name: "currency_crypto_rates",
                        description: "Trigger Currency & Crypto Rates tool (Frankfurter & CoinGecko). Call this when the user asks for live currency exchange rates or crypto prices.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            from: { type: "STRING", description: "Base currency code (e.g. 'USD')." },
                            to: { type: "STRING", description: "Target currency code (e.g. 'INR')." },
                            amount: { type: "NUMBER", description: "Amount to convert." }
                          }
                        }
                    },
                    {
                        name: "generate_avatar",
                        description: "Trigger DiceBear Avatar Studio. Call this when the user asks to generate a deterministic SVG avatar from a seed or name.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            seed: { type: "STRING", description: "Seed string." },
                            style: { type: "STRING", description: "Avatar style (e.g. 'notionists', 'bottts', 'avataaars')." }
                          }
                        }
                    },
                    {
                        name: "render_diagram",
                        description: "Trigger Kroki Diagram Renderer. Call this when the user asks to render Mermaid, PlantUML, Graphviz, or D2 diagrams into SVG.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            diagramType: { type: "STRING", description: "'mermaid', 'graphviz', 'plantuml', or 'd2'." },
                            source: { type: "STRING", description: "Diagram source text." }
                          }
                        }
                    },
                    {
                        name: "sqlite_query",
                        description: "Trigger SQLite Browser Studio (sql.js WASM). Call this when the user wants to run SQL queries locally, inspect .db files, or query CSVs with SQLite.",
                        parameters: { type: "OBJECT" }
                    },
                    {
                        name: "ocr_extract_text",
                        description: "Trigger OCR Text Extractor (Tesseract.js). Call this when the user wants to extract or read text from an uploaded image or screenshot.",
                        parameters: { type: "OBJECT" }
                    },
                    {
                        name: "scan_barcode_qr",
                        description: "Trigger Barcode & QR Scanner. Call this when the user wants to decode or scan a QR code or barcode from an image or webcam.",
                        parameters: { type: "OBJECT" }
                    },
                    {
                        name: "parse_cron",
                        description: "Trigger Cron Expression Parser. Call this when the user wants to translate a cron expression into plain English or preview next run times.",
                        parameters: {
                          type: "OBJECT",
                          properties: { expr: { type: "STRING", description: "Cron expression (e.g. '*/15 * * * *')." } }
                        }
                    },
                    {
                        name: "generate_fake_data",
                        description: "Trigger Fake Data Generator (@faker-js/faker). Call this when the user wants to generate mock JSON, CSV, or SQL datasets.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            format: { type: "STRING", description: "'json', 'csv', or 'sql'." },
                            count: { type: "NUMBER", description: "Number of rows." }
                          }
                        }
                    },
                    {
                        name: "check_color_contrast",
                        description: "Trigger Color & WCAG Contrast tool. Call this when the user wants to convert HEX/RGB/HSL/OKLCH or check WCAG AA/AAA contrast ratios.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            fg: { type: "STRING", description: "Foreground color." },
                            bg: { type: "STRING", description: "Background color." }
                          }
                        }
                    },
                    {
                        name: "read_exif_metadata",
                        description: "Trigger EXIF & Metadata Reader. Call this when the user wants to inspect camera EXIF metadata or GPS coordinates from a photo.",
                        parameters: { type: "OBJECT" }
                    },
                    {
                        name: "pincode_lookup",
                        description: "Trigger Postal PIN Code Lookup tool. Call this when the user wants to look up an Indian 6-digit PIN code or Post Office branch name.",
                        parameters: {
                          type: "OBJECT",
                          properties: {
                            query: {
                              type: "STRING",
                              description: "6-digit PIN code (e.g. '110001') or Post Office branch name."
                            }
                          }
                        }
                    }
                ]
            }]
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
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify(result)
                    };
                } catch (err) {
                    console.error(`Failed to parse Gemini response from ${model}:`, res.data, err);
                    return {
                        statusCode: 500,
                        headers,
                        body: JSON.stringify({ error: "Failed to parse API response", details: err.message })
                    };
                }
            }
            console.warn(`Gemini model ${model} returned ${res.statusCode}, trying next fallback...`);
            // Only stop early on 400/401/403 (bad request or invalid API key)
            if (res.statusCode === 400 || res.statusCode === 401 || res.statusCode === 403) {
                break;
            }
        }

        console.error("All Gemini models failed. Last status:", lastResponse.statusCode, "Data:", lastResponse.data);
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
