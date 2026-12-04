import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Printer, Download, RotateCcw, Store, User, FileText, Plus, Trash2, Receipt } from 'lucide-react';
import html2canvas from 'html2canvas';

export default function InvoiceGenerator() {
    const [storeName, setStoreName] = useState('');
    const [storeGstin, setStoreGstin] = useState('');
    const [storeAddress, setStoreAddress] = useState('');
    const [storeContact, setStoreContact] = useState('');

    const [custName, setCustName] = useState('');
    const [custGstin, setCustGstin] = useState('');
    const [custAddr, setCustAddr] = useState('');

    const [items, setItems] = useState([
        { id: Date.now(), desc: 'Sample Product', qty: '1', rate: '1000', gst: '18' }
    ]);

    const [toastMsg, setToastMsg] = useState('');
    const [showToast, setShowToast] = useState(false);

    const [invDate] = useState(new Date().toLocaleDateString('en-IN', {
        year: 'numeric', month: 'long', day: 'numeric'
    }));
    const [invNo] = useState('INV-' + Math.floor(10000 + Math.random() * 90000));

    const invoiceRef = useRef(null);

    useEffect(() => {
        document.title = 'Invoice Generator - Utility Box';
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) {
            metaDesc.setAttribute('content', 'Generate professional GST invoices instantly in your browser with Utility Box.');
        }

        const raw = localStorage.getItem('gst_invoice_settings');
        if (raw) {
            try {
                const data = JSON.parse(raw);
                setStoreName(data.name || '');
                setStoreGstin(data.gstin || '');
                setStoreAddress(data.address || '');
                setStoreContact(data.contact || '');
            } catch {
                // ignore malformed storage
            }
        }
    }, []);

    const triggerToast = (msg) => {
        setToastMsg(msg);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2500);
    };

    const updateStoreSettings = (field, value) => {
        const newData = {
            name: field === 'name' ? value : storeName,
            gstin: field === 'gstin' ? value : storeGstin,
            address: field === 'address' ? value : storeAddress,
            contact: field === 'contact' ? value : storeContact
        };

        if (field === 'name') setStoreName(value);
        if (field === 'gstin') setStoreGstin(value);
        if (field === 'address') setStoreAddress(value);
        if (field === 'contact') setStoreContact(value);

        localStorage.setItem('gst_invoice_settings', JSON.stringify(newData));
    };

    const addRow = () => {
        setItems([...items, { id: Date.now() + Math.random(), desc: '', qty: '1', rate: '', gst: '18' }]);
    };

    const removeItem = (id) => {
        if (items.length <= 1) return;
        setItems(items.filter(i => i.id !== id));
    };

    const updateItem = (id, field, value) => {
        setItems(items.map(item => (
            item.id === id ? { ...item, [field]: value } : item
        )));
    };

    const resetApp = () => {
        if (window.confirm("This will clear the current customer and item list. Continue?")) {
            setCustName('');
            setCustGstin('');
            setCustAddr('');
            setItems([{ id: Date.now(), desc: '', qty: '', rate: '', gst: '' }]);
            triggerToast("Reset successful");
        }
    };

    const exportAsPNG = async () => {
        triggerToast("Generating image...");
        if (!invoiceRef.current) return;
        const canvas = await html2canvas(invoiceRef.current, {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            windowWidth: 1056
        });
        const link = document.createElement('a');
        link.download = `Invoice_${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        triggerToast("Invoice Saved Successfully!");
    };

    const handlePrint = () => {
        window.print();
    };

    const numberToWords = (num) => {
        const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
        const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        let nObj = Math.max(0, Math.round(num));
        if ((nObj = nObj.toString()).length > 9) return 'Overflow';
        const n = ('000000000' + nObj).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
        if (!n) return '';
        let str = '';
        str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
        str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
        str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
        str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
        str += (n[5] != 0) ? ((str !== '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
        return str.trim() || 'Zero';
    };

    // Determine which optional columns/sections are filled
    const hasQty = items.some(item => item.qty !== '' && item.qty !== null && item.qty !== undefined && Number(item.qty) > 0);
    const hasGst = items.some(item => item.gst !== '' && item.gst !== null && item.gst !== undefined);
    const hasCustomerDetails = Boolean(custName.trim() || custAddr.trim() || custGstin.trim());
    const hasStoreDetails = Boolean(storeName.trim() || storeAddress.trim() || storeGstin.trim());

    const visibleItems = items.filter(i => i.desc.trim() || Number(i.rate) > 0 || Number(i.qty) > 0);

    const calculateTotals = () => {
        let subTotal = 0;
        let totalTax = 0;
        items.forEach(item => {
            const qtyVal = hasQty ? (item.qty === '' ? 1 : Number(item.qty) || 0) : 1;
            const rateVal = Number(item.rate) || 0;
            const gstVal = hasGst && item.gst !== '' ? (Number(item.gst) || 0) : 0;
            const rowTotal = qtyVal * rateVal;
            const rowTax = (rowTotal * gstVal) / 100;
            subTotal += rowTotal;
            totalTax += rowTax;
        });
        return { subTotal, totalTax, grandTotal: subTotal + totalTax };
    };

    const { subTotal, totalTax, grandTotal } = calculateTotals();

    return (
        <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-stone-100 p-3 sm:p-5 lg:p-6 print:p-0 print:bg-white">
            <div className="max-w-[92rem] mx-auto flex flex-col gap-4 animate-in fade-in duration-500">
                {/* Top Navigation & Compact Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <div className="flex items-center gap-3">
                        <Link
                            to="/"
                            className="inline-flex items-center px-3 py-2 bg-white/85 backdrop-blur-md border border-stone-200 text-stone-700 font-bold rounded-xl hover:bg-white hover:text-sage-600 transition-all shadow-sm text-xs sm:text-sm group"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-1 transition-transform" />
                            Back
                        </Link>
                        <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-xl bg-sage-100 text-sage-600 border border-sage-200 flex items-center justify-center">
                                <Receipt size={20} />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-extrabold text-sage-900 tracking-tight leading-none">Invoice Generator</h1>
                                <p className="text-xs text-stone-500 font-medium mt-0.5">Only filled fields and columns appear on the final invoice</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button onClick={resetApp} className="px-3.5 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors flex items-center gap-1.5">
                            <RotateCcw size={14} /> Reset
                        </button>
                        <button onClick={handlePrint} className="px-3.5 py-2 rounded-xl text-xs font-bold text-sage-700 bg-sage-50 hover:bg-sage-100 border border-sage-200 transition-colors flex items-center gap-1.5">
                            <Printer size={14} /> Print
                        </button>
                        <button onClick={exportAsPNG} className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sage-900 hover:bg-sage-800 transition-colors flex items-center gap-1.5 shadow-sm">
                            <Download size={14} /> Export PNG
                        </button>
                    </div>
                </div>

                {/* Main Split Workspace */}
                <div className="flex flex-col lg:flex-row gap-5 items-start">
                    {/* Left Pane: Configuration */}
                    <div className="w-full lg:w-[460px] flex-shrink-0 bg-white/80 backdrop-blur-xl p-5 rounded-2xl shadow-sm border border-stone-200/80 space-y-6 print:hidden">
                        {/* Business Details */}
                        <div className="space-y-3">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 flex items-center gap-2">
                                <Store size={14} /> Business Details
                            </h3>
                            <div className="grid gap-3 bg-stone-50/70 p-4 rounded-xl border border-stone-200/60">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-stone-700">Business Name</label>
                                        <input type="text" value={storeName} onChange={(e) => updateStoreSettings('name', e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium transition-all" placeholder="Leave blank to omit" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-stone-700">GSTIN</label>
                                        <input type="text" value={storeGstin} onChange={(e) => updateStoreSettings('gstin', e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium font-mono uppercase transition-all" placeholder="Optional" />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-stone-700">Address</label>
                                    <textarea value={storeAddress} onChange={(e) => updateStoreSettings('address', e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium resize-none transition-all" rows="2" placeholder="Business address (optional)"></textarea>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-stone-700">Contact</label>
                                    <input type="text" value={storeContact} onChange={(e) => updateStoreSettings('contact', e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium transition-all" placeholder="Phone or Email (optional)" />
                                </div>
                            </div>
                        </div>

                        {/* Customer Details */}
                        <div className="space-y-3">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 flex items-center gap-2">
                                <User size={14} /> Customer Details
                            </h3>
                            <div className="grid gap-3 bg-stone-50/70 p-4 rounded-xl border border-stone-200/60">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-stone-700">Client Name</label>
                                        <input type="text" value={custName} onChange={(e) => setCustName(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium transition-all" placeholder="Optional" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-stone-700">Client GSTIN</label>
                                        <input type="text" value={custGstin} onChange={(e) => setCustGstin(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium font-mono uppercase transition-all" placeholder="Optional" />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-stone-700">Client Address</label>
                                    <textarea value={custAddr} onChange={(e) => setCustAddr(e.target.value)} className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-sage-500/30 focus:border-sage-500 outline-none text-sm font-medium resize-none transition-all" rows="2" placeholder="Customer billing address (optional)"></textarea>
                                </div>
                            </div>
                        </div>

                        {/* Items */}
                        <div className="space-y-3">
                            <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 flex items-center gap-2">
                                <FileText size={14} /> Invoice Items
                            </h3>
                            <div className="space-y-2.5">
                                {items.map((item, index) => (
                                    <div key={item.id} className="bg-stone-50/70 p-3.5 pt-4 rounded-xl border border-stone-200/70 relative">
                                        <div className="absolute -left-2 -top-2 w-5 h-5 bg-sage-900 text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm border-2 border-white">
                                            {index + 1}
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                            <div className="sm:col-span-5 space-y-1">
                                                <label className="text-[10px] font-bold text-stone-500 uppercase">Description</label>
                                                <input type="text" value={item.desc} onChange={(e) => updateItem(item.id, 'desc', e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg outline-none text-sm font-medium focus:border-sage-500" placeholder="Item name" />
                                            </div>
                                            <div className="sm:col-span-2 space-y-1">
                                                <label className="text-[10px] font-bold text-stone-500 uppercase">Qty</label>
                                                <input type="number" value={item.qty} onChange={(e) => updateItem(item.id, 'qty', e.target.value)} className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded-lg outline-none text-sm font-medium text-center focus:border-sage-500" min="0" placeholder="—" />
                                            </div>
                                            <div className="sm:col-span-3 space-y-1">
                                                <label className="text-[10px] font-bold text-stone-500 uppercase">Rate (₹)</label>
                                                <input type="number" value={item.rate} onChange={(e) => updateItem(item.id, 'rate', e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg outline-none text-sm font-medium text-right focus:border-sage-500" placeholder="0" />
                                            </div>
                                            <div className="sm:col-span-2 space-y-1">
                                                <label className="text-[10px] font-bold text-stone-500 uppercase">GST</label>
                                                <select value={item.gst} onChange={(e) => updateItem(item.id, 'gst', e.target.value)} className="w-full px-1.5 py-1.5 bg-white border border-stone-200 rounded-lg outline-none text-xs font-semibold cursor-pointer focus:border-sage-500">
                                                    <option value="">None</option>
                                                    <option value="0">0%</option>
                                                    <option value="5">5%</option>
                                                    <option value="12">12%</option>
                                                    <option value="18">18%</option>
                                                    <option value="28">28%</option>
                                                </select>
                                            </div>
                                        </div>
                                        {items.length > 1 && (
                                            <button onClick={() => removeItem(item.id)} className="absolute -right-2 -top-2 w-6 h-6 bg-red-100 text-red-500 hover:bg-red-500 hover:text-white rounded-full flex items-center justify-center text-xs shadow-sm border-2 border-white transition-colors">
                                                <Trash2 size={12} />
                                            </button>
                                        )}
                                    </div>
                                ))}

                                <button onClick={addRow} className="w-full py-2.5 border-2 border-dashed border-sage-300 rounded-xl text-sage-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-sage-50 transition-colors">
                                    <Plus size={15} /> Add Item
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right Pane: Invoice Preview */}
                    <div className="flex-1 w-full bg-white/50 backdrop-blur-md rounded-2xl border border-stone-200/80 p-3 sm:p-6 overflow-x-auto print:p-0 print:border-none print:bg-white">
                        <div ref={invoiceRef} className="bg-white p-8 md:p-12 w-[780px] shrink-0 min-h-[960px] flex flex-col shadow-xl rounded-2xl print:shadow-none print:m-0 print:border-none print:p-0 border border-stone-100 mx-auto">

                            {/* Invoice Header */}
                            <div className="flex justify-between items-start border-b-2 border-stone-100 pb-6 mb-6">
                                <div>
                                    {hasStoreDetails ? (
                                        <>
                                            {storeName.trim() && (
                                                <h2 className="text-3xl font-black text-sage-700 uppercase tracking-tight">{storeName}</h2>
                                            )}
                                            {storeAddress.trim() && (
                                                <p className="text-stone-500 max-w-sm mt-2 text-sm leading-relaxed whitespace-pre-line">{storeAddress}</p>
                                            )}
                                            {storeGstin.trim() && (
                                                <div className="mt-3 flex flex-col gap-0.5">
                                                    <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Tax Identification</p>
                                                    <p className="text-sm font-semibold text-stone-700">GSTIN: <span className="text-sage-700 font-mono uppercase">{storeGstin}</span></p>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="text-sm font-bold text-stone-400 uppercase tracking-widest pt-2">
                                            Tax / Billing Invoice
                                        </div>
                                    )}
                                </div>
                                <div className="text-right">
                                    <h1 className="text-4xl font-black text-stone-200 uppercase mb-3 select-none">INVOICE</h1>
                                    <div className="text-sm space-y-1 inline-block text-left border-l-2 border-stone-200 pl-4">
                                        <p><span className="font-bold text-stone-700">Invoice No:</span> <span className="font-mono">{invNo}</span></p>
                                        <p><span className="font-bold text-stone-700">Date:</span> <span>{invDate}</span></p>
                                    </div>
                                </div>
                            </div>

                            {/* Client Info (Only shown if at least one customer field is filled) */}
                            {hasCustomerDetails && (
                                <div className="grid grid-cols-2 gap-8 mb-8">
                                    <div>
                                        <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Bill To:</h4>
                                        {custName.trim() && <p className="font-bold text-xl text-stone-800">{custName}</p>}
                                        {custAddr.trim() && <p className="text-stone-500 text-sm mt-1 whitespace-pre-line leading-relaxed">{custAddr}</p>}
                                        {custGstin.trim() && <p className="text-xs font-mono text-stone-500 mt-2 font-bold uppercase border border-stone-200 inline-block px-2 py-1 rounded">GSTIN: {custGstin}</p>}
                                    </div>
                                    <div className="text-right flex flex-col justify-end items-end">
                                        <span className="bg-sage-50 text-sage-700 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-sage-200">Original Copy</span>
                                    </div>
                                </div>
                            )}

                            {/* Items Table */}
                            <div className="flex-grow">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b-2 border-stone-800">
                                            <th className="py-3.5 font-bold text-stone-700 uppercase text-[10px] tracking-widest">Description</th>
                                            {hasQty && <th className="py-3.5 font-bold text-stone-700 uppercase text-[10px] tracking-widest text-center w-20">Qty</th>}
                                            <th className="py-3.5 font-bold text-stone-700 uppercase text-[10px] tracking-widest text-right w-32">Rate</th>
                                            {hasGst && <th className="py-3.5 font-bold text-stone-700 uppercase text-[10px] tracking-widest text-center w-20">GST %</th>}
                                            <th className="py-3.5 font-bold text-stone-700 uppercase text-[10px] tracking-widest text-right w-32">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleItems.map(item => {
                                            const qtyVal = hasQty ? (item.qty === '' ? 1 : Number(item.qty) || 0) : 1;
                                            const rateVal = Number(item.rate) || 0;
                                            const gstVal = hasGst && item.gst !== '' ? (Number(item.gst) || 0) : 0;
                                            const rowTotal = qtyVal * rateVal;
                                            const rowTax = (rowTotal * gstVal) / 100;
                                            const rowGrand = rowTotal + rowTax;

                                            return (
                                                <tr key={item.id} className="border-b border-stone-100">
                                                    <td className="py-3.5">
                                                        <span className="font-medium text-stone-700 text-sm">{item.desc || '—'}</span>
                                                    </td>
                                                    {hasQty && (
                                                        <td className="py-3.5 text-center text-sm">
                                                            {item.qty !== '' ? item.qty : '—'}
                                                        </td>
                                                    )}
                                                    <td className="py-3.5 text-right text-sm">
                                                        ₹{rateVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                    </td>
                                                    {hasGst && (
                                                        <td className="py-3.5 text-center text-sm">
                                                            {item.gst !== '' ? `${item.gst}%` : '—'}
                                                        </td>
                                                    )}
                                                    <td className="py-3.5 text-right font-bold text-stone-800 text-sm font-mono">
                                                        ₹{rowGrand.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Totals Section */}
                            <div className="mt-10 border-t-2 border-stone-100 pt-6">
                                <div className="flex justify-between items-start gap-6">
                                    {/* Left: Words */}
                                    <div className="flex-1">
                                        <h4 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">Total in Words</h4>
                                        <p className="text-sm font-medium text-stone-600 italic">{numberToWords(grandTotal)} Rupees Only</p>
                                    </div>

                                    {/* Right: Numerical Totals */}
                                    <div className="w-full sm:w-72 space-y-2 shrink-0">
                                        {hasGst && (
                                            <>
                                                <div className="flex justify-between text-stone-500 text-sm px-3">
                                                    <span>Taxable Subtotal</span>
                                                    <span className="font-mono font-medium">₹ {subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                                </div>
                                                <div className="flex justify-between text-stone-500 text-sm px-3">
                                                    <span>Combined GST (Tax)</span>
                                                    <span className="font-mono font-medium">₹ {totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                                </div>
                                            </>
                                        )}

                                        <div className="flex justify-between items-center bg-sage-50 p-4 rounded-xl mt-2 border border-sage-200/70">
                                            <span className="text-base font-black text-stone-900 uppercase tracking-tight">Grand Total</span>
                                            <span className="text-2xl font-black text-sage-700 font-mono tracking-tight">₹ {grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="mt-12 pt-6 border-t border-stone-100 flex justify-between items-end text-[10px]">
                                <div className="text-stone-400 italic">
                                    <p>This is a computer generated invoice. No signature required.</p>
                                    {storeContact.trim() && <p className="mt-1 font-semibold text-stone-500">Contact: {storeContact}</p>}
                                </div>
                                <div className="text-right flex flex-col items-end">
                                    <div className="h-10 w-44 border-b-2 border-dashed border-stone-200 mb-2"></div>
                                    <p className="font-bold text-stone-800 uppercase tracking-widest text-[10px]">Authorized Signatory</p>
                                    {storeName.trim() && (
                                        <p className="text-stone-400 uppercase tracking-widest mt-1 text-[10px]">For {storeName}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Feedback Toast */}
            <div className={`fixed bottom-5 right-5 bg-sage-900 text-white px-5 py-2.5 rounded-xl shadow-xl text-xs font-bold transform transition-all duration-300 z-50 pointer-events-none ${showToast ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'}`}>
                {toastMsg}
            </div>
        </div>
    );
}
