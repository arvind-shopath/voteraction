'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { 
    Wallet, Plus, Download, Trash2, Calendar, FileText, 
    CheckCircle2, AlertCircle, TrendingUp, Building, Car, Megaphone, 
    Coffee, Smartphone, Package, Search, Filter, RefreshCw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { getEciExpenses, addEciExpense, deleteEciExpense } from '@/app/actions/voters';

const EXPENSE_CATEGORIES = [
    { id: 'vehicle_fuel', labelHi: 'वाहन व ईंधन (Vehicle & Fuel)', icon: Car, color: '#3B82F6' },
    { id: 'publicity_material', labelHi: 'प्रचार सामग्री (Banners/Posters/Flags)', icon: Megaphone, color: '#EC4899' },
    { id: 'rally_tent_sound', labelHi: 'रैली, टेंट व लाउडस्पीकर (Rally/Stage/Sound)', icon: Building, color: '#8B5CF6' },
    { id: 'refreshments', labelHi: 'जलपान व भोजन (Refreshments & Food)', icon: Coffee, color: '#F59E0B' },
    { id: 'digital_social', labelHi: 'डिजिटल व सोशल मीडिया (Digital/SMS/Ads)', icon: Smartphone, color: '#06B6D4' },
    { id: 'office_admin', labelHi: 'कार्यालय व प्रशासनिक (Office & Admin)', icon: FileText, color: '#10B981' },
    { id: 'other', labelHi: 'अन्य चुनावी खर्च (Miscellaneous)', icon: Package, color: '#64748B' }
];

const ECI_LEGAL_LIMIT = 4000000; // ₹40,00,000 standard Assembly limit

