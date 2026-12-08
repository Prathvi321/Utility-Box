import React, { useState } from 'react';
import { faker } from '@faker-js/faker';
import { TableProperties, RefreshCw, Copy, Check, Download } from 'lucide-react';

export default function FakeDataGenerator() {
    const [format, setFormat] = useState('json'); // 'json' | 'csv' | 'sql'
    const [count, setCount] = useState(10);
    const [tableName, setTableName] = useState('users');
    const [output, setOutput] = useState('');
    const [copied, setCopied] = useState(false);

    const generate = () => {
        const rows = [];
        for (let i = 0; i < count; i++) {
            rows.push({
                id: i + 1,
                name: faker.person.fullName(),
                email: faker.internet.email().toLowerCase(),
                phone: faker.phone.number(),
                city: faker.location.city(),
                company: faker.company.name()
            });
        }

        if (format === 'json') {
            setOutput(JSON.stringify(rows, null, 2));
        } else if (format === 'csv') {
            const headers = Object.keys(rows[0]).join(',');
            const body = rows.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
            setOutput(`${headers}\n${body}`);
        } else {
            const sql = rows.map(r => {
                const cols = Object.keys(r).join(', ');
                const vals = Object.values(r).map(v => typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`).join(', ');
                return `INSERT INTO ${tableName || 'users'} (${cols}) VALUES (${vals});`;
            }).join('\n');
            setOutput(sql);
        }
    };

    const copyOut = () => {
        if (!output) return;
        navigator.clipboard?.writeText(output).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    };

    const downloadOut = () => {
        if (!output) return;
        const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `mock_data.${format}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <TableProperties size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Fake Data Generator</h1>
                    <p>Generate realistic mock JSON, CSV, and SQL INSERT datasets locally with @faker-js/faker</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col gap-3">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center gap-3">
                    <select value={format} onChange={(e) => setFormat(e.target.value)} className="px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-bold">
                        <option value="json">JSON</option>
                        <option value="csv">CSV</option>
                        <option value="sql">SQL INSERT</option>
                    </select>
                    <input type="number" min="1" max="500" value={count} onChange={(e) => setCount(Math.min(500, Math.max(1, Number(e.target.value))))} className="w-24 px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-mono font-bold" />
                    {format === 'sql' && (
                        <input type="text" value={tableName} onChange={(e) => setTableName(e.target.value)} placeholder="Table name" className="px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-mono" />
                    )}
                    <button type="button" onClick={generate} className="px-4 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
                        <RefreshCw size={13} /> Generate
                    </button>
                    {output && (
                        <div className="ml-auto flex gap-2">
                            <button type="button" onClick={copyOut} className="px-3 py-2 bg-stone-100 hover:bg-stone-200 rounded-xl text-xs font-bold flex items-center gap-1">
                                {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                                <span>{copied ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button type="button" onClick={downloadOut} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1">
                                <Download size={13} /> Download
                            </button>
                        </div>
                    )}
                </div>

                <textarea readOnly value={output} placeholder="Click Generate to create mock data..." className="flex-1 w-full p-4 bg-white border border-stone-200 rounded-2xl text-xs font-mono resize-none focus:outline-none" />
            </div>
        </div>
    );
}
