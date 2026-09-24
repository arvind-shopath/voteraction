/*
 * 🔒 LOCKED BY USER
 * -------------------------------------------------------------------------
 * This file is considered STABLE and LOCKED.
 * DO NOT MODIFY this file without explicit permission from the user.
 * -------------------------------------------------------------------------
 */
'use client';

import React, { useState, useEffect } from 'react';
// ... (rest of imports)
import { useParams, useRouter } from 'next/navigation';
import {
    getUsers, getAssemblies, setUserStatus, setUserRole,
    assignUserToAssembly, deleteUser, getCampaigns,
    assignUserToCampaign, setUserWorkerType, updateAssembly,
    updateUserName, assignTeamToAssembly
} from '@/app/actions/admin';
import { useSession } from '@/hooks/useSafeSession';
import {
    Shield, ArrowLeft, Users, Star, Edit,
    Share2, Mail, CheckCircle, Ban, Trash2,
    UserCheck, MapPin, ExternalLink, PlusSquare, UserPlus
} from 'lucide-react';

export default function CandidateDetailPage() {
    const params = useParams();
    const router = useRouter();
    const assemblyId = params.id as string;

    const { data: session } = useSession();
    const currentUser = session?.user as any;
    const isSuperAdmin = currentUser?.role === 'SUPERADMIN';

    const [users, setUsers] = useState<any[]>([]);
    const [assembly, setAssembly] = useState<any>(null);
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'field' | 'social'>('field');

    useEffect(() => {
        fetchData();
    }, [assemblyId]);

    async function fetchData() {
        setLoading(true);
        try {
            const [userData, assemblyData, campaignData] = await Promise.all([
                getUsers(),
                getAssemblies(),
                getCampaigns()
            ]);

            const rawId = parseInt(assemblyId, 10);
            let targetUser = userData.find((u: any) => u.id === rawId);
            let currentAssembly: any = null;

            if (targetUser) {
                if (targetUser.assemblyId) {
                    currentAssembly = assemblyData.find((a: any) => a.id === targetUser.assemblyId);
                }
            } else {
                currentAssembly = assemblyData.find((a: any) => a.id === rawId);
            }

            setAssembly(currentAssembly);
            setUsers(userData);
            setCampaigns(campaignData);
        } catch (err) {
            console.error('fetchData error in candidate detail:', err);
        } finally {
            setLoading(false);
        }
    }

    const handleUpdateStatus = async (id: number, status: string) => {
        await setUserStatus(id, status);
        fetchData();
    };

    const handleUpdateRole = async (id: number, role: string) => {
        await setUserRole(id, role);
        fetchData();
    };

    const handleAssignAssembly = async (userId: number, aId: string) => {
        await assignUserToAssembly(userId, aId ? parseInt(aId) : null);
        fetchData();
    };

    const handleAssignCampaign = async (userId: number, campaignId: string) => {
        await assignUserToCampaign(userId, campaignId ? parseInt(campaignId) : null);
        fetchData();
    };

    const handleUpdateWorkerType = async (userId: number, type: string) => {
        await setUserWorkerType(userId, type);
        fetchData();
    };

    const handleUpdateUserName = async (userId: number, currentName: string) => {
        const newName = prompt('यूजर का नया नाम लिखें:', currentName);
        if (newName && newName !== currentName) {
            await updateUserName(userId, newName);
            fetchData();
        }
    };

    const handleDeleteUser = async (id: number) => {
        if (confirm('क्या आप इस यूजर को हटाना चाहते हैं?')) {
            await deleteUser(id);
            fetchData();
        }
    };

    if (loading && !assembly) return <div style={{ padding: '100px', textAlign: 'center', fontWeight: '800', color: '#64748B' }}>डेटा लोड हो रहा है...</div>;
    if (!assembly) return <div style={{ padding: '100px', textAlign: 'center', color: '#64748B' }}>कैंडिडेट नहीं मिला।</div>;

    const assemblyUsers = users.filter(u => u.assemblyId === assembly.id && u.status !== 'Pending');
    const candidateUser = assemblyUsers.find(u => u.role === 'CANDIDATE');
    const fieldTeam = assemblyUsers.filter(u => !['SOCIAL_MEDIA', 'CANDIDATE', 'ADMIN', 'SUPERADMIN'].includes(u.role));

    // Social team comes from sharedAssignments (many-to-many)
    const socialTeam = (assembly as any).sharedAssignments
        ?.filter((a: any) => a.role === 'SOCIAL_MEDIA' && !['ADMIN', 'SUPERADMIN'].includes(a.user?.role))
        ?.map((a: any) => a.user) || [];

    // Talent Pool for adding new members
    // Social Media can be shared across multiple candidates
    const socialPool = users.filter(u => u.role === 'SOCIAL_MEDIA' && u.status === 'Active');
    const workerPool = users.filter(u => u.role === 'WORKER' && !u.assemblyId && u.status === 'Active');

    return (
        <div style={{ paddingBottom: '40px', width: '100%', overflowX: 'hidden' }}>
            {/* Header / Back Navigation */}
            <button
                onClick={() => router.push('/admin/candidates')}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748B', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '20px', fontWeight: '700', fontSize: '14px' }}
            >
                <ArrowLeft size={18} /> कैंडिडेट्स सूची पर वापस जाएं
            </button>

            {/* Candidate Hero Card */}
            <div style={{
                background: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
                borderRadius: '24px',
                padding: '24px 20px',
                color: 'white',
                marginBottom: '24px',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
            }}>
                <div style={{ position: 'absolute', right: '-50px', top: '-50px', opacity: 0.1 }}>
                    <Star size={240} fill="white" />
                </div>

                <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
                    <div style={{ width: '80px', height: '80px', background: 'rgba(255,255,255,0.1)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid rgba(255,255,255,0.2)', flexShrink: 0 }}>
                        {assembly.candidateImageUrl ? (
                            <img src={assembly.candidateImageUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '18px', objectFit: 'cover' }} />
                        ) : (
                            <Star size={40} fill="white" />
                        )}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                            <span style={{ background: '#2563EB', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '900' }}>#{assembly.number}</span>
                            <span style={{ color: 'rgba(255,255,255,0.7)', fontWeight: '600', fontSize: '13px' }}>{assembly.party}</span>
                        </div>
                        <h1 style={{ fontSize: 'clamp(22px, 6vw, 36px)', fontWeight: '900', margin: 0, letterSpacing: '-0.5px', wordBreak: 'break-word' }}>{assembly.candidateName || assembly.name}</h1>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '10px', color: 'rgba(255,255,255,0.8)', flexWrap: 'wrap', fontSize: '13px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <MapPin size={15} /> <span style={{ fontWeight: '700' }}>{assembly.name}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Users size={15} /> <span style={{ fontWeight: '700' }}>{assemblyUsers.length} कुल सदस्य</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Team Assignment Section */}
            {isSuperAdmin && (
                <div style={{
                    background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                    borderRadius: '24px',
                    padding: '32px',
                    marginBottom: '40px',
                    border: '2px solid #BFDBFE'
                }}>
                    <div style={{ marginBottom: '24px' }}>
                        <h2 style={{ fontSize: '24px', fontWeight: '900', color: '#1E3A8A', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                            <UserPlus size={28} /> कॉमन टीम असाइन करें
                        </h2>
                        <p style={{ color: '#64748B', fontSize: '15px', fontWeight: '600' }}>
                            पूरी की पूरी टीम को इस कैंडिडेट के साथ जोड़ें (Social Media, Survey, आदि)
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                        {/* Social Media Team */}
                        <div style={{ background: 'white', padding: '24px', borderRadius: '20px', border: '2px solid #E0E7FF', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                                <div style={{ width: '48px', height: '48px', background: '#EEF2FF', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Share2 size={24} color="#4F46E5" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B' }}>Social Media Team</div>
                                    <div style={{ fontSize: '13px', color: '#64748B', fontWeight: '600' }}>{socialPool.length} सदस्य उपलब्ध</div>
                                </div>
                            </div>
                            <button
                                onClick={async () => {
                                    if (confirm(`क्या आप पूरी Social Media Team (${socialPool.length} सदस्य) को इस कैंडिडेट को असाइन करना चाहते हैं?`)) {
                                        await assignTeamToAssembly('SOCIAL_MEDIA', assembly.id);
                                        fetchData();
                                    }
                                }}
                                disabled={socialPool.length === 0}
                                style={{
                                    width: '100%',
                                    padding: '12px 20px',
                                    background: socialPool.length > 0 ? '#4F46E5' : '#E2E8F0',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    fontWeight: '800',
                                    fontSize: '14px',
                                    cursor: socialPool.length > 0 ? 'pointer' : 'not-allowed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                            >
                                <UserPlus size={18} /> {socialPool.length > 0 ? `${socialPool.length} सदस्य असाइन करें` : 'कोई सदस्य उपलब्ध नहीं'}
                            </button>
                        </div>

                        {/* Ground Team */}
                        <div style={{ background: 'white', padding: '24px', borderRadius: '20px', border: '2px solid #D1FAE5', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                                <div style={{ width: '48px', height: '48px', background: '#F0FDF4', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Users size={24} color="#059669" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B' }}>Ground Workers</div>
                                    <div style={{ fontSize: '13px', color: '#64748B', fontWeight: '600' }}>{workerPool.length} सदस्य उपलब्ध</div>
                                </div>
                            </div>
                            <button
                                onClick={async () => {
                                    if (confirm(`क्या आप पूरी Worker Team (${workerPool.length} सदस्य) को इस कैंडिडेट को असाइन करना चाहते हैं?`)) {
                                        await assignTeamToAssembly('WORKER', assembly.id);
                                        fetchData();
                                    }
                                }}
                                disabled={workerPool.length === 0}
                                style={{
                                    width: '100%',
                                    padding: '12px 20px',
                                    background: workerPool.length > 0 ? '#059669' : '#E2E8F0',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    fontWeight: '800',
                                    fontSize: '14px',
                                    cursor: workerPool.length > 0 ? 'pointer' : 'not-allowed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                            >
                                <UserPlus size={18} /> {workerPool.length > 0 ? `${workerPool.length} सदस्य असाइन करें` : 'कोई सदस्य उपलब्ध नहीं'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Leading Candidate (Manager) */}
            <div style={{ marginBottom: '32px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Shield size={22} color="#059669" /> मुख्य प्रत्याशी खाता (Manager)
                </h2>

                {candidateUser ? (
                    <div style={{ background: '#F0FDF4', border: '1px solid #DCFCE7', padding: '16px 20px', borderRadius: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                            <div style={{ width: '48px', height: '48px', background: 'white', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', flexShrink: 0 }}>
                                <UserCheck size={24} color="#059669" />
                            </div>
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '17px', fontWeight: '900', color: '#064E3B', wordBreak: 'break-word' }}>{candidateUser.name}</div>
                                <div style={{ fontSize: '13px', color: '#64748B', wordBreak: 'break-word' }}>{candidateUser.email}</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                                onClick={() => handleUpdateUserName(candidateUser.id, candidateUser.name)}
                                style={{ padding: '8px 16px', background: 'white', border: '1px solid #D1FAE5', color: '#059669', borderRadius: '10px', fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                <Edit size={15} /> नाम बदलें
                            </button>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: '24px', textAlign: 'center', background: '#F8FAFC', borderRadius: '18px', border: '1px dashed #E2E8F0' }}>
                        <p style={{ color: '#64748B', fontWeight: '600', marginBottom: '12px', fontSize: '13px' }}>इस विधानसभा के लिए अभी तक किसी 'कैंडिडेट यूजर' को असाइन नहीं किया गया है।</p>
                        <button
                            onClick={() => router.push('/admin/users')}
                            style={{ padding: '10px 20px', background: '#1E293B', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}
                        >
                            यूजर मास्टर से कैंडिडेट चुनें
                        </button>
                    </div>
                )}
            </div>

            {/* Team Tabs */}
            <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid #E2E8F0', marginBottom: '24px', overflowX: 'auto', paddingBottom: '4px' }}>
                <button
                    onClick={() => setActiveTab('field')}
                    style={{ padding: '12px 8px', background: 'none', border: 'none', borderBottom: activeTab === 'field' ? '4px solid #059669' : '4px solid transparent', color: activeTab === 'field' ? '#059669' : '#64748B', fontWeight: '800', cursor: 'pointer', fontSize: '15px', whiteSpace: 'nowrap' }}
                >
                    ग्राउंड फील्ड टीम ({fieldTeam.length})
                </button>
                <button
                    onClick={() => setActiveTab('social')}
                    style={{ padding: '12px 8px', background: 'none', border: 'none', borderBottom: activeTab === 'social' ? '4px solid #2563EB' : '4px solid transparent', color: activeTab === 'social' ? '#2563EB' : '#64748B', fontWeight: '800', cursor: 'pointer', fontSize: '15px', whiteSpace: 'nowrap' }}
                >
                    सोशल मीडिया टीम ({socialTeam.length})
                </button>
            </div>

            {/* Team Content */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '24px' }}>
                <div className="card" style={{ padding: '20px', minHeight: '400px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '17px', fontWeight: '900', color: '#1E293B', margin: 0 }}>
                            {activeTab === 'field' ? 'कार्यकर्ता दल (Ground Team)' : 'सोशल मीडिया एक्सपर्ट्स'}
                        </h3>
                    </div>

                    <UserListTable
                        users={activeTab === 'field' ? fieldTeam : socialTeam}
                        onStatus={handleUpdateStatus}
                        onRole={handleUpdateRole}
                        onAssign={handleAssignAssembly}
                        onWorkerType={handleUpdateWorkerType}
                        onEditName={handleUpdateUserName}
                        onDelete={handleDeleteUser}
                        isSuperAdmin={isSuperAdmin}
                        campaigns={campaigns}
                        onAssignCampaign={handleAssignCampaign}
                        assemblyId={assembly.id}
                    />
                </div>

                {/* Quick Assign / Talent Pool Sidebar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="card" style={{ padding: '20px', background: activeTab === 'social' ? '#F0F9FF' : '#F8FAFC', border: activeTab === 'social' ? '1px solid #BAE6FD' : '1px solid #E2E8F0' }}>
                        <h4 style={{ fontSize: '14px', fontWeight: '900', color: activeTab === 'social' ? '#0369A1' : '#475569', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <PlusSquare size={17} /> {activeTab === 'social' ? 'सोशल टैलेंट पूल' : 'कार्यकर्ता पूल'}
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '430px', overflowY: 'auto', paddingRight: '4px' }}>
                            {(activeTab === 'social' ? socialPool : workerPool).length > 0 ? (
                                (activeTab === 'social' ? socialPool : workerPool).map(u => (
                                    <div key={u.id} style={{ padding: '10px 12px', background: 'white', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</div>
                                            <div style={{ fontSize: '11px', color: '#64748B' }}>{u.email}</div>
                                        </div>
                                        <button
                                            onClick={() => handleAssignAssembly(u.id, assemblyId)}
                                            style={{ padding: '5px 10px', background: activeTab === 'social' ? '#2563EB' : '#059669', color: 'white', border: 'none', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', flexShrink: 0, marginLeft: '8px' }}
                                        >
                                            असाइन
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div style={{ textAlign: 'center', padding: '20px', background: 'rgba(255,255,255,0.5)', borderRadius: '12px', border: '1px dashed #CBD5E1' }}>
                                    <p style={{ fontSize: '12px', color: '#94A3B8' }}>कोई सदस्य उपलब्ध नहीं है।</p>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={() => router.push('/admin/users')}
                            style={{ width: '100%', marginTop: '14px', padding: '10px', background: 'none', border: '1px dashed #CBD5E1', borderRadius: '10px', color: '#64748B', fontSize: '12px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        >
                            <UserCheck size={14} /> यूजर मास्टर देखें
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function UserListTable({ users, onStatus, onRole, onAssign, onWorkerType, onEditName, onDelete, isSuperAdmin, campaigns, onAssignCampaign, assemblyId }: any) {
    if (users.length === 0) return (
        <div style={{ textAlign: 'center', padding: '100px 40px', color: '#94A3B8' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>👥</div>
            <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '8px' }}>इस टीम में अभी कोई सदस्य नहीं है।</div>
            <p style={{ fontSize: '14px' }}>दाहिनी ओर "टैलेंट पूल" से सदस्यों को इस टीम में जोड़ें।</p>
        </div>
    );

    return (
        <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #F1F5F9' }}>
                        <th style={{ padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>प्रयोक्ता (User)</th>
                        <th style={{ padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>रोल / प्रकार</th>
                        <th style={{ padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>कार्य (Campaign)</th>
                        <th style={{ padding: '16px 12px', fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>एक्शन</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((user: any) => (
                        <tr key={user.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                            <td style={{ padding: '16px 12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#F1F5F9', border: '2px solid white', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {user.image ? <img src={user.image} style={{ width: '100%', height: '100%', borderRadius: '10px' }} /> : <Users size={20} color="#94A3B8" />}
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: '800', color: '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
                                        <div style={{ fontSize: '11px', color: '#64748B' }}>{user.email}</div>
                                    </div>
                                </div>
                            </td>
                            <td style={{ padding: '16px 12px' }}>
                                <div style={{ fontSize: '13px', fontWeight: '700', color: '#334155' }}>{user.role}</div>
                                {user.role === 'SOCIAL_MEDIA' && (
                                    <select
                                        value={user.worker?.type || ''}
                                        onChange={(e) => onWorkerType(user.id, e.target.value)}
                                        style={{ marginTop: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer', maxWidth: '120px' }}
                                    >
                                        <option value="">सम्पादक चुनें</option>
                                        <option value="CENTRAL_MANAGER">सोशल मैनेजर</option>
                                        <option value="CENTRAL_DESIGNER">ग्राफ़िक डिज़ाइनर</option>
                                        <option value="CENTRAL_EDITOR">वीडियो एडिटर</option>
                                    </select>
                                )}
                            </td>
                            <td style={{ padding: '16px 12px' }}>
                                <select
                                    value={user.campaignId || ''}
                                    onChange={(e) => onAssignCampaign(user.id, e.target.value)}
                                    style={{ padding: '8px 12px', borderRadius: '8px', fontSize: '12px', border: '1px solid #E2E8F0', width: '100%', cursor: 'pointer' }}
                                >
                                    <option value="">कोई अभियान नहीं</option>
                                    {campaigns.filter((c: any) => c.assemblyId === assemblyId).map((c: any) => (
                                        <option key={c.id} value={c.id}>{c.candidateName || c.name}</option>
                                    ))}
                                </select>
                            </td>
                            <td style={{ padding: '16px 12px' }}>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                        onClick={() => onEditName(user.id, user.name)}
                                        style={{ padding: '8px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', color: '#64748B', cursor: 'pointer' }}
                                        title="नाम बदलें"
                                    >
                                        <Edit size={14} />
                                    </button>
                                    <button
                                        onClick={() => onAssign(user.id, '')}
                                        style={{ padding: '8px', background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '8px', color: '#EF4444', cursor: 'pointer' }}
                                        title="टीम से निकालें"
                                    >
                                        <Share2 size={14} style={{ transform: 'rotate(180deg)' }} />
                                    </button>
                                    {isSuperAdmin && (
                                        <button
                                            onClick={() => onDelete(user.id)}
                                            style={{ padding: '8px', background: '#FFF1F2', border: '1px solid #FFE4E6', borderRadius: '8px', color: '#E11D48', cursor: 'pointer' }}
                                            title="यूजर हटाएँ (Delete)"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
