'use client';

import React, { useState, useEffect } from 'react';
import {
    getAssemblies, getUsers, getCampaigns, getParties, updateAssembly, deleteAssembly,
    toggleCandidateStatus, setUserStatus, deleteUser, updateUserName, assignUserToAssembly, assignUserToCampaign,
    clearAppCache, assignTeamToAssembly, removeTeamMember, updateCampaignSocialAccess, updateCampaignMasterMobileAccess
} from '@/app/actions/admin';
import {
    Users, Star, MapPin, Search, Filter,
    ChevronDown, ChevronRight, Edit, Phone, Flag,
    LayoutGrid, List, Search as SearchIcon,
    Shield, Share2, Users as UsersIcon, Settings, X, CheckCircle, Trash2, UserPlus, Building2,
    AlertCircle, Trash, Lock, Key, Ghost, RefreshCw, ToggleLeft, ToggleRight, CreditCard, DollarSign, Calendar,
    Camera, Upload, Loader2, Image as ImageIcon
} from 'lucide-react';
import { useSession } from '@/hooks/useSafeSession';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import CommercialManagerCard from '@/components/admin/CommercialManagerCard';
import PartySelector from '@/components/admin/PartySelector';

export default function CandidatesPage() {
    const [assemblies, setAssemblies] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [parties, setParties] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [search, setSearch] = useState('');
    const [isMobile, setIsMobile] = useState(false);
    const router = useRouter();

    // Modal States
    const [manageTeamModalOpen, setManageTeamModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [commercialModalUser, setCommercialModalUser] = useState<any>(null);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [statusModalOpen, setStatusModalOpen] = useState(false);
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [removeAssemblyModalOpen, setRemoveAssemblyModalOpen] = useState(false);
    const [newName, setNewName] = useState('');
    const [newImage, setNewImage] = useState('');
    const [selectedParty, setSelectedParty] = useState('');
    const [isUploadingImage, setIsUploadingImage] = useState(false);

    // Message/Notify State
    const [msg, setMsg] = useState<any>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [aRes, uRes, cRes, pRes] = await Promise.allSettled([
                getAssemblies(),
                getUsers(),
                getCampaigns(),
                getParties()
            ]);
            if (aRes.status === 'fulfilled' && aRes.value) setAssemblies(aRes.value);
            if (uRes.status === 'fulfilled' && uRes.value) setUsers(uRes.value);
            if (cRes.status === 'fulfilled' && cRes.value) setCampaigns(cRes.value);
            if (pRes.status === 'fulfilled' && pRes.value) setParties(pRes.value || []);
        } catch (e) {
            console.error('Error fetching candidate data:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const checkMobile = () => setIsMobile(window.innerWidth < 1024);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const showMsg = (title: string, text: string, type: 'success' | 'error' = 'success') => {
        setMsg({ title, text, type });
        setTimeout(() => setMsg(null), 3000);
    };

    // Action Confirmation Handlers
    const handleConfirmAssignToTeam = async (userId: number | null, campaignId: number | null) => {
        try {
            if (!userId) {
                fetchData();
                return;
            }

            // UNASSIGN PATH
            if (campaignId === null) {
                await removeTeamMember(userId, selectedUser.assemblyId);
                fetchData();
                return;
            }

            // Standardize assignment: Always assign to campaign if possible
            // This ensures specific assignment to the candidate, not just the assembly
            await assignUserToCampaign(userId, campaignId);
            fetchData();
        } catch (e: any) {
            showMsg("त्रुटि", e.message, "error");
        }
    };
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploadingImage(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success && data.url) {
                setNewImage(data.url);
            } else {
                alert(data.error || 'फोटो अपलोड विफल');
            }
        } catch (err: any) {
            alert('फोटो अपलोड में त्रुटि: ' + err.message);
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleConfirmEditName = async () => {
        if (!selectedUser || !newName.trim()) return;
        try {
            const matchedParty = parties.find(p => p.name === selectedParty);
            await updateUserName(selectedUser.id, newName.trim(), selectedUser.mobile, newImage);
            if (selectedUser.assemblyId) {
                await updateAssembly(selectedUser.assemblyId, {
                    candidateName: newName.trim(),
                    candidateImageUrl: newImage || undefined,
                    party: selectedParty || 'Independent',
                    partyLogoUrl: matchedParty?.logo || undefined
                });
            }
            showMsg("सफलता", "प्रत्याशी का नाम, फोटो व पार्टी अपडेट कर दी गई है।");
            setEditModalOpen(false);
            fetchData();
        } catch (e: any) {
            showMsg("त्रुटि", e.message, "error");
        }
    };

    const handleConfirmDelete = async () => {
        if (!selectedUser) return;
        try {
            await deleteUser(selectedUser.id);
            showMsg("सफलता", "यूजर को हटा दिया गया है।");
            setDeleteModalOpen(false);
            fetchData();
        } catch (e: any) {
            showMsg("त्रुटि", e.message, "error");
        }
    };

    const handleConfirmStatusToggle = async () => {
        if (!selectedUser) return;
        try {
            const newStatus = selectedUser.status === 'Active' ? 'Pending' : 'Active';
            await setUserStatus(selectedUser.id, newStatus);
            showMsg("सफलता", `स्टेटस ${newStatus === 'Active' ? 'एक्टिव' : 'पेंडिंग'} कर दिया गया है।`);
            setStatusModalOpen(false);
            fetchData();
        } catch (e: any) {
            showMsg("त्रुटि", e.message, "error");
        }
    };

    const handleConfirmAssignAssembly = async (assemblyId: number | null, allowMasterMobileAccess: boolean = true) => {
        if (!selectedUser) return;
        try {
            await assignUserToAssembly(selectedUser.id, assemblyId, allowMasterMobileAccess);
            showMsg("सफलता", assemblyId ? "विधानसभा असाइन कर दी गई है।" : "विधानसभा से हटा दिया गया है।");
            setAssignModalOpen(false);
            setRemoveAssemblyModalOpen(false);
            fetchData();
        } catch (e: any) {
            showMsg("त्रुटि", e.message, "error");
        }
    };

    const handleTriggerEditName = (u: any) => {
        setSelectedUser(u);
        setNewName(u.name || '');
        setNewImage(u.image || '');
        const matchedAssm = assemblies.find((a: any) => a.id === u.assemblyId);
        setSelectedParty(u.party || matchedAssm?.party || '');
        setEditModalOpen(true);
    };

    const handleTriggerDelete = (u: any) => {
        setSelectedUser(u);
        setDeleteModalOpen(true);
    };

    const handleTriggerStatusChange = (u: any) => {
        setSelectedUser(u);
        setStatusModalOpen(true);
    };

    const handleTriggerManageTeam = (u: any) => {
        setSelectedUser(u);
        setManageTeamModalOpen(true);
    };

    const handleTriggerAssign = (u: any) => {
        setSelectedUser(u);
        setAssignModalOpen(true);
    };

    const handleTriggerRemoveAssembly = (u: any) => {
        setSelectedUser(u);
        setRemoveAssemblyModalOpen(true);
    };

    // Filter Logic: Display ONLY Candidate users (no empty assembly seats)
    const candidates = users.filter(u => u.role === 'CANDIDATE');

    const displayItems = candidates.map(c => ({ type: 'candidate', data: c })).filter(item => {
        const u = item.data;
        const name = u.name || '';
        const assemblyName = u.assembly?.nameHindi || u.assembly?.name || '';
        const searchLower = search.toLowerCase();
        return (name.toLowerCase().includes(searchLower) || assemblyName.toLowerCase().includes(searchLower));
    });

    return (
        <div style={{ padding: isMobile ? '16px 8px' : '40px', maxWidth: '1600px', margin: '0 auto', background: 'transparent', minHeight: '100vh', width: '100%', overflowX: 'hidden' }}>

            {/* Notification Toast */}
            {msg && (
                <div style={{
                    position: 'fixed', top: '24px', right: '16px', zIndex: 99999,
                    padding: '14px 20px', borderRadius: '16px', background: msg.type === 'success' ? '#10B981' : '#EF4444',
                    color: 'white', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px',
                    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', animation: 'slideIn 0.3s ease-out', maxWidth: 'calc(100vw - 32px)', fontSize: '13px'
                }}>
                    {msg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                    {msg.text}
                </div>
            )}

            <div style={{ marginBottom: isMobile ? '24px' : '48px', display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'flex-end', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: isMobile ? '24px' : '36px', fontWeight: '900', color: '#0F172A', letterSpacing: '-0.02em', marginBottom: '6px' }}>
                        कैंडिडेट <span style={{ color: '#2563EB' }}>मैनेजमेंट</span>
                    </h1>
                    <p style={{ color: '#64748B', fontSize: isMobile ? '13px' : '16px', fontWeight: '600', margin: 0 }}>सभी विधानसभा क्षेत्रों के उम्मीदवारों और विधानसभा सीटों की निगरानी</p>
                </div>

                <div style={{ display: 'flex', gap: '10px', background: 'white', padding: '6px', borderRadius: '18px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', width: isMobile ? '100%' : 'auto', justifyContent: isMobile ? 'space-between' : 'flex-end' }}>
                    <button
                        onClick={() => setViewMode('grid')}
                        style={{ flex: isMobile ? 1 : 'none', padding: '8px 16px', borderRadius: '14px', border: 'none', background: viewMode === 'grid' ? '#2563EB' : 'transparent', color: viewMode === 'grid' ? 'white' : '#64748B', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s', fontSize: '13px' }}
                    >
                        <LayoutGrid size={16} /> ग्रिड
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        style={{ flex: isMobile ? 1 : 'none', padding: '8px 16px', borderRadius: '14px', border: 'none', background: viewMode === 'list' ? '#2563EB' : 'transparent', color: viewMode === 'list' ? 'white' : '#64748B', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s', fontSize: '13px' }}
                    >
                        <List size={16} /> लिस्ट
                    </button>
                </div>
            </div>

            {/* Sticky Search Bar */}
            <div style={{ position: 'sticky', top: '12px', zIndex: 100, marginBottom: isMobile ? '20px' : '40px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(12px)', padding: isMobile ? '8px' : '12px', borderRadius: isMobile ? '16px' : '28px', border: '1px solid #E2E8F0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                        <SearchIcon style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} size={18} />
                        <input
                            placeholder="कैंडिडेट का नाम या विधानसभा खोजें..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ width: '100%', padding: isMobile ? '12px 12px 12px 44px' : '16px 16px 16px 56px', borderRadius: isMobile ? '12px' : '20px', border: 'none', background: '#F8FAFC', outline: 'none', fontWeight: '700', fontSize: '14px' }}
                        />
                    </div>
                </div>
            </div>

            {loading ? (
                <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                    <RefreshCw className="animate-spin" size={40} color="#2563EB" style={{ margin: '0 auto 16px' }} />
                    <p style={{ fontWeight: '800', color: '#64748B' }}>डेटा लोड हो रहा है...</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: viewMode === 'grid' ? (isMobile ? '1fr' : 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))') : '1fr',
                    gap: isMobile ? '16px' : '28px'
                }}>
                    {displayItems.map((item: any) => {
                        if (item.type === 'candidate') {
                            const u = item.data;
                            const a = assemblies.find(as => as.id === u.assemblyId);
                            const uIsActive = u.status === 'Active';

                            const campaign = campaigns.find(c => c.id === u.campaignId);
                            const hasSocialAccess = campaign?.accessToSocialSena;

                            const smCount = users.filter(usr =>
                                ['SOCIAL_MEDIA', 'SM_MANAGER', 'DESIGNER', 'EDITOR'].includes(usr.role) &&
                                (
                                    // Count logic:
                                    // 1. Direct campaign assignment (legacy or specific overrides)
                                    (usr.campaignId && usr.campaignId === u.campaignId) ||
                                    // 2. OR Assembly match IF access is enabled
                                    (hasSocialAccess && !usr.campaignId && usr.assemblyId === u.assemblyId) ||
                                    // 3. OR Shared assignment IF access is enabled
                                    (hasSocialAccess && usr.sharedAssignments?.some((sa: any) => sa.assemblyId === u.assemblyId))
                                )
                            ).length;
                            const fieldCount = u.campaignId ? users.filter(usr => usr.campaignId === u.campaignId && usr.role === 'WORKER').length : 0;

                            return (
                                <div key={`candidate-${u.id}`} style={{
                                    background: 'white',
                                    border: u.assemblyId ? '1px solid #E2E8F0' : '2px dashed #F59E0B',
                                    borderRadius: isMobile ? '20px' : '32px',
                                    padding: isMobile ? '16px 14px' : '28px',
                                    position: 'relative',
                                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.04)',
                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                    minWidth: 0
                                }}>
                                    <div style={{ display: 'flex', gap: isMobile ? '14px' : '24px', marginBottom: '18px' }}>
                                        <div style={{ position: 'relative', flexShrink: 0 }}>
                                            <div 
                                                onClick={() => router.push(`/admin/candidates/${u.id}/settings`)}
                                                style={{ width: isMobile ? '60px' : '80px', height: isMobile ? '60px' : '80px', background: u.assemblyId ? '#F8FAFC' : '#FFFBEB', borderRadius: isMobile ? '16px' : '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)', cursor: 'pointer' }}
                                                title="क्लिक करके फीचर्स व सेटिंग्स देखें"
                                            >
                                                {u.image ? <img src={u.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Users size={isMobile ? 28 : 36} color={u.assemblyId ? "#94A3B8" : "#D97706"} />}
                                            </div>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleTriggerEditName(u); }}
                                                style={{ position: 'absolute', bottom: '-4px', right: '-4px', background: 'white', border: '1px solid #E2E8F0', width: '26px', height: '26px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748B', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
                                            >
                                                <Edit size={12} />
                                            </button>
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                                <h3 
                                                    onClick={() => router.push(`/admin/candidates/${u.id}/settings`)}
                                                    style={{ fontSize: isMobile ? '16px' : '20px', fontWeight: '900', color: '#1E293B', marginBottom: '2px', wordBreak: 'break-word', cursor: 'pointer' }}
                                                    title="क्लिक करके फीचर्स व सेटिंग्स देखें"
                                                >
                                                    {u.name}
                                                </h3>
                                                <div
                                                    onClick={() => handleTriggerStatusChange(u)}
                                                    style={{ padding: '3px 10px', borderRadius: '10px', background: uIsActive ? '#ECFDF5' : '#F1F5F9', color: uIsActive ? '#10B981' : '#64748B', fontSize: '10px', fontWeight: '800', cursor: 'pointer', border: uIsActive ? '1px solid #A7F3D0' : '1px solid #E2E8F0', flexShrink: 0 }}
                                                >
                                                    {uIsActive ? 'Active' : 'Pending'}
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#2563EB', fontSize: isMobile ? '12px' : '14px', fontWeight: '800', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                <MapPin size={14} style={{ flexShrink: 0 }} /> {a ? (a.nameHindi || a.name) : 'विधानसभा असाइन नहीं'}
                                            </div>

                                            {/* 🚩 Party Logo & Name (Below Assembly & Above Mobile) */}
                                            {(() => {
                                                const partyName = u.party || campaign?.party || (u.name?.includes('अखिलेश') ? 'समाजवादी पार्टी (SP)' : (u.name?.includes('शुक्ला') || u.name?.includes('विनय') ? 'निर्दलीय (Independent)' : (a?.party || 'निर्दलीय (Independent)')));
                                                const partyObj = parties.find((p: any) => 
                                                    p.name?.toLowerCase().includes(partyName?.toLowerCase()) || 
                                                    partyName?.toLowerCase().includes(p.name?.toLowerCase()) ||
                                                    (p.name && partyName && p.name.includes('निर्दलीय') && partyName.includes('निर्दलीय')) ||
                                                    (p.name && partyName && p.name.includes('समाजवादी') && partyName.includes('समाजवादी'))
                                                );
                                                const partyLogo = partyObj?.logo || (partyName.includes('निर्दलीय') ? 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png' : a?.logoUrl);

                                                return (
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', marginBottom: '3px' }}>
                                                        {partyLogo ? (
                                                            <div style={{ width: '20px', height: '20px', borderRadius: '5px', overflow: 'hidden', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                <img src={partyLogo} alt={partyName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                                            </div>
                                                        ) : (
                                                            <div style={{ width: '20px', height: '20px', borderRadius: '5px', background: '#FEF3C7', border: '1px solid #FCD34D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                <Flag size={11} color="#B45309" />
                                                            </div>
                                                        )}
                                                        <span style={{ fontSize: isMobile ? '11px' : '12px', fontWeight: '800', color: '#B45309', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {partyName}
                                                        </span>
                                                    </div>
                                                );
                                            })()}

                                            <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600' }}>📞 {u.mobile}</div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', marginBottom: '18px' }}>
                                        <div style={{ padding: '12px 14px', background: '#F8FAFC', borderRadius: '16px', border: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748B', marginBottom: '2px', textTransform: 'uppercase' }}>वालंटियर्स (Volunteers)</div>
                                                <div style={{ fontSize: '15px', fontWeight: '900', color: '#334155' }}>{fieldCount} <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>फील्ड वालंटियर</span></div>
                                            </div>
                                            {campaign && (
                                                <button
                                                    onClick={async () => {
                                                        try {
                                                            const currentVal = campaign.allowMasterMobileAccess !== false;
                                                            await updateCampaignMasterMobileAccess(campaign.id, !currentVal);
                                                            showMsg("सफलता", !currentVal ? "मास्टर मोबाइल डेटा एक्सेस चालू किया गया।" : "मास्टर मोबाइल डेटा एक्सेस बंद किया गया।");
                                                            fetchData();
                                                        } catch (e: any) {
                                                            showMsg("त्रुटि", e.message, "error");
                                                        }
                                                    }}
                                                    style={{
                                                        padding: '6px 12px',
                                                        borderRadius: '12px',
                                                        border: 'none',
                                                        background: campaign.allowMasterMobileAccess !== false ? '#DCFCE7' : '#F1F5F9',
                                                        color: campaign.allowMasterMobileAccess !== false ? '#15803D' : '#64748B',
                                                        fontSize: '11px',
                                                        fontWeight: '800',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        boxShadow: campaign.allowMasterMobileAccess !== false ? '0 2px 4px rgba(21,128,61,0.15)' : 'none'
                                                    }}
                                                    title="क्लिक करके मास्टर मोबाइल नंबर एक्सेस चालू/बंद करें"
                                                >
                                                    <Phone size={12} />
                                                    {campaign.allowMasterMobileAccess !== false ? '📱 मास्टर मोबाइल ऑन' : '🔒 केवल खुद के'}
                                                </button>
                                            )}
                                        </div>

                                        {/* Commercial & Validity Snapshot */}
                                        <div
                                            onClick={() => setCommercialModalUser({ id: u.id, name: u.name, assemblyName: a ? a.name : 'कोई विधानसभा नहीं' })}
                                            style={{
                                                padding: '10px 14px',
                                                background: '#EFF6FF',
                                                borderRadius: '16px',
                                                border: '1.5px solid #BFDBFE',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                cursor: 'pointer',
                                                transition: 'transform 0.15s'
                                            }}
                                            title="क्लिक करके कमर्शियल सेटिंग्स और पेमेंट देखें"
                                        >
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: '800', color: '#1E40AF', textTransform: 'uppercase' }}>एक्सेस वैलिडिटी</div>
                                                <div style={{ fontSize: '12px', fontWeight: '900', color: '#1E3A8A', marginTop: '1px' }}>
                                                    {u.expiryDate ? `📅 ${new Date(u.expiryDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : '⚡ अनिश्चित (No Limit)'}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>डील मूल्य</div>
                                                <div style={{ fontSize: '12px', fontWeight: '900', color: (Number(u.dealPrice) || 0) > 0 ? '#15803D' : '#64748B', marginTop: '1px' }}>
                                                    {(Number(u.dealPrice) || 0) > 0 ? `₹${(Number(u.dealPrice) || 0).toLocaleString('en-IN')}` : 'सेट करें ⚙️'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="action-buttons" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        <button
                                            onClick={() => router.push(`/admin/candidates/${u.id}/settings`)}
                                            style={{
                                                flex: '1 1 100%',
                                                padding: '11px',
                                                borderRadius: '12px',
                                                background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 100%)',
                                                color: 'white',
                                                border: 'none',
                                                fontWeight: '900',
                                                fontSize: '13px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                cursor: 'pointer',
                                                boxShadow: '0 4px 12px rgba(13, 148, 136, 0.3)',
                                                marginBottom: '3px'
                                            }}
                                            title="प्रत्याशी के फीचर्स चालू/बंद करें व ब्रांडिंग सेटिंग्स देखें"
                                        >
                                            <Settings size={15} color="#A7F3D0" /> ⚙️ फीचर्स व सेटिंग्स (ON/OFF)
                                        </button>
                                        <button
                                            onClick={() => setCommercialModalUser({ id: u.id, name: u.name, assemblyName: a ? a.name : 'कोई विधानसभा नहीं' })}
                                            style={{ flex: isMobile ? '1 1 100%' : '1 1 100%', padding: '10px', borderRadius: '12px', background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)', color: 'white', border: 'none', fontWeight: '800', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)', marginBottom: '4px' }}
                                        >
                                            <CreditCard size={14} color="#93C5FD" /> 💼 कमर्शियल, किश्तें व पेमेंट
                                        </button>
                                        <button
                                            onClick={() => handleTriggerManageTeam(u)}
                                            style={{ flex: isMobile ? '1 1 100%' : 2, padding: '10px', borderRadius: '12px', background: '#0F172A', color: 'white', border: 'none', fontWeight: '800', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', transition: 'all 0.2s' }}
                                        >
                                            <Shield size={14} /> टीम प्रबंधन
                                        </button>
                                        <button
                                            onClick={() => handleTriggerAssign(u)}
                                            style={{ flex: isMobile ? '1 1 calc(50% - 4px)' : 1.2, padding: '10px', borderRadius: '12px', background: u.assemblyId ? '#F0F9FF' : '#2563EB', border: u.assemblyId ? '1px solid #BAE6FD' : 'none', color: u.assemblyId ? '#0284C7' : 'white', fontWeight: '800', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', cursor: 'pointer' }}
                                            title="विधानसभा असाइन या बदलें"
                                        >
                                            <Building2 size={14} /> {u.assemblyId ? 'बदलें' : 'असाइन करें'}
                                        </button>
                                        {u.assemblyId && (
                                            <button
                                                onClick={() => handleTriggerRemoveAssembly(u)}
                                                style={{ flex: isMobile ? '1 1 calc(50% - 4px)' : 1.2, padding: '10px', borderRadius: '12px', background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#DC2626', fontWeight: '800', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', cursor: 'pointer' }}
                                                title="विधानसभा हटाएं"
                                            >
                                                <X size={14} /> वि०सभा हटाएं
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleTriggerDelete(u)}
                                            style={{ flex: isMobile ? '1 1 100%' : 0.8, padding: '10px', borderRadius: '12px', background: 'white', border: '1px solid #FEE2E2', color: '#EF4444', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                            title="कैंडिडेट यूजर डिलीट करें"
                                        >
                                            <Trash2 size={16} /> {isMobile && <span style={{ marginLeft: '6px', fontSize: '12px' }}>यूजर हटाएं</span>}
                                        </button>
                                    </div>
                                </div>
                            );
                        }
                    })}
                </div>
            )}

            {/* Modals */}
            {commercialModalUser && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99999,
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(6px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    overflowY: 'auto'
                }}>
                    <div style={{
                        maxWidth: '900px',
                        width: '100%',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        position: 'relative'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
                            <button
                                onClick={() => setCommercialModalUser(null)}
                                style={{
                                    background: 'white',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: '36px',
                                    height: '36px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 10px rgba(0,0,0,0.2)'
                                }}
                            >
                                <X size={20} color="#0F172A" />
                            </button>
                        </div>
                        <CommercialManagerCard
                            userId={commercialModalUser.id}
                            userName={commercialModalUser.name}
                            assemblyName={commercialModalUser.assemblyName}
                            onUpdate={() => {
                                fetchData();
                            }}
                        />
                    </div>
                </div>
            )}

            {manageTeamModalOpen && selectedUser && (
                <ManageTeamModal
                    candidate={selectedUser}
                    campaigns={campaigns}
                    users={users}
                    onAssign={handleConfirmAssignToTeam}
                    onClose={() => setManageTeamModalOpen(false)}
                />
            )}

            {editModalOpen && selectedUser && (
                <CustomModal
                    title="प्रत्याशी प्रोफाइल अपडेट करें (नाम व फोटो)"
                    onClose={() => setEditModalOpen(false)}
                    onConfirm={handleConfirmEditName}
                    confirmLabel="सेव करें"
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {/* 📸 Photo Upload & Preview */}
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'block', marginBottom: '8px' }}>
                                प्रत्याशी की फोटो (Candidate Photo)
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', background: '#F8FAFC', padding: '14px 16px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                                <div style={{
                                    width: '72px',
                                    height: '72px',
                                    borderRadius: '18px',
                                    background: '#E2E8F0',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    boxShadow: '0 4px 10px rgba(0,0,0,0.06)',
                                    border: '2px solid white'
                                }}>
                                    {newImage ? (
                                        <img src={newImage} alt={newName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <Users size={32} color="#94A3B8" />
                                    )}
                                </div>
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <label style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '8px 14px',
                                        borderRadius: '10px',
                                        background: isUploadingImage ? '#94A3B8' : '#2563EB',
                                        color: 'white',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        cursor: isUploadingImage ? 'not-allowed' : 'pointer',
                                        width: 'fit-content'
                                    }}>
                                        {isUploadingImage ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                                        <span>{isUploadingImage ? 'अपलोड हो रहा है...' : 'नई फोटो चुनें'}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            style={{ display: 'none' }}
                                            disabled={isUploadingImage}
                                            onChange={handleImageUpload}
                                        />
                                    </label>
                                    {newImage && (
                                        <button
                                            type="button"
                                            onClick={() => setNewImage('')}
                                            style={{
                                                background: 'transparent',
                                                border: 'none',
                                                color: '#EF4444',
                                                fontSize: '11px',
                                                fontWeight: '700',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                padding: 0
                                            }}
                                        >
                                            <Trash2 size={12} /> फोटो हटाएं
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 👤 Name Input */}
                        <div>
                            <label style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'block', marginBottom: '6px' }}>
                                प्रत्याशी का नाम (Candidate Name)
                            </label>
                            <input
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                placeholder="प्रत्याशी का पूरा नाम लिखें"
                                style={{ width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid #CBD5E1', outline: 'none', fontWeight: '700', fontSize: '14px', background: 'white' }}
                            />
                        </div>

                        {/* 🚩 Party Selector */}
                        <div>
                            <PartySelector
                                value={selectedParty}
                                onChange={(val: string) => setSelectedParty(val)}
                                parties={parties}
                                candidateState={assemblies.find((a: any) => a.id === selectedUser.assemblyId)?.state}
                                label="राजनैतिक पार्टी (दल चुनें)"
                            />
                        </div>
                    </div>
                </CustomModal>
            )}

            {deleteModalOpen && selectedUser && (
                <CustomModal
                    title="यूजर हटाएं"
                    onClose={() => setDeleteModalOpen(false)}
                    onConfirm={handleConfirmDelete}
                    confirmLabel="हां, हटाएं"
                    confirmType="danger"
                >
                    <p style={{ fontWeight: '700', color: '#64748B', fontSize: '14px' }}>क्या आप वाकई <span style={{ color: '#0F172A' }}>{selectedUser.name}</span> को हटाना चाहते हैं? यह क्रिया वापस नहीं ली जा सकती।</p>
                </CustomModal>
            )}

            {statusModalOpen && selectedUser && (
                <CustomModal
                    title="स्टेटस बदलें"
                    onClose={() => setStatusModalOpen(false)}
                    onConfirm={handleConfirmStatusToggle}
                >
                    <p style={{ fontWeight: '700', color: '#64748B', fontSize: '14px' }}>यूजर <span style={{ color: '#0F172A' }}>{selectedUser.name}</span> का स्टेटस <span style={{ color: '#2563EB' }}>{selectedUser.status === 'Active' ? 'Pending' : 'Active'}</span> करना चाहते हैं?</p>
                </CustomModal>
            )}

            {removeAssemblyModalOpen && selectedUser && (
                <CustomModal
                    title="विधानसभा रिमूव करें"
                    onClose={() => setRemoveAssemblyModalOpen(false)}
                    onConfirm={() => handleConfirmAssignAssembly(null)}
                    confirmLabel="हां, विधानसभा हटाएं"
                    confirmType="danger"
                >
                    <p style={{ fontWeight: '700', color: '#64748B', fontSize: '14px' }}>
                        क्या आप वाकई <span style={{ color: '#0F172A' }}>{selectedUser.name}</span> से विधानसभा <span style={{ color: '#2563EB' }}>{assemblies.find(as => as.id === selectedUser.assemblyId)?.name || ''}</span> हटाना (Unassign) चाहते हैं?
                    </p>
                </CustomModal>
            )}

            {assignModalOpen && selectedUser && (
                <SelectAssemblyModal
                    assemblies={assemblies}
                    candidate={selectedUser}
                    campaign={campaigns.find(c => c.id === selectedUser.campaignId)}
                    onClose={() => setAssignModalOpen(false)}
                    onConfirm={handleConfirmAssignAssembly}
                />
            )}

            <style>{`
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `}</style>
        </div>
    );
}

function ManageTeamModal({ candidate, campaigns, users, onAssign, onClose }: any) {
    const [search, setSearch] = useState('');

    // Safety check: campaigns might be undefined if not passed down or empty
    const campaign = campaigns ? campaigns.find((c: any) => c.id === candidate.campaignId) : null;
    const [socialAccess, setSocialAccess] = useState(campaign?.accessToSocialSena || false);
    const [masterMobileAccess, setMasterMobileAccess] = useState(campaign?.allowMasterMobileAccess !== false);

    const handleToggleSocialAccess = async () => {
        if (!campaign) return;
        const newState = !socialAccess;
        setSocialAccess(newState);
        try {
            await updateCampaignSocialAccess(campaign.id, newState);
            onAssign(null, null); // Refresh data
        } catch (e: any) {
            alert(e.message);
            setSocialAccess(!newState); // Revert on error
        }
    };

    const handleToggleMasterMobile = async () => {
        if (!campaign) return;
        const newState = !masterMobileAccess;
        setMasterMobileAccess(newState);
        try {
            await updateCampaignMasterMobileAccess(campaign.id, newState);
            onAssign(null, null); // Refresh data
        } catch (e: any) {
            alert(e.message);
            setMasterMobileAccess(!newState);
        }
    };

    const currentLocalTeam = candidate.campaignId
        ? users.filter((u: any) =>
            u.campaignId === candidate.campaignId &&
            u.id !== candidate.id &&
            u.role === 'WORKER'
        )
        : [];

    // Social Team logic: Show if access is enabled OR directly assigned
    const currentSocialSena = users.filter((u: any) =>
        ['SOCIAL_MEDIA', 'SM_MANAGER', 'DESIGNER', 'EDITOR'].includes(u.role) && (
            (u.campaignId && u.campaignId === candidate.campaignId) ||
            (socialAccess && !u.campaignId && candidate.assemblyId && u.assemblyId === candidate.assemblyId) ||
            (socialAccess && u.sharedAssignments && u.sharedAssignments.some((sa: any) => sa.assemblyId === candidate.assemblyId))
        )
    );

    // Filter available pool
    const pool = users.filter((u: any) =>
        ['SOCIAL_MEDIA', 'SM_MANAGER', 'DESIGNER', 'EDITOR', 'WORKER'].includes(u.role) &&
        !currentSocialSena.find((cs: any) => cs.id === u.id) &&
        !currentLocalTeam.find((cl: any) => cl.id === u.id) &&
        (
            u.role === 'WORKER'
                ? (
                    // WORKERs: only show if completely free (no campaign, no assembly assigned)
                    // OR already on this candidate's campaign
                    (!u.campaignId && !u.assemblyId) ||
                    (candidate.campaignId && u.campaignId === candidate.campaignId)
                )
                : (
                    // Social roles: exclude only if assigned to another campaign
                    !u.campaignId ||
                    (candidate.campaignId && u.campaignId === candidate.campaignId)
                )
        )
    );

    const filteredPool = pool.filter((u: any) =>
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.mobile?.includes(search)
    );

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '12px', backdropFilter: 'blur(8px)' }}>
            <div onClick={onClose} style={{ position: 'absolute', inset: 0 }}></div>
            <div style={{ background: 'white', borderRadius: '20px', maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', zIndex: 1, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)' }}>
                <div style={{ padding: '18px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>टीम प्रबंधन</h3>
                        <p style={{ fontSize: '12px', color: '#64748B', fontWeight: '600', margin: 0 }}>कैंडिडेट: {candidate.name}</p>
                    </div>
                    <button onClick={onClose} style={{ background: '#F8FAFC', border: 'none', width: '32px', height: '32px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={16} /></button>
                </div>

                <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

                    {/* Master Mobile Access Permission Row */}
                    <div style={{ padding: '14px', background: masterMobileAccess ? '#F0FDF4' : '#F8FAFC', borderRadius: '16px', border: masterMobileAccess ? '1px solid #BBF7D0' : '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: '800', color: masterMobileAccess ? '#166534' : '#1E293B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Phone size={14} /> 📱 मास्टर मोबाइल डेटा
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                                {masterMobileAccess ? '✅ सभी जुटाए गए नंबर दिखेंगे' : '🔒 केवल खुद के वालंटियर्स के नंबर दिखेंगे'}
                            </div>
                        </div>
                        <button
                            onClick={handleToggleMasterMobile}
                            style={{
                                padding: '6px 14px',
                                borderRadius: '10px',
                                border: 'none',
                                background: masterMobileAccess ? '#166534' : '#64748B',
                                color: 'white',
                                fontSize: '11px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {masterMobileAccess ? 'चालू (ON)' : 'बंद (OFF)'}
                        </button>
                    </div>

                    {/* Current Team Section */}
                    <div>
                        <h4 style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.05em' }}>कैम्पेन वालंटियर टीम ({currentLocalTeam.length})</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '130px', overflowY: 'auto' }}>
                            {currentLocalTeam.map((u: any) => (
                                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 10px', background: '#F1F5F9', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#1E293B' }}>{u.name}</span>
                                    <button onClick={() => onAssign(u.id, null)} style={{ border: 'none', background: 'none', color: '#EF4444', cursor: 'pointer', padding: '2px' }}><X size={13} /></button>
                                </div>
                            ))}
                            {currentLocalTeam.length === 0 && <p style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600' }}>कोई टीम सदस्य नहीं जोड़ा गया है</p>}
                        </div>
                    </div>

                    {/* Add to Team */}
                    <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <h4 style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>सदस्य जोड़ें (Pool)</h4>
                        </div>
                        <div style={{ position: 'relative', marginBottom: '10px' }}>
                            <SearchIcon style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} size={14} />
                            <input
                                placeholder="यूजर का नाम या मोबाइल..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                style={{ width: '100%', padding: '10px 10px 10px 34px', borderRadius: '10px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '13px', fontWeight: '600' }}
                            />
                        </div>
                        <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {filteredPool.map((u: any) => (
                                <div key={u.id} style={{ padding: '10px', borderRadius: '10px', border: '1px solid #F8FAFC', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: '800', color: '#1E293B', fontSize: '13px', wordBreak: 'break-word' }}>{u.name}</div>
                                        <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '600' }}>
                                            {u.role === 'SOCIAL_MEDIA' ? 'Social Sena' :
                                                u.role === 'SM_MANAGER' ? 'Social Sena Mgr' :
                                                    u.role === 'DESIGNER' ? 'Designer' :
                                                        u.role === 'EDITOR' ? 'Video Editor' : u.role} • {u.mobile}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => onAssign(u.id, candidate.campaignId)}
                                        style={{ padding: '5px 10px', background: 'white', border: '1px solid #2563EB', color: '#2563EB', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', flexShrink: 0 }}
                                    >
                                        + जोड़ें
                                    </button>
                                </div>
                            ))}
                            {filteredPool.length === 0 && <p style={{ textAlign: 'center', padding: '16px', color: '#94A3B8', fontSize: '11px', fontWeight: '600' }}>कोई उपलब्ध सदस्य नहीं</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function CustomModal({ title, children, onClose, onConfirm, confirmLabel = "अपडेट करें", confirmType = "primary" }: any) {
    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '12px', backdropFilter: 'blur(8px)' }}>
            <div onClick={onClose} style={{ position: 'absolute', inset: 0 }}></div>
            <div style={{ background: 'white', borderRadius: '20px', maxWidth: '450px', width: '100%', position: 'relative', zIndex: 1, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
                <div style={{ padding: '18px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', margin: 0 }}>{title}</h3>
                    <button onClick={onClose} style={{ background: '#F8FAFC', border: 'none', width: '32px', height: '32px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={16} /></button>
                </div>
                <div style={{ padding: '20px' }}>{children}</div>
                <div style={{ padding: '16px 20px', background: '#F8FAFC', display: 'flex', gap: '10px' }}>
                    <button onClick={onClose} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', background: 'white', color: '#64748B', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}>रद्द करें</button>
                    <button onClick={onConfirm} style={{ flex: 1.5, padding: '12px', borderRadius: '12px', background: confirmType === 'danger' ? '#EF4444' : '#2563EB', color: 'white', border: 'none', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}>{confirmLabel}</button>
                </div>
            </div>
        </div>
    );
}

function SelectAssemblyModal({ assemblies, candidate, campaign, onClose, onConfirm }: any) {
    const currentId = candidate?.assemblyId;
    const [selected, setSelected] = useState(currentId || '');
    const [allowMobileAccess, setAllowMobileAccess] = useState(campaign?.allowMasterMobileAccess !== false);

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '12px', backdropFilter: 'blur(8px)' }}>
            <div onClick={onClose} style={{ position: 'absolute', inset: 0 }}></div>
            <div style={{ background: 'white', borderRadius: '20px', maxWidth: '480px', width: '100%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', zIndex: 1, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)' }}>
                <div style={{ padding: '18px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', margin: 0 }}>विधानसभा असाइन करें</h3>
                        <p style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', marginTop: '2px', margin: 0 }}>कैंडिडेट: {candidate?.name}</p>
                    </div>
                    <button onClick={onClose} style={{ background: '#F8FAFC', border: 'none', width: '32px', height: '32px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={16} /></button>
                </div>
                <div style={{ padding: '18px 20px' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                        विधानसभा क्षेत्र चुनें (Select Assembly)
                    </label>
                    <select
                        value={selected}
                        onChange={e => setSelected(e.target.value)}
                        style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #CBD5E1', outline: 'none', fontWeight: '700', fontSize: '14px', background: 'white' }}
                    >
                        <option value="">-- कोई नहीं (असाइन न करें) --</option>
                        {assemblies.map((a: any) => (
                            <option key={a.id} value={a.id}>{a.name} ({a.district})</option>
                        ))}
                    </select>

                    {/* Master Mobile Access Permission Toggle */}
                    <div style={{
                        padding: '12px 14px',
                        background: allowMobileAccess ? '#F0FDF4' : '#F8FAFC',
                        borderRadius: '14px',
                        border: allowMobileAccess ? '1px solid #BBF7D0' : '1px solid #E2E8F0',
                        marginTop: '16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap'
                    }}>
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: allowMobileAccess ? '#166534' : '#1E293B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Phone size={13} /> 📱 मास्टर मोबाइल एक्सेस
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                                {allowMobileAccess ? '✅ सभी मोबाइल नंबर दिखेंगे' : '🔒 केवल खुद के नंबर'}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAllowMobileAccess(!allowMobileAccess)}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '10px',
                                border: 'none',
                                background: allowMobileAccess ? '#166534' : '#64748B',
                                color: 'white',
                                fontSize: '11px',
                                fontWeight: '800',
                                cursor: 'pointer'
                            }}
                        >
                            {allowMobileAccess ? 'ON' : 'OFF'}
                        </button>
                    </div>
                </div>

                <div style={{ padding: '16px 20px', background: '#F8FAFC', display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    {currentId ? (
                        <button
                            type="button"
                            onClick={() => onConfirm(null, allowMobileAccess)}
                            style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid #FCA5A5', background: '#FEF2F2', color: '#DC2626', fontWeight: '800', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                            <Trash2 size={14} /> हटाएं
                        </button>
                    ) : <div />}
                    <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={onClose} style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid #E2E8F0', background: 'white', color: '#64748B', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}>रद्द करें</button>
                        <button onClick={() => onConfirm(selected ? parseInt(selected) : null, allowMobileAccess)} style={{ padding: '10px 18px', borderRadius: '12px', background: '#2563EB', color: 'white', border: 'none', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}>असाइन करें</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
