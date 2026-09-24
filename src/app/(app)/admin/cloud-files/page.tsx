'use client';

import React, { useState, useEffect } from 'react';
import { getCloudFiles, deleteCloudFileAction, getCandidatesForFileFilter } from '@/app/actions/cloud-files';
import {
    HardDrive, FileText, Download, Trash2, Search,
    RefreshCw, Loader2, User2
} from 'lucide-react';

export default function SuperAdminCloudFilesPage() {
    const [files, setFiles] = useState<any[]>([]);
    const [candidates, setCandidates] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedUserId, setSelectedUserId] = useState<number>(0);
    const [search, setSearch] = useState('');

    const loadData = async () => {
        setLoading(true);
        try {
            const [fileList, candidateList] = await Promise.all([
                getCloudFiles(selectedUserId || undefined),
                getCandidatesForFileFilter()
            ]);
            setFiles(fileList);
            setCandidates(candidateList);
        } catch (err) {
            console.error('Failed to load data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [selectedUserId]);

    const handleDelete = async (id: string) => {
        if (!confirm('क्या आप इस फाइल को Google Drive से स्थायी रूप से हटाना चाहते हैं?')) return;
        try {
            await deleteCloudFileAction(id);
            setFiles(prev => prev.filter(f => f.id !== id));
        } catch (err: any) {
            alert('हटाने में त्रुटि: ' + (err.message || 'Error'));
        }
    };

    const formatBytes = (bytes: number) => {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    const filteredFiles = files.filter((f: any) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return f.fileName.toLowerCase().includes(q) || (f.uploaderName && f.uploaderName.toLowerCase().includes(q));
    });

    const filesByCategory = filteredFiles.reduce((acc: any, f: any) => {
        const cat = f.category || 'अन्य';
        if (!acc[cat]) acc[cat] = 0;
        acc[cat]++;
        return acc;
    }, {});

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px 60px' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: '#F1F5F9', padding: '10px', borderRadius: '14px' }}>
                        <HardDrive size={24} color="#0F172A" />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '22px', fontWeight: 950, color: '#0F172A', margin: 0 }}>
                            क्लाउड फाइलें — Google Drive Hub
                        </h1>
                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, margin: '2px 0 0' }}>
                            सभी प्रत्याशियों और इलेक्शन मैनेजर्स द्वारा अपलोड किए गए दस्तावेज़
                        </p>
                    </div>
                </div>

                <button
                    onClick={loadData}
                    style={{ background: '#F1F5F9', border: 'none', padding: '10px 14px', borderRadius: '12px', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#475569' }}
                >
                    <RefreshCw size={15} /> रिफ्रेश
                </button>
            </div>

            {/* Stats Row */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '16px', padding: '14px 20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', minWidth: '120px' }}>
                    <div style={{ fontSize: '22px', fontWeight: 900, color: '#0F172A' }}>{filteredFiles.length}</div>
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 700 }}>कुल फाइलें</div>
                </div>
                {Object.entries(filesByCategory).map(([cat, count]: any) => (
                    <div key={cat} style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '16px', padding: '14px 20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', minWidth: '120px' }}>
                        <div style={{ fontSize: '22px', fontWeight: 900, color: '#334155' }}>{count}</div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>{cat}</div>
                    </div>
                ))}
            </div>

            {/* Filters Bar */}
            <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', padding: '16px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
                {/* Search */}
                <div style={{ flex: 1, minWidth: '220px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(248, 250, 252, 0.8)', padding: '8px 12px', borderRadius: '10px', border: '1px solid #CBD5E1' }}>
                    <Search size={16} color="#64748B" />
                    <input
                        type="text"
                        placeholder="फाइल नाम से खोजें..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px', fontWeight: 600 }}
                    />
                </div>

                {/* Candidate Filter */}
                <div style={{ minWidth: '250px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User2 size={16} color="#64748B" />
                    <select
                        value={selectedUserId}
                        onChange={(e) => setSelectedUserId(Number(e.target.value))}
                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700, background: 'white' }}
                    >
                        <option value={0}>सभी प्रत्याशी / EM (All)</option>
                        {candidates.map((c: any) => (
                            <option key={c.id} value={c.id}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* File Table */}
            <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', padding: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                {loading ? (
                    <div style={{ padding: '60px', textAlign: 'center' }}>
                        <Loader2 className="animate-spin" size={28} color="#0F172A" style={{ margin: '0 auto 8px' }} />
                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: 700 }}>फाइलें लोड हो रही हैं...</p>
                    </div>
                ) : filteredFiles.length === 0 ? (
                    <div style={{ padding: '60px', textAlign: 'center', color: '#94A3B8' }}>
                        <FileText size={40} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                        <p style={{ fontSize: '14px', fontWeight: 700 }}>
                            {selectedUserId ? 'इस प्रत्याशी ने अभी कोई फाइल अपलोड नहीं की।' : 'कोई फाइल नहीं मिली।'}
                        </p>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                                    <th style={{ padding: '12px 8px', fontWeight: 900, color: '#475569' }}>फाइल नाम</th>
                                    <th style={{ padding: '12px 8px', fontWeight: 900, color: '#475569' }}>अपलोडर</th>
                                    <th style={{ padding: '12px 8px', fontWeight: 900, color: '#475569' }}>श्रेणी</th>
                                    <th style={{ padding: '12px 8px', fontWeight: 900, color: '#475569' }}>साइज</th>
                                    <th style={{ padding: '12px 8px', fontWeight: 900, color: '#475569' }}>अपलोड दिनांक</th>
                                    <th style={{ padding: '12px 8px', fontWeight: 900, color: '#475569', textAlign: 'right' }}>एक्शन</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredFiles.map((f: any, idx: number) => (
                                    <tr key={f.id} style={{ borderBottom: '1px solid #F1F5F9', background: idx % 2 === 0 ? 'white' : '#FAFBFD' }}>
                                        <td style={{ padding: '12px 8px', fontWeight: 800, color: '#0F172A', maxWidth: '300px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <FileText size={15} color="#64748B" style={{ flexShrink: 0 }} />
                                                <span style={{ wordBreak: 'break-all', fontSize: '12px' }}>{f.fileName}</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px 8px' }}>
                                            <div style={{ fontWeight: 800, color: '#334155', fontSize: '12px' }}>{f.uploaderName}</div>
                                        </td>
                                        <td style={{ padding: '12px 8px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 800, background: '#EFF6FF', color: '#1D4ED8', padding: '3px 8px', borderRadius: '6px' }}>
                                                {f.category}
                                            </span>
                                        </td>
                                        <td style={{ padding: '12px 8px', color: '#64748B', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                            {formatBytes(f.fileSize)}
                                        </td>
                                        <td style={{ padding: '12px 8px', color: '#64748B', fontSize: '12px', whiteSpace: 'nowrap' }}>
                                            {new Date(f.createdAt).toLocaleDateString('hi-IN')}
                                        </td>
                                        <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                <a
                                                    href={f.proxiedUrl}
                                                    download={f.fileName}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{ background: '#0F172A', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '8px', fontWeight: 800, fontSize: '12px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                >
                                                    <Download size={12} /> डाउनलोड
                                                </a>
                                                <button
                                                    onClick={() => handleDelete(f.id)}
                                                    style={{ background: '#FEF2F2', color: '#DC2626', border: 'none', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                                                    title="हटाएं"
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
