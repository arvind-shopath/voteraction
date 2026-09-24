'use client';

import React, { useState, useEffect } from 'react';
import { getFinanceOverview, createAdminExpense, deleteAdminExpense } from '@/app/actions/finance';
import { 
    Coins, TrendingUp, TrendingDown, Wallet, Plus, Trash2, Calendar, 
    Server, Car, Coffee, Megaphone, HelpCircle, CheckCircle2, 
    AlertCircle, Search, Filter, ArrowUpRight, ArrowDownRight, 
    ShieldCheck, Clock, User, Building, Receipt, RefreshCw, ChevronDown, ChevronUp
} from 'lucide-react';

const CATEGORY_MAP: Record<string, { label: string; icon: any; color: string; bg: string }> = {
    TRAVEL: { label: 'ट्रैवल व फील्ड विज़िट', icon: Car, color: '#3B82F6', bg: '#EFF6FF' },
    VPS_SERVER: { label: 'वीपीएस व क्लाउड सर्वर', icon: Server, color: '#8B5CF6', bg: '#F5F3FF' },
    DAILY: { label: 'दैनिक ऑफिस व फूड', icon: Coffee, color: '#F59E0B', bg: '#FEF3C7' },
    MARKETING: { label: 'मार्केटिंग व प्रमोशन', icon: Megaphone, color: '#EC4899', bg: '#FDF2F8' },
    OTHER: { label: 'अन्य खर्च', icon: HelpCircle, color: '#64748B', bg: '#F1F5F9' }
};

