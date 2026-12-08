import React, { useState, useEffect, useRef } from 'react';
import initSqlJs from 'sql.js';
import { Database, Play, Upload, Loader2, AlertCircle } from 'lucide-react';

const DEFAULT_SQL = `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT, price REAL);
INSERT INTO products (name, price) VALUES ('Notebook', 120), ('Pen Set', 80), ('Desk Lamp', 950);
SELECT * FROM products ORDER BY price DESC;`;

export default function SqliteStudio() {
    const [sqlReady, setSqlReady] = useState(false);
    const [query, setQuery] = useState(DEFAULT_SQL);
    const [results, setResults] = useState([]);
    const [error, setError] = useState('');
    const dbRef = useRef(null);
    const sqlModuleRef = useRef(null);

    useEffect(() => {
        let active = true;
        initSqlJs({ locateFile: () => '/wasm/sql-wasm.wasm' })
            .then(SQL => {
                if (!active) return;
                sqlModuleRef.current = SQL;
                dbRef.current = new SQL.Database();
                setSqlReady(true);
            })
            .catch(err => setError(err?.message || 'Failed to load SQLite WebAssembly.'));
        return () => {
            active = false;
            dbRef.current?.close();
        };
    }, []);

    const runQuery = () => {
        if (!dbRef.current) return;
        setError('');
        try {
            const res = dbRef.current.exec(query);
            setResults(res);
        } catch (err) {
            setError(err?.message || 'SQL execution error.');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !sqlModuleRef.current) return;
        setError('');
        try {
            if (file.name.toLowerCase().endsWith('.csv')) {
                const text = await file.text();
                const lines = text.split(/\r?\n/).filter(Boolean);
                if (lines.length < 2) throw new Error('CSV needs header and at least 1 row.');
                const cols = lines[0].split(',').map(c => c.trim().replace(/[^a-zA-Z0-9_]/g, '_') || 'col');
                const tableName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_') || 'csv_data';
                dbRef.current.run(`DROP TABLE IF EXISTS "${tableName}"; CREATE TABLE "${tableName}" (${cols.map(c => `"${c}" TEXT`).join(', ')});`);
                const stmt = dbRef.current.prepare(`INSERT INTO "${tableName}" VALUES (${cols.map(() => '?').join(', ')});`);
                for (let i = 1; i < lines.length; i++) {
                    const vals = lines[i].split(',').map(v => v.trim());
                    if (vals.length === cols.length) stmt.run(vals);
                }
                stmt.free();
                setQuery(`SELECT * FROM "${tableName}" LIMIT 50;`);
                setResults(dbRef.current.exec(`SELECT * FROM "${tableName}" LIMIT 50;`));
            } else {
                const buf = await file.arrayBuffer();
                dbRef.current?.close();
                dbRef.current = new sqlModuleRef.current.Database(new Uint8Array(buf));
                const tables = dbRef.current.exec("SELECT name FROM sqlite_master WHERE type='table';");
                setResults(tables);
                setQuery("SELECT name FROM sqlite_master WHERE type='table';");
            }
        } catch (err) {
            setError(err?.message || 'Failed to load file into SQLite.');
        }
        e.target.value = '';
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                    <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                        <Database size={22} />
                    </div>
                    <div className="min-w-0">
                        <h1>SQLite Browser Studio</h1>
                        <p>Run a full SQLite database in WebAssembly — inspect .db files, import CSVs, and run SQL locally</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <label className="px-3 py-1.5 bg-white hover:bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5">
                        <Upload size={13} /> Load .db / .csv
                        <input type="file" accept=".db,.sqlite,.sqlite3,.csv" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <button type="button" onClick={runQuery} disabled={!sqlReady} className="px-4 py-1.5 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
                        {!sqlReady ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                        <span>Run SQL</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                    <AlertCircle size={16} /> <span>{error}</span>
                </div>
            )}

            <div className="grid lg:grid-cols-[420px_1fr] gap-3 flex-1 min-h-0">
                <textarea value={query} onChange={(e) => setQuery(e.target.value)} className="w-full h-full min-h-[220px] p-4 bg-white border border-stone-200 rounded-2xl text-xs font-mono focus:outline-none focus:border-sage-500 resize-none" />
                <div className="bg-white border border-stone-200 rounded-2xl p-4 overflow-auto services-scrollbar space-y-4">
                    {results.length === 0 ? (
                        <p className="text-xs text-stone-400">Execute a SELECT query to view table results.</p>
                    ) : (
                        results.map((r, idx) => (
                            <div key={idx} className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b-2 border-stone-300 bg-stone-50">
                                            {r.columns.map(c => <th key={c} className="p-2 font-bold text-stone-700">{c}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {r.values.map((row, ri) => (
                                            <tr key={ri} className="border-b border-stone-100">
                                                {row.map((val, ci) => <td key={ci} className="p-2 font-mono text-stone-700">{String(val ?? 'NULL')}</td>)}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
