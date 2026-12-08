import React, { useState, useMemo } from 'react';
import cronstrue from 'cronstrue';
import { CronExpressionParser } from 'cron-parser';
import { Clock, AlertCircle } from 'lucide-react';

const PRESETS = [
    { label: 'Every 5 min', expr: '*/5 * * * *' },
    { label: 'Hourly', expr: '0 * * * *' },
    { label: 'Daily 9 AM', expr: '0 9 * * *' },
    { label: 'Weekdays 8:30 AM', expr: '30 8 * * 1-5' },
    { label: 'Monthly 1st', expr: '0 0 1 * *' }
];

export default function CronParser() {
    const [expr, setExpr] = useState('*/15 * * * *');

    const parsed = useMemo(() => {
        try {
            const human = cronstrue.toString(expr, { throwExceptionOnParseError: true });
            const interval = CronExpressionParser.parse(expr);
            const nextRuns = [];
            for (let i = 0; i < 8; i++) {
                nextRuns.push(interval.next().toDate().toLocaleString());
            }
            return { human, nextRuns, error: '' };
        } catch (err) {
            return { human: '', nextRuns: [], error: err?.message || 'Invalid cron expression.' };
        }
    }, [expr]);

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <Clock size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Cron Expression Parser</h1>
                    <p>Translate cron schedules into plain English and preview upcoming execution timestamps</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <div className="bg-white/80 border border-stone-200 rounded-2xl p-5 space-y-3">
                    <input
                        type="text"
                        value={expr}
                        onChange={(e) => setExpr(e.target.value)}
                        placeholder="* * * * *"
                        className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-xl font-mono font-black text-sage-900 tracking-widest focus:outline-none focus:border-sage-500"
                    />
                    <div className="flex flex-wrap gap-1.5">
                        {PRESETS.map(p => (
                            <button key={p.label} type="button" onClick={() => setExpr(p.expr)} className="px-3 py-1 bg-stone-100 hover:bg-sage-100 rounded-lg text-xs font-bold text-stone-700">
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {parsed.error ? (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{parsed.error}</span>
                    </div>
                ) : (
                    <>
                        <div className="bg-sage-50 border border-sage-200 rounded-2xl p-5">
                            <div className="text-xs uppercase tracking-widest font-bold text-sage-700 mb-1">Human Readable</div>
                            <div className="text-lg sm:text-xl font-extrabold text-sage-900">“{parsed.human}”</div>
                        </div>

                        <div className="bg-white border border-stone-200 rounded-2xl p-5">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-3">Next 8 Scheduled Runs</h3>
                            <div className="grid sm:grid-cols-2 gap-2">
                                {parsed.nextRuns.map((run, i) => (
                                    <div key={i} className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono text-stone-700 flex justify-between">
                                        <span className="text-stone-400 font-bold">#{i + 1}</span>
                                        <span>{run}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