export default function AdminFinancePage() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'overview' | 'candidates' | 'expenses'>('overview');
    const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedCandidateId, setExpandedCandidateId] = useState<number | null>(null);

    // Modal State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [expenseForm, setExpenseForm] = useState({
        title: '',
        amount: '',
        category: 'DAILY',
        expenseDate: new Date().toISOString().split('T')[0],
        paymentMode: 'UPI',
        notes: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        try {
            const res = await getFinanceOverview();
            if (res.success) {
                setData(res);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    const handleCreateExpense = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!expenseForm.title || !expenseForm.amount) return;

        setSubmitting(true);
        try {
            const res = await createAdminExpense({
                title: expenseForm.title,
                amount: parseFloat(expenseForm.amount),
                category: expenseForm.category,
                expenseDate: expenseForm.expenseDate,
                paymentMode: expenseForm.paymentMode,
                notes: expenseForm.notes
            });

            if (res.success) {
                setIsAddModalOpen(false);
                setExpenseForm({
                    title: '',
                    amount: '',
                    category: 'DAILY',
                    expenseDate: new Date().toISOString().split('T')[0],
                    paymentMode: 'UPI',
                    notes: ''
                });
                await loadData();
            } else {
                alert('खर्च दर्ज करने में त्रुटि: ' + res.error);
            }
        } catch (err: any) {
            alert('एरर: ' + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteExpense = async (id: number) => {
        if (!confirm('क्या आप इस खर्च को हटाना चाहते हैं?')) return;
        try {
            const res = await deleteAdminExpense(id);
            if (res.success) {
                await loadData();
            }
        } catch (err: any) {
            alert('हटाने में त्रुटि: ' + err.message);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', flexDirection: 'column', gap: '12px' }}>
                <RefreshCw className="animate-spin" size={36} color="#2563EB" />
                <p style={{ color: '#64748B', fontSize: '15px', fontWeight: 600 }}>फाइनेंशियल डेटा लोड हो रहा है...</p>
            </div>
        );
    }

    const summary = data?.summary || {
        totalDealValue: 0,
        totalInflow: 0,
        totalBalanceDue: 0,
        totalOutflow: 0,
        netBalance: 0,
        categoryTotals: {}
    };

    const candidates = data?.candidates || [];
    const expenses = data?.expenses || [];

    const filteredExpenses = expenses.filter((exp: any) => {
        const matchesCategory = selectedCategory === 'ALL' || exp.category === selectedCategory;
        const matchesSearch = exp.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              (exp.notes && exp.notes.toLowerCase().includes(searchTerm.toLowerCase()));
        return matchesCategory && matchesSearch;
    });

    const filteredCandidates = candidates.filter((c: any) => {
        return c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
               c.assemblyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
               c.party.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const collectionRate = summary.totalDealValue > 0 
        ? Math.round((summary.totalInflow / summary.totalDealValue) * 100) 
        : 0;

    return (
        <div style={{ paddingBottom: '60px', width: '100%', maxWidth: '1280px', margin: '0 auto' }}>
            {/* Top Header */}
            <div style={{ 
                display: 'flex', 
                flexDirection: 'row', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                flexWrap: 'wrap',
                gap: '16px', 
                marginBottom: '28px' 
            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ background: '#EFF6FF', color: '#2563EB', padding: '10px', borderRadius: '14px' }}>
                            <Coins size={28} />
                        </div>
                        <div>
                            <h1 style={{ fontSize: 'clamp(20px, 4vw, 28px)', fontWeight: '900', color: '#0F172A', margin: 0, letterSpacing: '-0.5px' }}>
                                सुपर एडमिन <span style={{ color: '#2563EB' }}>फाइनेंस व खाता प्रबंधन</span>
                            </h1>
                            <p style={{ color: '#64748B', margin: '2px 0 0 0', fontSize: '13px' }}>
                                प्रत्याशी रेवेन्यू, फीस कलेक्शन व निजी खर्चों का स्वचालित लेज़र (100% प्राइवेट)
                            </p>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: '#2563EB',
                            color: 'white',
                            border: 'none',
                            padding: '10px 18px',
                            borderRadius: '12px',
                            fontWeight: '700',
                            fontSize: '14px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
                        }}
                    >
                        <Plus size={18} />
                        नया खर्च जोड़ें
                    </button>
                    <button
                        onClick={loadData}
                        style={{
                            background: 'white',
                            color: '#475569',
                            border: '1px solid #E2E8F0',
                            padding: '10px',
                            borderRadius: '12px',
                            cursor: 'pointer'
                        }}
                        title="रिफ्रेश करें"
                    >
                        <RefreshCw size={18} />
                    </button>
                </div>
            </div>

            {/* 4 Core KPI Summary Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                gap: '16px',
                marginBottom: '28px'
            }}>
                {/* 1. Inflow / Revenue */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '20px',
                    padding: '20px',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>कुल प्राप्त राशि (Inflow)</span>
                        <div style={{ background: '#ECFDF5', color: '#10B981', padding: '6px', borderRadius: '10px' }}>
                            <TrendingUp size={20} />
                        </div>
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', marginBottom: '6px' }}>
                        ₹{summary.totalInflow.toLocaleString('en-IN')}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#64748B' }}>
                        <span>कुल अनुबंध: ₹{summary.totalDealValue.toLocaleString('en-IN')}</span>
                        <span style={{ fontWeight: '700', color: '#10B981' }}>{collectionRate}% प्राप्त</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: '#F1F5F9', borderRadius: '4px', marginTop: '8px', overflow: 'hidden' }}>
                        <div style={{ width: `${collectionRate}%`, height: '100%', background: '#10B981', borderRadius: '4px' }} />
                    </div>
                </div>

                {/* 2. Balance Due */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '20px',
                    padding: '20px',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>लंबित बकाया (Receivables)</span>
                        <div style={{ background: '#FFFBEB', color: '#F59E0B', padding: '6px', borderRadius: '10px' }}>
                            <Clock size={20} />
                        </div>
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: '900', color: '#D97706', marginBottom: '6px' }}>
                        ₹{summary.totalBalanceDue.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748B' }}>
                        कैंडिडेट्स की आगामी किस्तों से शेष
                    </div>
                </div>

                {/* 3. Outflow / Admin Expenses */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '20px',
                    padding: '20px',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>कुल एडमिन खर्च (Outflow)</span>
                        <div style={{ background: '#FEF2F2', color: '#EF4444', padding: '6px', borderRadius: '10px' }}>
                            <TrendingDown size={20} />
                        </div>
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: '900', color: '#DC2626', marginBottom: '6px' }}>
                        ₹{summary.totalOutflow.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748B' }}>
                        ट्रैवल, सर्वर, मार्केटिंग व दैनिक व्यय
                    </div>
                </div>

                {/* 4. Net Profit / Balance */}
                <div style={{
                    background: summary.netBalance >= 0 ? 'rgba(240, 253, 244, 0.9)' : 'rgba(254, 242, 242, 0.9)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '20px',
                    padding: '20px',
                    border: `1.5px solid ${summary.netBalance >= 0 ? '#BBF7D0' : '#FECACA'}`,
                    boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: summary.netBalance >= 0 ? '#15803D' : '#B91C1C' }}>
                            शुद्ध बचत / लाभ (Net Balance)
                        </span>
                        <div style={{ background: summary.netBalance >= 0 ? '#DCFCE7' : '#FEE2E2', color: summary.netBalance >= 0 ? '#16A34A' : '#DC2626', padding: '6px', borderRadius: '10px' }}>
                            <Wallet size={20} />
                        </div>
                    </div>
                    <div style={{ fontSize: '26px', fontWeight: '900', color: summary.netBalance >= 0 ? '#15803D' : '#B91C1C', marginBottom: '6px' }}>
                        ₹{summary.netBalance.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '12px', color: summary.netBalance >= 0 ? '#166534' : '#991B1B', fontWeight: '600' }}>
                        {summary.netBalance >= 0 ? '✓ लाभ में संचालित' : '⚠ नकारात्मक बैलेंस'}
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{
                display: 'flex',
                gap: '8px',
                borderBottom: '1px solid #E2E8F0',
                marginBottom: '24px',
                overflowX: 'auto',
                paddingBottom: '4px'
            }}>
                {[
                    { id: 'overview', label: '📊 फाइनेंशियल ओवरव्यू व P&L', count: null },
                    { id: 'candidates', label: '🏛️ प्रत्याशी रेवेन्यू व खाते', count: candidates.length },
                    { id: 'expenses', label: '💸 एडमिन खर्च लेज़र', count: expenses.length }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        style={{
                            padding: '12px 20px',
                            borderRadius: '12px 12px 0 0',
                            border: 'none',
                            background: activeTab === tab.id ? '#2563EB' : 'transparent',
                            color: activeTab === tab.id ? 'white' : '#64748B',
                            fontWeight: '700',
                            fontSize: '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {tab.label}
                        {tab.count !== null && (
                            <span style={{
                                background: activeTab === tab.id ? 'rgba(255,255,255,0.25)' : '#F1F5F9',
                                color: activeTab === tab.id ? 'white' : '#475569',
                                padding: '2px 8px',
                                borderRadius: '10px',
                                fontSize: '11px',
                                fontWeight: '800'
                            }}>
                                {tab.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* TAB 1: OVERVIEW & P&L */}
            {activeTab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 450px), 1fr))', gap: '24px' }}>
                    {/* Category Expense Breakdown */}
                    <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', padding: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                        <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0F172A', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Filter size={18} color="#2563EB" />
                            एडमिन व्यय वर्गीकरण (Expense Categories)
                        </h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {Object.entries(CATEGORY_MAP).map(([key, cat]) => {
                                const Icon = cat.icon;
                                const amount = summary.categoryTotals[key] || 0;
                                const pct = summary.totalOutflow > 0 ? Math.round((amount / summary.totalOutflow) * 100) : 0;

                                return (
                                    <div key={key} style={{ padding: '12px 14px', borderRadius: '14px', background: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{ background: cat.bg, color: cat.color, padding: '8px', borderRadius: '10px' }}>
                                                    <Icon size={18} />
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B' }}>{cat.label}</div>
                                                    <div style={{ fontSize: '12px', color: '#64748B' }}>{pct}% कुल व्यय का</div>
                                                </div>
                                            </div>
                                            <div style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A' }}>
                                                ₹{amount.toLocaleString('en-IN')}
                                            </div>
                                        </div>
                                        <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{ width: `${pct}%`, height: '100%', background: cat.color, borderRadius: '4px' }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Top Inflow Highlights */}
                    <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', padding: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                        <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0F172A', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Building size={18} color="#10B981" />
                            प्रमुख प्रत्याशी कलेक्शन स्थिति
                        </h3>

                        {candidates.length === 0 ? (
                            <p style={{ color: '#94A3B8', fontSize: '14px', textAlign: 'center', padding: '30px' }}>कोई प्रत्याशी डेटा उपलब्ध नहीं है।</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {candidates.slice(0, 6).map((c: any) => (
                                    <div key={c.id} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '12px 14px',
                                        borderRadius: '12px',
                                        border: '1px solid #F1F5F9',
                                        background: '#FAFAFA'
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: '800', color: '#0F172A', fontSize: '14px' }}>{c.name}</div>
                                            <div style={{ fontSize: '12px', color: '#64748B' }}>{c.assemblyName} ({c.party})</div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontWeight: '800', color: '#10B981', fontSize: '14px' }}>
                                                ₹{c.totalPaid.toLocaleString('en-IN')} <span style={{ fontSize: '11px', color: '#64748B' }}>/ ₹{c.dealPrice.toLocaleString('en-IN')}</span>
                                            </div>
                                            <div style={{ fontSize: '11px', color: c.balanceDue > 0 ? '#D97706' : '#10B981', fontWeight: '700' }}>
                                                {c.balanceDue > 0 ? `बकाया: ₹${c.balanceDue.toLocaleString('en-IN')}` : '✓ पूर्ण भुगतान'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 2: CANDIDATE REVENUE & LEDGERS */}
            {activeTab === 'candidates' && (
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', padding: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                        <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                            प्रत्याशीवार अनुबंध व भुगतान लेज़र ({filteredCandidates.length})
                        </h3>
                        <div style={{ position: 'relative', width: '260px' }}>
                            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                            <input
                                type="text"
                                placeholder="प्रत्याशी या विधानसभा खोजें..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px 8px 36px',
                                    borderRadius: '10px',
                                    border: '1px solid #E2E8F0',
                                    fontSize: '13px',
                                    outline: 'none'
                                }}
                            />
                        </div>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #F1F5F9', background: '#F8FAFC' }}>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>प्रत्याशी व विधानसभा</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>डील वैल्यू</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>प्राप्त राशि</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>बकाया राशि</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>अंतिम भुगतान</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>विवरण</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCandidates.map((c: any) => {
                                    const isExpanded = expandedCandidateId === c.id;
                                    return (
                                        <React.Fragment key={c.id}>
                                            <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                                                <td style={{ padding: '14px' }}>
                                                    <div style={{ fontWeight: '800', color: '#0F172A', fontSize: '14px' }}>{c.name}</div>
                                                    <div style={{ fontSize: '12px', color: '#64748B' }}>{c.assemblyName} ({c.party})</div>
                                                </td>
                                                <td style={{ padding: '14px', fontWeight: '800', color: '#1E293B', fontSize: '14px' }}>
                                                    ₹{c.dealPrice.toLocaleString('en-IN')}
                                                </td>
                                                <td style={{ padding: '14px', fontWeight: '800', color: '#10B981', fontSize: '14px' }}>
                                                    ₹{c.totalPaid.toLocaleString('en-IN')}
                                                </td>
                                                <td style={{ padding: '14px' }}>
                                                    <span style={{
                                                        padding: '4px 10px',
                                                        borderRadius: '8px',
                                                        fontSize: '12px',
                                                        fontWeight: '800',
                                                        background: c.balanceDue > 0 ? '#FEF3C7' : '#DCFCE7',
                                                        color: c.balanceDue > 0 ? '#B45309' : '#15803D'
                                                    }}>
                                                        ₹{c.balanceDue.toLocaleString('en-IN')}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '14px', fontSize: '13px', color: '#475569' }}>
                                                    {c.lastPaymentDate ? new Date(c.lastPaymentDate).toLocaleDateString('hi-IN') : 'कोई नहीं'}
                                                    {c.lastPaymentAmount > 0 && <span style={{ color: '#10B981', fontSize: '11px', display: 'block' }}>₹{c.lastPaymentAmount.toLocaleString('en-IN')}</span>}
                                                </td>
                                                <td style={{ padding: '14px' }}>
                                                    <button
                                                        onClick={() => setExpandedCandidateId(isExpanded ? null : c.id)}
                                                        style={{
                                                            background: isExpanded ? '#EFF6FF' : '#F8FAFC',
                                                            color: isExpanded ? '#2563EB' : '#64748B',
                                                            border: '1px solid #E2E8F0',
                                                            padding: '6px 12px',
                                                            borderRadius: '8px',
                                                            fontSize: '12px',
                                                            fontWeight: '700',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        पेमेंट्स ({c.paymentsCount})
                                                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                    </button>
                                                </td>
                                            </tr>

                                            {/* Expanded Payment History */}
                                            {isExpanded && (
                                                <tr style={{ background: '#F8FAFC' }}>
                                                    <td colSpan={6} style={{ padding: '16px 20px' }}>
                                                        <div style={{ background: 'white', borderRadius: '12px', padding: '16px', border: '1px solid #E2E8F0' }}>
                                                            <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: '800', color: '#334155' }}>
                                                                {c.name} - भुगतान व किस्त इतिहास
                                                            </h4>
                                                            {c.payments.length === 0 ? (
                                                                <p style={{ color: '#94A3B8', fontSize: '12px', margin: 0 }}>कोई भुगतान रिकॉर्ड दर्ज नहीं है।</p>
                                                            ) : (
                                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                                                                    {c.payments.map((p: any) => (
                                                                        <div key={p.id} style={{ padding: '10px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                                                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', color: '#10B981', fontSize: '13px' }}>
                                                                                <span>₹{p.amount.toLocaleString('en-IN')}</span>
                                                                                <span style={{ fontSize: '11px', color: '#64748B' }}>{p.paymentMode}</span>
                                                                            </div>
                                                                            <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                                                                                {new Date(p.paymentDate).toLocaleDateString('hi-IN')}
                                                                            </div>
                                                                            {p.referenceNo && <div style={{ fontSize: '10px', color: '#94A3B8' }}>Ref: {p.referenceNo}</div>}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 3: ADMIN EXPENSE TRACKER */}
            {activeTab === 'expenses' && (
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', padding: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                    {/* Category Filter Pills & Search */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                            <button
                                onClick={() => setSelectedCategory('ALL')}
                                style={{
                                    padding: '6px 14px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: selectedCategory === 'ALL' ? '#2563EB' : '#F1F5F9',
                                    color: selectedCategory === 'ALL' ? 'white' : '#475569',
                                    fontWeight: '700',
                                    fontSize: '12px',
                                    cursor: 'pointer'
                                }}
                            >
                                सभी ({expenses.length})
                            </button>
                            {Object.entries(CATEGORY_MAP).map(([key, cat]) => (
                                <button
                                    key={key}
                                    onClick={() => setSelectedCategory(key)}
                                    style={{
                                        padding: '6px 14px',
                                        borderRadius: '10px',
                                        border: 'none',
                                        background: selectedCategory === key ? cat.color : '#F1F5F9',
                                        color: selectedCategory === key ? 'white' : '#475569',
                                        fontWeight: '700',
                                        fontSize: '12px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ position: 'relative', width: '240px' }}>
                            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '10px' }} />
                            <input
                                type="text"
                                placeholder="खर्च खोजें..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px 8px 36px',
                                    borderRadius: '10px',
                                    border: '1px solid #E2E8F0',
                                    fontSize: '13px',
                                    outline: 'none'
                                }}
                            />
                        </div>
                    </div>

                    {/* Expense Table */}
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #F1F5F9', background: '#F8FAFC' }}>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>तारीख</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>खर्च का विवरण (Title)</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>कैटेगरी</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>भुगतान मोड</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>राशि</th>
                                    <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: '800', color: '#64748B', textAlign: 'right' }}>एक्शन</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredExpenses.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#94A3B8', fontSize: '14px' }}>
                                            कोई खर्च रिकॉर्ड नहीं मिला। ऊपर "नया खर्च जोड़ें" बटन से खर्च दर्ज करें।
                                        </td>
                                    </tr>
                                ) : (
                                    filteredExpenses.map((exp: any) => {
                                        const cat = CATEGORY_MAP[exp.category] || CATEGORY_MAP.OTHER;
                                        const Icon = cat.icon;

                                        return (
                                            <tr key={exp.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                                <td style={{ padding: '14px', fontSize: '13px', color: '#64748B', whiteSpace: 'nowrap' }}>
                                                    {new Date(exp.expenseDate).toLocaleDateString('hi-IN')}
                                                </td>
                                                <td style={{ padding: '14px' }}>
                                                    <div style={{ fontWeight: '800', color: '#0F172A', fontSize: '14px' }}>{exp.title}</div>
                                                    {exp.notes && <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>{exp.notes}</div>}
                                                </td>
                                                <td style={{ padding: '14px' }}>
                                                    <span style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        padding: '4px 10px',
                                                        borderRadius: '8px',
                                                        fontSize: '12px',
                                                        fontWeight: '700',
                                                        background: cat.bg,
                                                        color: cat.color
                                                    }}>
                                                        <Icon size={14} />
                                                        {cat.label}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '14px', fontSize: '13px', color: '#475569' }}>
                                                    {exp.paymentMode}
                                                </td>
                                                <td style={{ padding: '14px', fontWeight: '900', color: '#DC2626', fontSize: '15px' }}>
                                                    ₹{Number(exp.amount).toLocaleString('en-IN')}
                                                </td>
                                                <td style={{ padding: '14px', textAlign: 'right' }}>
                                                    <button
                                                        onClick={() => handleDeleteExpense(exp.id)}
                                                        style={{
                                                            background: '#FEE2E2',
                                                            color: '#DC2626',
                                                            border: 'none',
                                                            padding: '6px 10px',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer'
                                                        }}
                                                        title="डिलीट करें"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ADD EXPENSE MODAL */}
            {isAddModalOpen && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.6)',
                    backdropFilter: 'blur(4px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        width: '100%',
                        maxWidth: '500px',
                        padding: '28px',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                        border: '1px solid #E2E8F0'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0F172A' }}>
                                💸 नया निजी खर्च दर्ज करें
                            </h3>
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                style={{ background: '#F1F5F9', border: 'none', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleCreateExpense} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                                    खर्च का शीर्षक / विवरण *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="उदा. लखनऊ ट्रैवल डीजल / गूगल क्लाउड सर्वर बिल"
                                    value={expenseForm.title}
                                    onChange={e => setExpenseForm({ ...expenseForm, title: e.target.value })}
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                                        राशि (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        step="any"
                                        placeholder="₹ राशि"
                                        value={expenseForm.amount}
                                        onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                                        style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                                        तारीख *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={expenseForm.expenseDate}
                                        onChange={e => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                                        style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none' }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                                        कैटेगरी *
                                    </label>
                                    <select
                                        value={expenseForm.category}
                                        onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })}
                                        style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none', background: 'white' }}
                                    >
                                        <option value="TRAVEL">🚗 ट्रैवल व फील्ड विज़िट</option>
                                        <option value="VPS_SERVER">☁️ वीपीएस व क्लाउड सर्वर</option>
                                        <option value="DAILY">☕ दैनिक ऑफिस व फूड</option>
                                        <option value="MARKETING">📢 मार्केटिंग व प्रमोशन</option>
                                        <option value="OTHER">🛠️ अन्य खर्च</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                                        भुगतान माध्यम *
                                    </label>
                                    <select
                                        value={expenseForm.paymentMode}
                                        onChange={e => setExpenseForm({ ...expenseForm, paymentMode: e.target.value })}
                                        style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none', background: 'white' }}
                                    >
                                        <option value="UPI">UPI / PhonePe / GPay</option>
                                        <option value="CASH">कैश (Cash)</option>
                                        <option value="BANK_TRANSFER">बैंक ट्रांसफर / NEFT</option>
                                        <option value="CARD">क्रेडिट / डेबिट कार्ड</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                                    अतिरिक्त टिप्पणी / नोट्स (वैकल्पिक)
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="बिल नंबर या रसीद संदर्भ..."
                                    value={expenseForm.notes}
                                    onChange={e => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #CBD5E1', background: 'white', color: '#475569', fontWeight: '700', cursor: 'pointer' }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{ flex: 2, padding: '12px', borderRadius: '12px', border: 'none', background: '#2563EB', color: 'white', fontWeight: '700', cursor: 'pointer' }}
                                >
                                    {submitting ? 'दर्ज हो रहा है...' : 'सुरक्षित सेव करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