export default function ExpensesPage() {
    const { data: session }: any = useSession();
    const assemblyId = session?.user?.assemblyId;
    const userRole = session?.user?.role;

    const [loading, setLoading] = useState(true);
    const [expenses, setExpenses] = useState<any[]>([]);
    const [totalSpent, setTotalSpent] = useState(0);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [searchFilter, setSearchFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');

    const [formData, setFormData] = useState({
        expenseDate: new Date().toISOString().split('T')[0],
        category: 'vehicle_fuel',
        subCategory: '',
        amount: '',
        vendorName: '',
        billVoucherNo: '',
        billPhotoUrl: '',
        paymentMode: 'cash',
        notes: ''
    });

    const loadData = async () => {
        if (!assemblyId) return;
        setLoading(true);
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            if (isOffline) {
                const cached = localStorage.getItem('va_expenses_cache');
                if (cached) {
                    try {
                        const parsed = JSON.parse(cached);
                        setExpenses(parsed.expenses || []);
                        setTotalSpent(parsed.totalSpent || 0);
                        setLoading(false);
                        return;
                    } catch {}
                }
            }

            const res = await getEciExpenses(assemblyId);
            setExpenses(res.expenses || []);
            setTotalSpent(res.totalSpent || 0);
            try {
                localStorage.setItem('va_expenses_cache', JSON.stringify({
                    expenses: res.expenses || [],
                    totalSpent: res.totalSpent || 0
                }));
            } catch {}
        } catch (e) {
            console.error('Failed to load expenses:', e);
            try {
                const cached = localStorage.getItem('va_expenses_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    setExpenses(parsed.expenses || []);
                    setTotalSpent(parsed.totalSpent || 0);
                }
            } catch {}
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [assemblyId]);

    const handleAddExpense = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.amount || parseFloat(formData.amount) <= 0) {
            alert('कृपया वैध खर्च राशि दर्ज करें।');
            return;
        }

        setSaving(true);
        try {
            await addEciExpense({
                assemblyId,
                expenseDate: formData.expenseDate,
                category: formData.category,
                subCategory: formData.subCategory,
                amount: parseFloat(formData.amount),
                vendorName: formData.vendorName,
                billVoucherNo: formData.billVoucherNo,
                billPhotoUrl: formData.billPhotoUrl,
                paymentMode: formData.paymentMode,
                notes: formData.notes
            });
            setIsAddModalOpen(false);
            setFormData({
                expenseDate: new Date().toISOString().split('T')[0],
                category: 'vehicle_fuel',
                subCategory: '',
                amount: '',
                vendorName: '',
                billVoucherNo: '',
                billPhotoUrl: '',
                paymentMode: 'cash',
                notes: ''
            });
            await loadData();
        } catch (err: any) {
            alert('खर्च दर्ज करने में त्रुटि: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('क्या आप वाकई इस खर्च रिकॉर्ड को हटाना चाहते हैं?')) return;
        try {
            await deleteEciExpense(id);
            await loadData();
        } catch (e: any) {
            alert('हटाने में त्रुटि: ' + e.message);
        }
    };

    const handleExportEciExcel = () => {
        if (expenses.length === 0) {
            alert('एक्सपोर्ट के लिए कोई डेटा नहीं है।');
            return;
        }

        const formatted = expenses.map((exp, idx) => {
            const catObj = EXPENSE_CATEGORIES.find(c => c.id === exp.category);
            return {
                'क्र० सं०': idx + 1,
                'व्यय की तिथि': new Date(exp.expenseDate).toLocaleDateString('hi-IN'),
                'व्यय की मद / श्रेणी': catObj?.labelHi || exp.category,
                'उप-विवरण': exp.subCategory || '-',
                'राशि (₹)': exp.amount,
                'भुगतान का प्रकार': exp.paymentMode === 'cash' ? 'नकद (Cash)' : exp.paymentMode === 'upi' ? 'UPI' : exp.paymentMode === 'bank_transfer' ? 'बैंक ट्रांसफर' : 'चेक',
                'बिल / वाउचर सं०': exp.billVoucherNo || '-',
                'वेंडर / पाने वाले का नाम': exp.vendorName || '-',
                'रिमार्क्स / विवरण': exp.notes || '-'
            };
        });

        const ws = XLSX.utils.json_to_sheet(formatted);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'ECI Shadow Register');
        XLSX.writeFile(wb, `ECI_Expense_Register_Assembly_${assemblyId}_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const filteredExpenses = expenses.filter(exp => {
        if (categoryFilter !== 'ALL' && exp.category !== categoryFilter) return false;
        if (searchFilter.trim()) {
            const q = searchFilter.toLowerCase();
            const vName = (exp.vendorName || '').toLowerCase();
            const bNo = (exp.billVoucherNo || '').toLowerCase();
            const nts = (exp.notes || '').toLowerCase();
            const sub = (exp.subCategory || '').toLowerCase();
            if (!vName.includes(q) && !bNo.includes(q) && !nts.includes(q) && !sub.includes(q)) return false;
        }
        return true;
    });

    const percentUsed = Math.min(100, Math.round((totalSpent / ECI_LEGAL_LIMIT) * 100));
    const remainingBudget = Math.max(0, ECI_LEGAL_LIMIT - totalSpent);

    return (
        <div style={{ padding: '24px 20px 100px 20px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'var(--font-geist-sans)' }}>
            
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Wallet className="text-teal-600" size={28} />
                        चुनावी खर्च ट्रैकर (ECI Expense Register)
                    </h1>
                    <p style={{ fontSize: '13px', color: '#64748B', marginTop: '4px' }}>
                        चुनाव आयोग (ECI) के शैडो ऑब्जर्वर रजिस्टर व कानूनी सीमा के अनुसार तारीख-वार खर्च प्रबंधन
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                        onClick={handleExportEciExcel}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 16px', background: '#0D9488', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '13px', cursor: 'pointer', boxShadow: '0 4px 10px rgba(13,148,136,0.2)' }}
                    >
                        <Download size={16} /> <span>ECI रजिस्टर (Excel)</span>
                    </button>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 18px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '13px', cursor: 'pointer', boxShadow: '0 4px 10px rgba(37,99,235,0.2)' }}
                    >
                        <Plus size={16} /> <span>+ नया खर्च जोड़ें</span>
                    </button>
                </div>
            </div>

            {/* Top Budget Progress Meter */}
            <div style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', borderRadius: '20px', padding: '24px', color: 'white', marginBottom: '28px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                    <div>
                        <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>ECI कानूनी सीमा (Max Limit)</div>
                        <div style={{ fontSize: '26px', fontWeight: 900, marginTop: '4px' }}>₹{ECI_LEGAL_LIMIT.toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#38BDF8', fontWeight: 700, textTransform: 'uppercase' }}>कुल दर्ज खर्च (Total Spent)</div>
                        <div style={{ fontSize: '26px', fontWeight: 900, color: '#38BDF8', marginTop: '4px' }}>₹{totalSpent.toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#4ADE80', fontWeight: 700, textTransform: 'uppercase' }}>शेष कानूनी बजट (Remaining)</div>
                        <div style={{ fontSize: '26px', fontWeight: 900, color: remainingBudget < 500000 ? '#F87171' : '#4ADE80', marginTop: '4px' }}>₹{remainingBudget.toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#FCD34D', fontWeight: 700, textTransform: 'uppercase' }}>सीमा उपयोग (Budget Used)</div>
                        <div style={{ fontSize: '26px', fontWeight: 900, color: percentUsed > 85 ? '#F87171' : '#FCD34D', marginTop: '4px' }}>{percentUsed}%</div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div style={{ width: '100%', height: '10px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{
                        width: `${percentUsed}%`,
                        height: '100%',
                        background: percentUsed > 90 ? '#EF4444' : percentUsed > 75 ? '#F59E0B' : 'linear-gradient(90deg, #10B981, #38BDF8)',
                        borderRadius: '10px',
                        transition: 'width 0.5s ease'
                    }} />
                </div>
            </div>

            {/* Filter Bar */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
                <div style={{ flex: '1', minWidth: '240px', position: 'relative' }}>
                    <Search style={{ position: 'absolute', left: '14px', top: '12px', color: '#94A3B8' }} size={16} />
                    <input
                        type="text"
                        placeholder="खर्च खोजें (वेंडर, वाउचर नंबर, विवरण)..."
                        value={searchFilter}
                        onChange={e => setSearchFilter(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px 10px 40px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px', background: 'white', outline: 'none' }}
                    />
                </div>
                <div style={{ minWidth: '200px' }}>
                    <select
                        value={categoryFilter}
                        onChange={e => setCategoryFilter(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700, background: 'white', outline: 'none' }}
                    >
                        <option value="ALL">सभी खर्च श्रेणियां ({expenses.length})</option>
                        {EXPENSE_CATEGORIES.map(c => (
                            <option key={c.id} value={c.id}>{c.labelHi}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Expense Table */}
            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                {loading ? (
                    <div style={{ padding: '60px', textAlign: 'center', color: '#64748B' }}>
                        <RefreshCw className="animate-spin" size={24} style={{ margin: '0 auto 10px' }} />
                        खर्च डेटा लोड हो रहा है...
                    </div>
                ) : filteredExpenses.length === 0 ? (
                    <div style={{ padding: '60px', textAlign: 'center', color: '#64748B' }}>
                        <Wallet size={36} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                        <p style={{ fontWeight: 700, fontSize: '15px' }}>कोई चुनावी खर्च रिकॉर्ड नहीं मिला।</p>
                        <p style={{ fontSize: '13px', marginTop: '4px' }}>'+ नया खर्च जोड़ें' बटन पर क्लिक करके पहला खर्च दर्ज करें।</p>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: 800 }}>
                                    <th style={{ padding: '14px 16px' }}>क्र०</th>
                                    <th style={{ padding: '14px 16px' }}>तारीख</th>
                                    <th style={{ padding: '14px 16px' }}>श्रेणी व विवरण</th>
                                    <th style={{ padding: '14px 16px' }}>वेंडर / पाने वाला</th>
                                    <th style={{ padding: '14px 16px' }}>वाउचर सं० / माध्यम</th>
                                    <th style={{ padding: '14px 16px', textAlign: 'right' }}>राशि (₹)</th>
                                    <th style={{ padding: '14px 16px', textAlign: 'center' }}>कार्रवाई</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredExpenses.map((exp, idx) => {
                                    const catObj = EXPENSE_CATEGORIES.find(c => c.id === exp.category);
                                    const IconComponent = catObj?.icon || Package;
                                    return (
                                        <tr key={exp.id} style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.2s' }}>
                                            <td style={{ padding: '14px 16px', color: '#94A3B8', fontWeight: 700 }}>{idx + 1}</td>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: '#1E293B', whiteSpace: 'nowrap' }}>
                                                {new Date(exp.expenseDate).toLocaleDateString('hi-IN')}
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <div style={{ padding: '6px', borderRadius: '8px', background: `${catObj?.color || '#64748B'}15`, color: catObj?.color || '#64748B' }}>
                                                        <IconComponent size={16} />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: 800, color: '#0F172A' }}>{catObj?.labelHi.split('(')[0]}</div>
                                                        {exp.subCategory && <div style={{ fontSize: '11px', color: '#64748B' }}>{exp.subCategory}</div>}
                                                        {exp.notes && <div style={{ fontSize: '11px', color: '#94A3B8', fontStyle: 'italic' }}>{exp.notes}</div>}
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '14px 16px', fontWeight: 700, color: '#334155' }}>
                                                {exp.vendorName || '-'}
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ fontWeight: 700, color: '#0D9488' }}>{exp.billVoucherNo || '-'}</div>
                                                <div style={{ fontSize: '11px', color: '#64748B', textTransform: 'capitalize' }}>{exp.paymentMode}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 900, fontSize: '15px', color: '#0F172A' }}>
                                                ₹{exp.amount.toLocaleString('en-IN')}
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                                                <button
                                                    onClick={() => handleDelete(exp.id)}
                                                    style={{ padding: '6px', background: '#FEE2E2', border: 'none', borderRadius: '8px', color: '#EF4444', cursor: 'pointer' }}
                                                    title="हटाएं"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Expense Modal */}
            {isAddModalOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }}>
                    <div style={{ background: 'white', width: '100%', maxWidth: '540px', borderRadius: '20px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Plus size={20} color="#2563EB" /> नया चुनावी खर्च जोड़ें
                            </h2>
                            <button onClick={() => setIsAddModalOpen(false)} style={{ border: 'none', background: '#F1F5F9', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}>✕</button>
                        </div>

                        <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>खर्च की तिथि (Expense Date) *</label>
                                <input
                                    type="date"
                                    required
                                    value={formData.expenseDate}
                                    onChange={e => setFormData({ ...formData, expenseDate: e.target.value })}
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>खर्च श्रेणी (ECI Category) *</label>
                                <select
                                    required
                                    value={formData.category}
                                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', fontWeight: 700 }}
                                >
                                    {EXPENSE_CATEGORIES.map(c => (
                                        <option key={c.id} value={c.id}>{c.labelHi}</option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>राशि (Amount ₹) *</label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        placeholder="उदा. 15000"
                                        value={formData.amount}
                                        onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', fontWeight: 800 }}
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>भुगतान माध्यम</label>
                                    <select
                                        value={formData.paymentMode}
                                        onChange={e => setFormData({ ...formData, paymentMode: e.target.value })}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
                                    >
                                        <option value="cash">नकद (Cash)</option>
                                        <option value="upi">UPI / ऑनलाइन</option>
                                        <option value="bank_transfer">बैंक ट्रांसफर (RTGS/NEFT)</option>
                                        <option value="cheque">चेक (Cheque)</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>वेंडर / व्यक्ति का नाम</label>
                                    <input
                                        type="text"
                                        placeholder="उदा. राधे टेंट हाउस"
                                        value={formData.vendorName}
                                        onChange={e => setFormData({ ...formData, vendorName: e.target.value })}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>बिल / वाउचर सं०</label>
                                    <input
                                        type="text"
                                        placeholder="उदा. VCH-042"
                                        value={formData.billVoucherNo}
                                        onChange={e => setFormData({ ...formData, billVoucherNo: e.target.value })}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>मद का उप-विवरण / नोट्स</label>
                                <textarea
                                    rows={2}
                                    placeholder="उदा. 4 गाड़ियां ईंधन व साउंड सिस्टम रैली के लिए"
                                    value={formData.notes}
                                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none', resize: 'none' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    style={{ flex: 1, padding: '12px', background: '#F1F5F9', color: '#475569', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer' }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{ flex: 2, padding: '12px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 800, cursor: 'pointer' }}
                                >
                                    {saving ? 'दर्ज हो रहा है...' : '✓ खर्च दर्ज करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
