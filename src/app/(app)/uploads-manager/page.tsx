'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { getCloudFiles, deleteCloudFileAction } from '@/app/actions/cloud-files';
import { isFeatureEnabled } from '@/lib/features';
import { 
    UploadCloud, FileText, Trash2, Download, CheckCircle, 
    AlertCircle, Loader2, HardDrive, File, Image, ShieldCheck 
} from 'lucide-react';

export default function UploadsManagerPage() {
    const { data: session } = useSession();
    const [files, setFiles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [category, setCategory] = useState('ECI_Permission');

    const userRole = (session?.user as any)?.role;
    const isAllowedRole = ['CANDIDATE', 'ELECTION_MANAGER', 'ADMIN', 'SUPERADMIN'].includes(userRole);
    const isDriveFeatureEnabled = isAllowedRole && isFeatureEnabled(session?.user, 'file_upload_drive');

    const loadFiles = async () => {
        setLoading(true);
        try {
            const data = await getCloudFiles();
            setFiles(data);
        } catch (err) {
            console.error('Failed to load cloud files:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isDriveFeatureEnabled) {
            loadFiles();
        } else {
            setLoading(false);
        }
    }, [isDriveFeatureEnabled]);

    if (!isAllowedRole || !isDriveFeatureEnabled) {
        return (
            <div style={{ maxWidth: '600px', margin: '60px auto', padding: '30px', textAlign: 'center', background: 'white', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}>
                <HardDrive size={48} color="#94A3B8" style={{ margin: '0 auto 16px' }} />
                <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#1E293B', marginBottom: '8px' }}>
                    गूगल ड्राइव फाइल अपलोड सुविधा
                </h2>
                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: '1.6' }}>
                    यह सुविधा आपके प्रत्याशी खाते के लिए अभी सक्रिय (Disabled) नहीं है। कृपया इसे सक्रिय कराने के लिए <b>सिस्टम सुपर एडमिन</b> से संपर्क करें।
                </p>
            </div>
        );
    }

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFile) {
            alert('कृपया अपलोड करने के लिए एक फाइल चुनें।');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('category', category);

            const res = await fetch('/api/cloud/upload', {
                method: 'POST',
                body: formData
            });
            const result = await res.json();
            if (result.success) {
                alert('✅ फाइल गूगल ड्राइव पर सफलतापूर्वक अपलोड हो गई!');
                setSelectedFile(null);
                loadFiles();
            } else {
                alert('❌ अपलोड विफल: ' + (result.error || 'अज्ञात त्रुटि'));
            }
        } catch (err: any) {
            console.error('Upload failed:', err);
            alert('❌ त्रुटि: ' + (err.message || 'नेटवर्क समस्या'));
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('क्या आप वाकई इस फाइल को ड्राइव से हटाना चाहते हैं?')) return;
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

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px 16px 60px' }}>
            {/* Header */}
            <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: '#EFF6FF', padding: '10px', borderRadius: '14px' }}>
                        <UploadCloud size={24} color="#2563EB" />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '22px', fontWeight: 950, color: '#0F172A', margin: 0 }}>
                            फाइल अपलोड व दस्तावेज (Google Drive)
                        </h1>
                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, margin: '2px 0 0' }}>
                            अभियान, अनुमति पत्र और जरूरी दस्तावेज सुरक्षित क्लाउड पर स्टोर करें
                        </p>
                    </div>
                </div>
            </div>

            {/* Upload Box */}
            <div style={{ background: 'white', borderRadius: '20px', padding: '24px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', marginBottom: '28px' }}>
                <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                                दस्तावेज श्रेणी (Category)
                            </label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700, background: 'white' }}
                            >
                                <option value="ECI_Permission">🏛️ चुनाव आयोग अनुमति / परमिशन (ECI)</option>
                                <option value="Campaign_Creative">🎨 प्रचार सामग्री / बैनर / पोस्टर</option>
                                <option value="Voter_Forms">📝 मतदाता सूची / फॉर्म 20 दस्तावेज</option>
                                <option value="Expense_Bills">💰 चुनाव खर्च रसीद / वाउचर</option>
                                <option value="General_Document">📄 अन्य महत्वपूर्ण दस्तावेज</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ fontSize: '12px', fontWeight: 800, color: '#475569', display: 'block', marginBottom: '6px' }}>
                                फाइल चुनें (PDF, Images, Excel, Docs)
                            </label>
                            <input
                                type="file"
                                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                                style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: 600, background: '#F8FAFC' }}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            type="submit"
                            disabled={uploading || !selectedFile}
                            style={{
                                background: uploading || !selectedFile ? '#94A3B8' : '#2563EB',
                                color: 'white',
                                border: 'none',
                                padding: '10px 22px',
                                borderRadius: '12px',
                                fontWeight: 900,
                                fontSize: '13px',
                                cursor: uploading || !selectedFile ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)'
                            }}
                        >
                            {uploading ? <Loader2 className="animate-spin" size={16} /> : <UploadCloud size={16} />}
                            <span>{uploading ? 'अपलोड हो रहा है...' : 'गूगल ड्राइव पर अपलोड करें'}</span>
                        </button>
                    </div>
                </form>
            </div>

            {/* Uploaded Files Table */}
            <div style={{ background: 'white', borderRadius: '20px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 900, color: '#1E293B', marginBottom: '16px' }}>
                    अपलोड की गई फाइलें ({files.length})
                </h3>

                {loading ? (
                    <div style={{ padding: '40px', textAlign: 'center' }}>
                        <Loader2 className="animate-spin" size={28} color="#2563EB" style={{ margin: '0 auto 8px' }} />
                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: 700 }}>फाइलें लोड हो रही हैं...</p>
                    </div>
                ) : files.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#94A3B8' }}>
                        <FileText size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                        <p style={{ fontSize: '13px', fontWeight: 700 }}>अभी तक कोई फाइल अपलोड नहीं की गई है।</p>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>फाइल का नाम</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>श्रेणी</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>साइज</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>दिनांक</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569', textAlign: 'right' }}>एक्शन</th>
                                </tr>
                            </thead>
                            <tbody>
                                {files.map((f: any) => (
                                    <tr key={f.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                        <td style={{ padding: '12px', fontWeight: 800, color: '#0F172A' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <FileText size={16} color="#2563EB" />
                                                <span style={{ wordBreak: 'break-all' }}>{f.fileName}</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 800, background: '#F1F5F9', color: '#475569', padding: '3px 8px', borderRadius: '6px' }}>
                                                {f.category}
                                            </span>
                                        </td>
                                        <td style={{ padding: '12px', color: '#64748B', fontWeight: 700 }}>
                                            {formatBytes(f.fileSize)}
                                        </td>
                                        <td style={{ padding: '12px', color: '#64748B', fontSize: '12px' }}>
                                            {new Date(f.createdAt).toLocaleDateString('hi-IN')}
                                        </td>
                                        <td style={{ padding: '12px', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                <a
                                                    href={f.proxiedUrl}
                                                    download={f.fileName}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{ background: '#EFF6FF', color: '#2563EB', border: 'none', padding: '6px 12px', borderRadius: '8px', fontWeight: 800, fontSize: '12px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                >
                                                    <Download size={13} /> डाउनलोड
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
