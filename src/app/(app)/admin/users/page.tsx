'use client';

import React, { useState, useEffect } from 'react';
import { getUsers, getAssemblies, setUserStatus, setUserRole, assignUserToAssembly, deleteUser, getCampaigns, assignUserToCampaign, setUserWorkerType, updateAssembly, updateUserName, createUserSecure, secureUpdateUserPassword, getParties } from '@/app/actions/admin';
import { validatePasswordStrength } from '@/lib/validation';
import { useSession } from '@/hooks/useSafeSession';
import {
    Shield, Clock, Trash2, Ban, CheckCircle,
    Users as UsersIcon, Building2, ChevronDown, ChevronRight,
    Mail, AlertCircle, UserCheck, Star, User, Edit, Share2, X, Lock, Key, Search,
    Crown, Briefcase, Award, Flag, Eye, EyeOff
} from 'lucide-react';

export default function UsersPage() {
    const { data: session } = useSession();
    const currentUser = session?.user as any;

    const [users, setUsers] = useState<any[]>(() => {
        if (typeof window === 'undefined') return [];
        try {
            const cached = localStorage.getItem('va_cached_admin_users');
            if (cached) return JSON.parse(cached);
        } catch {}
        return [];
    });
    const [assemblies, setAssemblies] = useState<any[]>(() => {
        if (typeof window === 'undefined') return [];
        try {
            const cached = localStorage.getItem('va_cached_assemblies_admin') || localStorage.getItem('va_cached_assemblies');
            if (cached) return JSON.parse(cached);
        } catch {}
        return [];
    });
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [parties, setParties] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
        'pending': true,
        'admins': true,
        'candidates': true,
        'workers': true,
        'others': true
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('ALL');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    // Premium Modals State
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);

    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [editMode, setEditMode] = useState<'USER_NAME' | 'CANDIDATE_NAME'>('USER_NAME');
    const [newInput, setNewInput] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [newMobileInput, setNewMobileInput] = useState('');
    const [selectedParty, setSelectedParty] = useState('');
    const [targetAssemblyId, setTargetAssemblyId] = useState<number | null>(null);
    const [feedbackMessage, setFeedbackMessage] = useState({ title: '', message: '', type: 'success' });

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const assemblyId = params.get('assembly');
        if (assemblyId) {
            setExpandedGroups(prev => ({ ...prev, [`assembly-${assemblyId}`]: true }));
        }
        fetchData();

        const checkMobile = () => setIsMobile(window.innerWidth < 1024);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    async function fetchData() {
        try {
            const [uRes, aRes, cRes, pRes] = await Promise.allSettled([getUsers(), getAssemblies(), getCampaigns(), getParties()]);
            if (uRes.status === 'fulfilled' && uRes.value) {
                setUsers(uRes.value);
                try { localStorage.setItem('va_cached_admin_users', JSON.stringify(uRes.value)); } catch {}
            }
            if (aRes.status === 'fulfilled' && aRes.value) setAssemblies(aRes.value);
            if (cRes.status === 'fulfilled' && cRes.value) setCampaigns(cRes.value);
            if (pRes.status === 'fulfilled' && pRes.value) setParties(pRes.value || []);
        } catch (e) {
            console.error('Error fetching admin users:', e);
        } finally {
            setLoading(false);
        }
    }

    const showFeedback = (title: string, message: string, type: string = 'success') => {
        setFeedbackMessage({ title, message, type });
        setFeedbackModalOpen(true);
    };

    const handleUpdateStatus = async (id: number, status: string) => {
        await setUserStatus(id, status);
        fetchData();
    };

    const handleUpdateRole = async (id: number, role: string) => {
        try {
            await setUserRole(id, role);
            fetchData();
        } catch (error: any) {
            showFeedback('त्रुटि', error.message, 'error');
        }
    };

    const handleAssignAssembly = async (userId: number, assemblyId: string) => {
        await assignUserToAssembly(userId, assemblyId ? parseInt(assemblyId) : null);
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

    // Trigger Handlers
    const triggerUpdateCandidateName = (assemblyId: number, currentName: string) => {
        setTargetAssemblyId(assemblyId);
        setNewInput(currentName || '');
        setEditMode('CANDIDATE_NAME');
        setEditModalOpen(true);
    };

    const triggerUpdateUserName = (user: any) => {
        setSelectedUser(user);
        setNewInput(user.name || '');
        setNewMobileInput(user.mobile || '');
        const userAssm = assemblies.find(a => a.id === user.assemblyId);
        setSelectedParty(userAssm?.party || '');
        setEditMode('USER_NAME');
        setEditModalOpen(true);
    };

    const triggerChangePassword = (user: any) => {
        setSelectedUser(user);
        setNewInput('');
        setShowPassword(false);
        setPasswordModalOpen(true);
    };

    const triggerDelete = (user: any) => {
        setSelectedUser(user);
        setDeleteModalOpen(true);
    };

    // Action Confirmation Handlers
    const confirmUpdateName = async () => {
        if (!newInput.trim()) return;
        if (editMode === 'CANDIDATE_NAME' && targetAssemblyId) {
            await updateAssembly(targetAssemblyId, { candidateName: newInput.trim() });
        } else if (editMode === 'USER_NAME' && selectedUser) {
            await updateUserName(selectedUser.id, newInput.trim(), newMobileInput.trim());
            if (selectedUser.role === 'CANDIDATE' && selectedUser.assemblyId) {
                const matchedParty = parties.find(p => p.name === selectedParty);
                await updateAssembly(selectedUser.assemblyId, {
                    candidateName: newInput.trim(),
                    party: selectedParty || undefined,
                    partyLogoUrl: matchedParty?.logo || undefined
                });
            }
        }
        setEditModalOpen(false);
        fetchData();
    };

    const confirmChangePassword = async () => {
        if (!selectedUser) return;
        const validation = validatePasswordStrength(newInput);
        if (!validation.isValid) {
            showFeedback('पासवर्ड आवश्यकता', validation.message, 'error');
            return;
        }
        try {
            const res = await secureUpdateUserPassword(selectedUser.id, newInput.trim());
            if (res && (res as any).success === false) {
                showFeedback('त्रुटि', (res as any).error || 'पासवर्ड बदलने में त्रुटि हुई', 'error');
                return;
            }
            setPasswordModalOpen(false);
            showFeedback('सफलता', 'पासवर्ड सफलतापूर्वक बदल दिया गया है!');
        } catch (error: any) {
            showFeedback('त्रुटि', error?.message || 'पासवर्ड बदलने में त्रुटि हुई', 'error');
        }
    };

    const confirmDelete = async () => {
        if (!selectedUser) return;
        await deleteUser(selectedUser.id);
        setDeleteModalOpen(false);
        fetchData();
        showFeedback('सफलता', 'यूजर को हटा दिया गया है।');
    };

    const handleCreateUser = async (data: any) => {
        try {
            const newUser = await createUserSecure(data);
            if (data.role === 'CANDIDATE' && data.assemblyId && data.party) {
                const matchedParty = parties.find(p => p.name === data.party);
                await updateAssembly(data.assemblyId, {
                    candidateName: data.name,
                    party: data.party,
                    partyLogoUrl: matchedParty?.logo || undefined
                });
            }
            fetchData();
            setShowCreateModal(false);
            showFeedback('सफलता', 'नया यूजर सफलतापूर्वक बना दिया गया है!');
        } catch (error: any) {
            showFeedback('त्रुटि', error.message, 'error');
        }
    };

    const toggleGroup = (id: string) => {
        setExpandedGroups(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const filteredUsers = users.filter(u => {
        const matchesSearch = !searchQuery ||
            u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.mobile?.includes(searchQuery) ||
            u.role?.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesRole = roleFilter === 'ALL' ||
            (roleFilter === 'WORKER' ? (u.role === 'WORKER' || u.role === 'ELECTION_MANAGER') : u.role === roleFilter);

        return matchesSearch && matchesRole;
    });

    const pendingUsers = filteredUsers.filter(u => u.status === 'Pending');
    const globalAdmins = filteredUsers.filter(u => (u.role === 'ADMIN' || u.role === 'SUPERADMIN') && u.status !== 'Pending');

    // Group candidates and their campaign workers into separate teams
    const activeNonAdmins = filteredUsers.filter(u => u.status !== 'Pending' && u.role !== 'ADMIN' && u.role !== 'SUPERADMIN');

    const candidateUsers = activeNonAdmins.filter(u => u.role === 'CANDIDATE');
    const workerUsers = activeNonAdmins.filter(u => u.role !== 'CANDIDATE');

    const campaignGroupsMap: Record<string, { id: string, title: string, candidate: any | null, workers: any[] }> = {};
    const assignedWorkerIds = new Set<number>();
    const unassignedMembers: any[] = [];

    // Helper to determine worker rank in hierarchy
    const getWorkerHierarchyRank = (u: any) => {
        if (u.role === 'ELECTION_MANAGER') return 1;
        const wt = u.worker?.type || 'FIELD';
        if (wt === 'SOCIAL_MEDIA_INCHARGE' || wt === 'SOCIAL_MEDIA') return 2;
        if (wt === 'BOOTH_MANAGER' || wt === 'BOOTH') return 3;
        if (wt === 'PANNA_PRAMUKH' || wt === 'PANNA') return 4;
        return 5; // FIELD / GROUND
    };

    // 1. Create a dedicated team card for EACH Candidate user
    candidateUsers.forEach(cand => {
        const asmId = cand.assemblyId || cand.campaign?.assemblyId;
        const asmObj = assemblies.find(a => a.id === asmId) || cand.assembly;
        const asmTitle = asmObj ? `${asmObj.nameHindi || asmObj.name} (${asmObj.number})` : (asmId ? `विधानसभा #${asmId}` : 'बिना विधानसभा');
        const groupKey = `candidate-team-${cand.id}`;

        // Find workers belonging to this candidate's campaign or assembly
        const myWorkers = workerUsers.filter(w => {
            if (assignedWorkerIds.has(w.id)) return false;
            // Match by campaignId
            if (cand.campaignId && w.campaignId === cand.campaignId) {
                assignedWorkerIds.add(w.id);
                return true;
            }
            // Match by assemblyId if worker has no other campaign
            if (!w.campaignId && w.assemblyId && w.assemblyId === cand.assemblyId) {
                const otherCandidatesInSameAsm = candidateUsers.filter(c => c.id !== cand.id && c.assemblyId === cand.assemblyId);
                if (otherCandidatesInSameAsm.length === 0) {
                    assignedWorkerIds.add(w.id);
                    return true;
                }
                // If multiple candidates in same assembly, match if worker name mentions candidate
                if (w.name && w.name.includes(cand.name)) {
                    assignedWorkerIds.add(w.id);
                    return true;
                }
            }
            return false;
        });

        campaignGroupsMap[groupKey] = {
            id: groupKey,
            title: `प्रत्याशी ${cand.name} एवं टीम - ${asmTitle}`,
            candidate: cand,
            workers: myWorkers
        };
    });

    // 2. Any remaining workers grouped by their assembly team or unassigned
    workerUsers.forEach(w => {
        if (!assignedWorkerIds.has(w.id)) {
            const asmId = w.assemblyId || w.campaign?.assemblyId;
            if (asmId) {
                const groupKey = `assembly-team-${asmId}`;
                if (!campaignGroupsMap[groupKey]) {
                    const asmObj = assemblies.find(a => a.id === asmId) || w.assembly;
                    const asmTitle = asmObj ? `${asmObj.nameHindi || asmObj.name} (${asmObj.number})` : `विधानसभा #${asmId}`;
                    campaignGroupsMap[groupKey] = {
                        id: groupKey,
                        title: `विधानसभा टीम - ${asmTitle}`,
                        candidate: null,
                        workers: []
                    };
                }
                campaignGroupsMap[groupKey].workers.push(w);
                assignedWorkerIds.add(w.id);
            } else {
                unassignedMembers.push(w);
            }
        }
    });

    // Sort workers in each team according to hierarchy: Election Manager -> Booth Manager -> Panna Pramukh -> Ground Worker
    Object.values(campaignGroupsMap).forEach(group => {
        group.workers.sort((a, b) => getWorkerHierarchyRank(a) - getWorkerHierarchyRank(b));
    });

    const campaignGroups = Object.values(campaignGroupsMap);

    return (
        <div style={{ paddingBottom: '40px', width: '100%', overflowX: 'hidden' }}>
            <div style={{ marginBottom: '24px', display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: isMobile ? '24px' : '32px', fontWeight: '900', color: '#1E293B', margin: 0 }}>यूजर मास्टर</h1>
                    <p style={{ color: '#64748B', fontSize: isMobile ? '13px' : '15px', fontWeight: '600', marginTop: '4px' }}>सिस्टम के सभी मुख्य यूजर्स, प्रत्याशी और वालंटियर्स का प्रबंधन</p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    style={{
                        width: isMobile ? '100%' : 'auto',
                        padding: '12px 20px',
                        background: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '14px',
                        fontWeight: '800',
                        fontSize: '13px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px'
                    }}
                >
                    <UsersIcon size={18} /> नया यूजर बनाएं
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '16px', marginBottom: '32px' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                    <Search size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                    <input
                        type="text"
                        placeholder="नाम, मोबाइल या रोल से खोजें..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ width: '100%', padding: '16px 16px 16px 52px', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', outline: 'none', fontSize: '15px', fontWeight: '600', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}
                    />
                </div>
                <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    style={{
                        width: isMobile ? '100%' : 'auto',
                        padding: '16px 24px',
                        borderRadius: '20px',
                        border: '1.5px solid rgba(255, 255, 255, 0.9)',
                        background: 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                        outline: 'none',
                        fontWeight: '700',
                        color: '#475569',
                        cursor: 'pointer'
                    }}
                >
                    <option value="ALL">सभी रोल्स</option>
                    <option value="ADMIN">एडमिन (Admins)</option>
                    <option value="CANDIDATE">प्रत्याशी (Candidates)</option>
                    <option value="WORKER">वालंटियर (Election Manager & Volunteers)</option>
                </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {loading && users.length === 0 && (
                    <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                        <div style={{ width: '36px', height: '36px', border: '3px solid #E2E8F0', borderTopColor: '#2563EB', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }}></div>
                        <p style={{ color: '#64748B', fontWeight: '700', fontSize: '14px' }}>यूजर डेटा लोड हो रहा है...</p>
                        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                    </div>
                )}
                {/* Pending Approval Section */}
                <UserGroupSection
                    title="पेंडिंग अप्रूवल"
                    icon={<Clock size={20} color="#F59E0B" />}
                    users={pendingUsers}
                    id="pending"
                    expanded={expandedGroups['pending'] ?? true}
                    onToggle={toggleGroup}
                    onUpdateStatus={handleUpdateStatus}
                    onUpdateRole={handleUpdateRole}
                    onAssignAssembly={handleAssignAssembly}
                    onEditName={triggerUpdateUserName}
                    onChangePassword={triggerChangePassword}
                    onDelete={triggerDelete}
                />

                {/* System Admins Section */}
                <UserGroupSection
                    title="सिस्टम एडमिन्स"
                    icon={<Shield size={20} color="#6366F1" />}
                    users={globalAdmins}
                    id="admins"
                    expanded={expandedGroups['admins'] ?? true}
                    onToggle={toggleGroup}
                    onUpdateStatus={handleUpdateStatus}
                    onUpdateRole={handleUpdateRole}
                    onAssignAssembly={handleAssignAssembly}
                    onEditName={triggerUpdateUserName}
                    onChangePassword={triggerChangePassword}
                    onDelete={triggerDelete}
                    isAdminSection={true}
                />

                {/* Candidate & Campaign Teams */}
                {campaignGroups.map(group => (
                    <CampaignTeamSection
                        key={group.id}
                        id={group.id}
                        title={group.title}
                        candidate={group.candidate}
                        workers={group.workers}
                        expanded={expandedGroups[group.id] ?? true}
                        onToggle={toggleGroup}
                        onUpdateStatus={handleUpdateStatus}
                        onUpdateRole={handleUpdateRole}
                        onUpdateWorkerType={handleUpdateWorkerType}
                        onEditName={triggerUpdateUserName}
                        onDelete={triggerDelete}
                        onChangePassword={triggerChangePassword}
                    />
                ))}

                {/* Unassigned Members */}
                {unassignedMembers.length > 0 && (
                    <UserGroupSection
                        title="अन्य सदस्य"
                        icon={<User size={20} color="#64748B" />}
                        users={unassignedMembers}
                        id="others"
                        expanded={expandedGroups['others'] ?? true}
                        onToggle={toggleGroup}
                        onUpdateStatus={handleUpdateStatus}
                        onUpdateRole={handleUpdateRole}
                        onUpdateWorkerType={handleUpdateWorkerType}
                        onAssignAssembly={handleAssignAssembly}
                        onEditName={triggerUpdateUserName}
                        onChangePassword={triggerChangePassword}
                        onDelete={triggerDelete}
                    />
                )}
            </div>

            {/* --- Modals --- */}
            {editModalOpen && (
                <PremiumModal
                    title={editMode === 'USER_NAME' ? "यूजर का नाम बदलें" : "कैंडिडेट का नाम बदलें"}
                    onClose={() => setEditModalOpen(false)}
                    actions={[
                        { label: 'रद्द करें', onClick: () => setEditModalOpen(false), type: 'secondary' },
                        { label: 'अपडेट करें', onClick: confirmUpdateName, type: 'primary' }
                    ]}
                >
                    <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '8px' }}>
                                {editMode === 'USER_NAME' ? "यूजर का नाम" : "कैंडिडेट का नाम"}
                            </label>
                            <input
                                type="text"
                                value={newInput}
                                onChange={(e) => setNewInput(e.target.value)}
                                autoFocus
                                placeholder="यहाँ नाम लिखें..."
                                style={{ width: '100%', padding: '16px', borderRadius: '16px', border: '2px solid #E2E8F0', outline: 'none', fontSize: '16px', fontWeight: '600' }}
                            />
                        </div>
                        {editMode === 'USER_NAME' && (
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '8px' }}>
                                    मोबाइल नंबर (लॉगिन आईडी)
                                </label>
                                <input
                                    type="text"
                                    value={newMobileInput}
                                    onChange={(e) => setNewMobileInput(e.target.value)}
                                    placeholder="यहाँ मोबाइल नंबर लिखें..."
                                    style={{ width: '100%', padding: '16px', borderRadius: '16px', border: '2px solid #E2E8F0', outline: 'none', fontSize: '16px', fontWeight: '600' }}
                                />
                            </div>
                        )}
                        {selectedUser?.role === 'CANDIDATE' && (() => {
                            const candidateAssembly = assemblies.find(a => a.id === selectedUser?.assemblyId);
                            const candidateState = candidateAssembly?.state?.trim();
                            return (
                                <PartySelector
                                    value={selectedParty}
                                    onChange={(val: string) => setSelectedParty(val)}
                                    parties={parties}
                                    candidateState={candidateState}
                                />
                            );
                        })()}
                    </div>
                </PremiumModal>
            )}

            {passwordModalOpen && selectedUser && (
                <PremiumModal
                    title={`${selectedUser.name} का पासवर्ड बदलें`}
                    onClose={() => setPasswordModalOpen(false)}
                    actions={[
                        { label: 'रद्द करें', onClick: () => setPasswordModalOpen(false), type: 'secondary' },
                        { label: 'पासवर्ड सेव करें', onClick: confirmChangePassword, type: 'primary' }
                    ]}
                >
                    <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ background: '#F8FAFC', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '700' }}>यूजर / प्रत्याशी:</div>
                            <div style={{ fontSize: '15px', color: '#0F172A', fontWeight: '800' }}>{selectedUser.name} <span style={{ color: '#2563EB', fontWeight: '700', fontSize: '13px' }}>({selectedUser.mobile})</span></div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '8px' }}>
                                नया पासवर्ड दर्ज करें
                            </label>
                            <div style={{ position: 'relative', width: '100%' }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={newInput}
                                    onChange={(e) => setNewInput(e.target.value)}
                                    autoFocus
                                    placeholder="उदा. Vikas@123"
                                    style={{
                                        width: '100%',
                                        padding: '14px 48px 14px 16px',
                                        borderRadius: '14px',
                                        border: '2px solid #E2E8F0',
                                        outline: 'none',
                                        fontSize: '15px',
                                        fontWeight: '700',
                                        color: '#0F172A',
                                        transition: 'border-color 0.2s',
                                        letterSpacing: showPassword ? 'normal' : '2px'
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#64748B',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: '6px',
                                        borderRadius: '8px'
                                    }}
                                    title={showPassword ? 'पासवर्ड छिपाएं' : 'पासवर्ड देखें'}
                                >
                                    {showPassword ? <EyeOff size={18} color="#2563EB" /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* Password Security Live Requirements */}
                        <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '14px' }}>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '8px' }}>
                                🔒 पासवर्ड सुरक्षा नियम (Security Checklist):
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '11.5px', fontWeight: '700' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: newInput.length >= 6 ? '#16A34A' : '#94A3B8' }}>
                                    {newInput.length >= 6 ? '✓' : '○'} कम से कम 6 अक्षर
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: /[A-Z]/.test(newInput) ? '#16A34A' : '#94A3B8' }}>
                                    {/[A-Z]/.test(newInput) ? '✓' : '○'} 1 बड़ा अक्षर (A-Z)
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: /[a-z]/.test(newInput) ? '#16A34A' : '#94A3B8' }}>
                                    {/[a-z]/.test(newInput) ? '✓' : '○'} 1 छोटा अक्षर (a-z)
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: /[0-9]/.test(newInput) ? '#16A34A' : '#94A3B8' }}>
                                    {/[0-9]/.test(newInput) ? '✓' : '○'} 1 अंक (0-9)
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: /[!@#$%^&*(),.?":{}|<>]/.test(newInput) ? '#16A34A' : '#94A3B8', gridColumn: 'span 2' }}>
                                    {/[!@#$%^&*(),.?":{}|<>]/.test(newInput) ? '✓' : '○'} 1 स्पेशल कैरेक्टर (@, #, $, ! आदि)
                                </div>
                            </div>
                        </div>
                    </div>
                </PremiumModal>
            )}

            {deleteModalOpen && selectedUser && (
                <PremiumModal
                    title="यूजर को हटाएं"
                    onClose={() => setDeleteModalOpen(false)}
                    actions={[
                        { label: 'रद्द करें', onClick: () => setDeleteModalOpen(false), type: 'secondary' },
                        { label: 'हां, हटाएं', onClick: confirmDelete, type: 'danger' }
                    ]}
                >
                    <div style={{ padding: '32px', textAlign: 'center' }}>
                        <div style={{ width: '64px', height: '64px', background: '#FEF2F2', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                            <AlertCircle size={32} color="#DC2626" />
                        </div>
                        <h4 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>{selectedUser.name}</h4>
                        <p style={{ color: '#64748B', fontSize: '15px', fontWeight: '500' }}>क्या आप वाकई इस यूजर को सिस्टम से हटाना चाहते हैं? यह क्रिया वापस नहीं ली जा सकती।</p>
                    </div>
                </PremiumModal>
            )}

            {feedbackModalOpen && (
                <PremiumModal
                    title={feedbackMessage.title}
                    onClose={() => setFeedbackModalOpen(false)}
                    actions={[{ label: 'ठीक है', onClick: () => setFeedbackModalOpen(false), type: 'primary' }]}
                >
                    <div style={{ padding: '32px', textAlign: 'center' }}>
                        <div style={{ width: '64px', height: '64px', background: feedbackMessage.type === 'success' ? '#DCFCE7' : '#FEE2E2', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                            {feedbackMessage.type === 'success' ? <CheckCircle size={32} color="#15803D" /> : <AlertCircle size={32} color="#DC2626" />}
                        </div>
                        <p style={{ color: '#1E293B', fontSize: '16px', fontWeight: '700' }}>{feedbackMessage.message}</p>
                    </div>
                </PremiumModal>
            )}

            {showCreateModal && (
                <CreateUserModal
                    onClose={() => setShowCreateModal(false)}
                    onSave={handleCreateUser}
                    assemblies={assemblies}
                    campaigns={campaigns}
                    parties={parties}
                    users={users}
                />
            )}
        </div>
    );
}

/**
 * 👑 Campaign & Candidate Team Section with Hierarchical Layout
 */
function CampaignTeamSection({ id, title, candidate, workers, expanded, onToggle, onUpdateStatus, onUpdateRole, onUpdateWorkerType, onEditName, onDelete, onChangePassword }: any) {
    const totalCount = (candidate ? 1 : 0) + (workers?.length || 0);

    const getWorkerSelectValue = (user: any) => {
        if (user.role === 'ELECTION_MANAGER') return 'ELECTION_MANAGER';
        const wt = user.worker?.type || 'FIELD';
        if (wt === 'SOCIAL_MEDIA_INCHARGE' || wt === 'SOCIAL_MEDIA') return 'WORKER_SOCIAL_MEDIA_INCHARGE';
        if (wt === 'BOOTH_MANAGER' || wt === 'BOOTH') return 'WORKER_BOOTH_MANAGER';
        if (wt === 'PANNA_PRAMUKH' || wt === 'PANNA') return 'WORKER_PANNA_PRAMUKH';
        return 'WORKER_FIELD';
    };

    return (
        <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
            {/* Group Header Button */}
            <button
                onClick={() => onToggle(id)}
                style={{ width: '100%', padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: expanded ? 'rgba(248, 250, 252, 0.5)' : 'transparent', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '42px', height: '42px', background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)', border: '1px solid #FCD34D', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Star size={22} color="#D97706" />
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <h3 style={{ fontSize: '17px', fontWeight: '900', color: '#1E293B' }}>{title}</h3>
                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: '600' }}>
                            1 मुख्य प्रत्याशी + {workers?.length || 0} वालंटियर्स (कुल {totalCount} सदस्य)
                        </p>
                    </div>
                </div>
                {expanded ? <ChevronDown size={20} color="#94A3B8" /> : <ChevronRight size={20} color="#94A3B8" />}
            </button>

            {expanded && (
                <div style={{ borderTop: '1px solid #F1F5F9', padding: '16px 12px' }}>
                    {/* 👑 CANDIDATE CARD (Top Leader) */}
                    {candidate ? (
                        <div style={{
                            background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                            border: '2px solid #FDE68A',
                            borderRadius: '16px',
                            padding: '16px',
                            marginBottom: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '14px',
                            boxShadow: '0 2px 8px rgba(245, 158, 11, 0.08)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                                    <div style={{ width: '42px', height: '42px', background: '#F59E0B', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0, boxShadow: '0 4px 10px rgba(245, 158, 11, 0.3)' }}>
                                        <Crown size={22} />
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                            <h4 style={{ fontSize: '16px', fontWeight: '900', color: '#92400E', margin: 0, wordBreak: 'break-word' }}>{candidate.name}</h4>
                                            <span style={{ padding: '2px 8px', background: '#B45309', color: 'white', borderRadius: '6px', fontSize: '11px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                <Award size={12} /> प्रत्याशी
                                            </span>
                                            {candidate.party && (
                                                <span style={{ padding: '2px 8px', background: '#FEF3C7', border: '1px solid #FCD34D', color: '#B45309', borderRadius: '6px', fontSize: '11px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                    <Flag size={11} /> {candidate.party}
                                                </span>
                                            )}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#B45309', fontWeight: '600', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                                            <span>📞 {candidate.mobile}</span>
                                            {candidate.assembly?.name && (
                                                <span style={{ padding: '2px 6px', background: 'white', border: '1px solid #FCD34D', borderRadius: '6px', fontSize: '10px', fontWeight: '700', color: '#92400E' }}>
                                                    📍 {candidate.assembly.nameHindi || candidate.assembly.name}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '100px', background: candidate.status === 'Active' ? '#DCFCE7' : '#FEE2E2', color: candidate.status === 'Active' ? '#15803D' : '#991B1B', fontSize: '11px', fontWeight: '800' }}>
                                        <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor' }}></div>
                                        {candidate.status === 'Active' ? 'सक्रिय' : 'ब्लॉक'}
                                    </div>
                                    {onEditName && <button onClick={() => onEditName(candidate)} style={{ width: '32px', height: '32px', border: '1px solid #FCD34D', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#92400E', cursor: 'pointer' }} title="नाम सुधारें"><Edit size={14} /></button>}
                                    {onChangePassword && <button onClick={() => onChangePassword(candidate)} style={{ width: '32px', height: '32px', border: '1px solid #FCD34D', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB', cursor: 'pointer' }} title="पासवर्ड बदलें"><Key size={14} /></button>}
                                    <button onClick={() => onUpdateStatus(candidate.id, candidate.status === 'Active' ? 'Blocked' : 'Active')} style={{ width: '32px', height: '32px', border: '1px solid #FCD34D', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: candidate.status === 'Active' ? '#DC2626' : '#16A34A', cursor: 'pointer' }} title={candidate.status === 'Active' ? 'ब्लॉक करें' : 'अनब्लॉक करें'}>{candidate.status === 'Active' ? <Ban size={14} /> : <CheckCircle size={14} />}</button>
                                    {onDelete && <button onClick={() => onDelete(candidate)} style={{ width: '32px', height: '32px', border: '1px solid #FECACA', background: '#FEF2F2', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626', cursor: 'pointer' }} title="हटाएं"><Trash2 size={14} /></button>}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div style={{ padding: '12px 16px', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #CBD5E1', marginBottom: '14px', color: '#64748B', fontSize: '12px', fontWeight: '700' }}>
                            ⚠️ इस विधानसभा के लिए कोई प्रत्याशी असाइन नहीं है।
                        </div>
                    )}

                    {/* 👥 WORKERS & TEAM TABLE */}
                    <div style={{ marginBottom: '8px', padding: '0 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <h5 style={{ fontSize: '14px', fontWeight: '900', color: '#334155', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Briefcase size={16} color="#2563EB" /> प्रत्याशी की टीम व वालंटियर्स ({workers?.length || 0})
                        </h5>
                        <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                            हेरारिकी: इलेक्शन मैनेजर ➔ सोशल मीडिया इंचार्ज ➔ बूथ मैनेजर ➔ पन्ना प्रमुख ➔ ग्राउंड वालंटियर
                        </span>
                    </div>

                    <div className="responsive-table-wrapper" style={{ border: '1px solid #E2E8F0', borderRadius: '16px', overflowX: 'auto' }}>
                        <table style={{ width: '100%', minWidth: '750px', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                                    <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>वालंटियर / मोबाइल</th>
                                    <th style={{ padding: '14px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>पद / रोल (Role)</th>
                                    <th style={{ padding: '14px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>स्टेटस</th>
                                    <th style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', textAlign: 'right' }}>एक्शन</th>
                                </tr>
                            </thead>
                            <tbody>
                                {workers?.map((u: any) => {
                                    const isElectionManager = u.role === 'ELECTION_MANAGER';
                                    const isSocialMedia = u.worker?.type === 'SOCIAL_MEDIA_INCHARGE' || u.worker?.type === 'SOCIAL_MEDIA';
                                    return (
                                        <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9', background: isElectionManager ? '#F8FAFC' : isSocialMedia ? '#FDF4FF' : 'white', transition: 'background 0.2s' }}>
                                            <td style={{ padding: '14px 20px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    <div style={{
                                                        width: '36px',
                                                        height: '36px',
                                                        background: isElectionManager ? '#EFF6FF' : isSocialMedia ? '#FAE8FF' : '#F1F5F9',
                                                        color: isElectionManager ? '#2563EB' : isSocialMedia ? '#A855F7' : '#64748B',
                                                        border: isElectionManager ? '1px solid #BFDBFE' : isSocialMedia ? '1px solid #F0ABFC' : 'none',
                                                        borderRadius: '10px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}>
                                                        {isElectionManager ? <Briefcase size={18} /> : isSocialMedia ? <Share2 size={18} /> : <User size={18} />}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: '800', color: '#1E293B', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            {u.name}
                                                            {isElectionManager && (
                                                                <span style={{ fontSize: '10px', padding: '1px 6px', background: '#DBEAFE', color: '#1E40AF', borderRadius: '4px', fontWeight: '800' }}>
                                                                    इलेक्शन मैनेजर
                                                                </span>
                                                            )}
                                                            {isSocialMedia && (
                                                                <span style={{ fontSize: '10px', padding: '1px 6px', background: '#F3E8FF', color: '#7E22CE', borderRadius: '4px', fontWeight: '800' }}>
                                                                    सोशल मीडिया
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                                                            📞 {u.mobile}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '14px' }}>
                                                <select
                                                    value={getWorkerSelectValue(u)}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val === 'ELECTION_MANAGER') {
                                                            onUpdateRole(u.id, 'ELECTION_MANAGER');
                                                        } else if (val === 'WORKER_SOCIAL_MEDIA_INCHARGE') {
                                                            if (u.role !== 'WORKER') onUpdateRole(u.id, 'WORKER');
                                                            if (onUpdateWorkerType) onUpdateWorkerType(u.id, 'SOCIAL_MEDIA_INCHARGE');
                                                        } else if (val === 'WORKER_BOOTH_MANAGER') {
                                                            if (u.role !== 'WORKER') onUpdateRole(u.id, 'WORKER');
                                                            if (onUpdateWorkerType) onUpdateWorkerType(u.id, 'BOOTH_MANAGER');
                                                        } else if (val === 'WORKER_PANNA_PRAMUKH') {
                                                            if (u.role !== 'WORKER') onUpdateRole(u.id, 'WORKER');
                                                            if (onUpdateWorkerType) onUpdateWorkerType(u.id, 'PANNA_PRAMUKH');
                                                        } else if (val === 'WORKER_FIELD') {
                                                            if (u.role !== 'WORKER') onUpdateRole(u.id, 'WORKER');
                                                            if (onUpdateWorkerType) onUpdateWorkerType(u.id, 'FIELD');
                                                        }
                                                    }}
                                                    style={{
                                                        padding: '8px 12px',
                                                        borderRadius: '10px',
                                                        border: '1px solid #E2E8F0',
                                                        fontSize: '13px',
                                                        fontWeight: '700',
                                                        color: '#334155',
                                                        cursor: 'pointer',
                                                        background: isElectionManager ? '#EFF6FF' : isSocialMedia ? '#FAF5FF' : 'white'
                                                    }}
                                                >
                                                    <option value="ELECTION_MANAGER">🗄️ इलेक्शन मैनेजर (Election Manager)</option>
                                                    <option value="WORKER_SOCIAL_MEDIA_INCHARGE">📱 सोशल मीडिया इंचार्ज (Social Media Incharge)</option>
                                                    <optgroup label="वालंटियर श्रेणी (Volunteer Roles)">
                                                        <option value="WORKER_BOOTH_MANAGER">🏢 बूथ मैनेजर (Booth Manager)</option>
                                                        <option value="WORKER_PANNA_PRAMUKH">📄 पन्ना प्रमुख (Panna Pramukh)</option>
                                                        <option value="WORKER_FIELD">🚶‍♂️ ग्राउंड वालंटियर (Ground Volunteer)</option>
                                                    </optgroup>
                                                </select>
                                            </td>
                                            <td style={{ padding: '14px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '100px', background: u.status === 'Active' ? '#DCFCE7' : u.status === 'Pending' ? '#FEF3C7' : '#FEE2E2', color: u.status === 'Active' ? '#15803D' : u.status === 'Pending' ? '#92400E' : '#991B1B', fontSize: '12px', fontWeight: '800' }}>
                                                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }}></div>
                                                    {u.status === 'Active' ? 'सक्रिय' : u.status === 'Pending' ? 'पेंडिंग' : 'ब्लॉक'}
                                                </div>
                                            </td>
                                            <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                                    {u.status === 'Pending' && (
                                                        <button onClick={() => onUpdateStatus(u.id, 'Active')} style={{ padding: '6px 14px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '800', cursor: 'pointer' }}>अप्रूव करें</button>
                                                    )}
                                                    {onEditName && <button onClick={() => onEditName(u)} style={{ width: '32px', height: '32px', border: '1px solid #E2E8F0', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer' }} title="नाम सुधारें"><Edit size={14} /></button>}
                                                    {onChangePassword && <button onClick={() => onChangePassword(u)} style={{ width: '32px', height: '32px', border: '1px solid #E2E8F0', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB', cursor: 'pointer' }} title="पासवर्ड बदलें"><Key size={14} /></button>}
                                                    <button onClick={() => onUpdateStatus(u.id, u.status === 'Active' ? 'Blocked' : 'Active')} style={{ width: '32px', height: '32px', border: '1px solid #E2E8F0', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: u.status === 'Active' ? '#DC2626' : '#16A34A', cursor: 'pointer' }} title={u.status === 'Active' ? 'ब्लॉक करें' : 'अनब्लॉक करें'}>{u.status === 'Active' ? <Ban size={14} /> : <CheckCircle size={14} />}</button>
                                                    {onDelete && <button onClick={() => onDelete(u)} style={{ width: '32px', height: '32px', border: '1px solid #FECACA', background: '#FEF2F2', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626', cursor: 'pointer' }} title="हटाएं"><Trash2 size={14} /></button>}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {(!workers || workers.length === 0) && (
                                    <tr>
                                        <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontWeight: '600' }}>इस टीम में अभी कोई वालंटियर नहीं है</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

/**
 * 🛡️ Generic / Admin User Group Section
 */
function UserGroupSection({ title, icon, users, id, expanded, onToggle, onUpdateStatus, onUpdateRole, onAssignAssembly, onEditName, onDelete, onChangePassword, isAdminSection }: any) {
    if (users.length === 0) return null;
    return (
        <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
            <button
                onClick={() => onToggle(id)}
                style={{ width: '100%', padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: expanded ? 'rgba(248, 250, 252, 0.5)' : 'transparent', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '40px', height: '40px', background: 'white', border: '1px solid #E2E8F0', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
                    <div style={{ textAlign: 'left' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#1E293B' }}>{title}</h3>
                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: '600' }}>{users.length} सदस्य</p>
                    </div>
                </div>
                {expanded ? <ChevronDown size={20} color="#94A3B8" /> : <ChevronRight size={20} color="#94A3B8" />}
            </button>

            {expanded && (
                <div className="responsive-table-wrapper" style={{ borderTop: '1px solid #F1F5F9', overflowX: 'auto' }}>
                    <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                                <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>यूजर / मोबाइल</th>
                                <th style={{ padding: '16px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>रोल (Role)</th>
                                <th style={{ padding: '16px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>स्टेटस</th>
                                <th style={{ padding: '16px 24px', fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', textAlign: 'right' }}>एक्शन</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u: any) => {
                                const isArvind = u.mobile === '9723338321' || u.role === 'SUPERADMIN';
                                return (
                                    <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = '#FCFDFF'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '16px 24px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <div style={{ width: '36px', height: '36px', background: isArvind ? '#EEF2FF' : '#F1F5F9', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isArvind ? '#4F46E5' : '#64748B' }}>
                                                    {isArvind ? <Shield size={20} /> : <User size={18} />}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: '800', color: '#1E293B', fontSize: '14px' }}>{u.name}</div>
                                                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                                                        <span>📞 {u.mobile}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: '16px' }}>
                                            {isArvind ? (
                                                <span style={{ padding: '6px 12px', background: '#EEF2FF', color: '#4338CA', border: '1px solid #C7D2FE', borderRadius: '8px', fontSize: '13px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    👑 सुपर एडमिन (Super Admin)
                                                </span>
                                            ) : isAdminSection ? (
                                                <span style={{ padding: '6px 12px', background: '#F0FDF4', color: '#15803D', border: '1px solid #BBF7D0', borderRadius: '8px', fontSize: '13px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    🛡️ सिस्टम एडमिन (Admin)
                                                </span>
                                            ) : (
                                                <span style={{ padding: '6px 12px', background: '#F1F5F9', color: '#475569', borderRadius: '8px', fontSize: '13px', fontWeight: '700' }}>
                                                    {u.role}
                                                </span>
                                            )}
                                        </td>
                                        <td style={{ padding: '16px' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '100px', background: u.status === 'Active' ? '#DCFCE7' : u.status === 'Pending' ? '#FEF3C7' : '#FEE2E2', color: u.status === 'Active' ? '#15803D' : u.status === 'Pending' ? '#92400E' : '#991B1B', fontSize: '12px', fontWeight: '800' }}>
                                                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }}></div>
                                                {u.status === 'Active' ? 'सक्रिय' : u.status === 'Pending' ? 'पेंडिंग' : 'ब्लॉक'}
                                            </div>
                                        </td>
                                        <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                                {u.status === 'Pending' && (
                                                    <button onClick={() => onUpdateStatus(u.id, 'Active')} style={{ padding: '8px 16px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer' }}>अप्रूव करें</button>
                                                )}
                                                {!isArvind && (
                                                    <>
                                                        {onEditName && <button onClick={() => onEditName(u)} style={{ width: '32px', height: '32px', border: '1px solid #E2E8F0', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', cursor: 'pointer' }} title="नाम सुधारें"><Edit size={14} /></button>}
                                                        {onChangePassword && <button onClick={() => onChangePassword(u)} style={{ width: '32px', height: '32px', border: '1px solid #E2E8F0', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB', cursor: 'pointer' }} title="पासवर्ड बदलें"><Key size={14} /></button>}
                                                        <button onClick={() => onUpdateStatus(u.id, u.status === 'Active' ? 'Blocked' : 'Active')} style={{ width: '32px', height: '32px', border: '1px solid #E2E8F0', background: 'white', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: u.status === 'Active' ? '#DC2626' : '#16A34A', cursor: 'pointer' }} title={u.status === 'Active' ? 'ब्लॉक करें' : 'अनब्लॉक करें'}>{u.status === 'Active' ? <Ban size={14} /> : <CheckCircle size={14} />}</button>
                                                        {onDelete && <button onClick={() => onDelete(u)} style={{ width: '32px', height: '32px', border: '1px solid #FECACA', background: '#FEF2F2', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626', cursor: 'pointer' }} title="हटाएं"><Trash2 size={14} /></button>}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {users.length === 0 && (
                                <tr>
                                    <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: '#94A3B8', fontWeight: '600' }}>कोई सदस्य नहीं मिला</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

/**
 * ➕ Create User Modal (Supports Admin, Candidate, Election Manager, and Workers)
 */
function CreateUserModal({ onClose, onSave, assemblies, campaigns, parties, users }: any) {
    const [formData, setFormData] = useState({
        name: '',
        mobile: '',
        password: '',
        role: 'CANDIDATE',
        assemblyId: '',
        campaignId: '',
        candidateId: '',
        party: ''
    });
    const [directAssemblyMode, setDirectAssemblyMode] = useState(false);

    // Build unique candidates list from users and assemblies
    const candidateOptions = React.useMemo(() => {
        const list: any[] = [];
        const seenAsmIds = new Set<number>();

        (users || []).filter((u: any) => u.role === 'CANDIDATE').forEach((cand: any) => {
            const asm = (assemblies || []).find((a: any) => a.id === cand.assemblyId) || cand.assembly;
            const asmTitle = asm ? `${asm.nameHindi || asm.name} (${asm.number})` : (cand.assemblyId ? `विधानसभा #${cand.assemblyId}` : 'बिना विधानसभा');
            list.push({
                id: cand.id.toString(),
                name: cand.name,
                mobile: cand.mobile,
                assemblyId: cand.assemblyId,
                campaignId: cand.campaignId,
                assemblyName: asmTitle,
                party: asm?.party || ''
            });
            if (cand.assemblyId) seenAsmIds.add(cand.assemblyId);
        });

        // Also include assemblies with candidateName configured where user account is not yet created
        (assemblies || []).forEach((a: any) => {
            if (a.candidateName && !seenAsmIds.has(a.id)) {
                list.push({
                    id: `asm-${a.id}`,
                    name: a.candidateName,
                    mobile: '',
                    assemblyId: a.id,
                    campaignId: null,
                    assemblyName: `${a.nameHindi || a.name} (${a.number})`,
                    party: a.party || ''
                });
                seenAsmIds.add(a.id);
            }
        });

        return list;
    }, [users, assemblies]);

    const selectedCandidate = React.useMemo(() => {
        if (!formData.candidateId) return null;
        return candidateOptions.find(c => c.id === formData.candidateId) || null;
    }, [formData.candidateId, candidateOptions]);

    const isVolunteerRole = formData.role !== 'ADMIN' && formData.role !== 'CANDIDATE';

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '12px', backdropFilter: 'blur(6px)' }}>
            <div onClick={onClose} style={{ position: 'absolute', inset: 0 }}></div>
            <div style={{ background: 'white', borderRadius: '24px', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', zIndex: 1, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)' }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>नया यूजर जोड़ें</h3>
                    <button onClick={onClose} style={{ background: '#F8FAFC', border: 'none', width: '36px', height: '36px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={18} /></button>
                </div>
                <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>पूरा नाम</label>
                        <input type="text" placeholder="नाम लिखें" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px' }} />
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>मोबाइल नंबर (लॉगिन आईडी)</label>
                        <input type="text" placeholder="10 अंकों का मोबाइल नंबर" value={formData.mobile} onChange={e => setFormData({ ...formData, mobile: e.target.value })} style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px' }} />
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>रोल (Role)</label>
                        <select value={formData.role} onChange={e => {
                            const newRole = e.target.value;
                            setFormData({
                                ...formData,
                                role: newRole,
                                candidateId: '',
                                assemblyId: '',
                                campaignId: '',
                                party: ''
                            });
                            setDirectAssemblyMode(false);
                        }} style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px', background: 'white' }}>
                            <option value="ADMIN">🛡️ सिस्टम एडमिन (Admin)</option>
                            <option value="CANDIDATE">🏆 विधानसभा प्रत्याशी (Candidate)</option>
                            <optgroup label="प्रत्याशी के वालंटियर्स (Volunteer Roles)">
                                <option value="ELECTION_MANAGER">🗄️ इलेक्शन मैनेजर (Election Manager)</option>
                                <option value="WORKER_BOOTH_MANAGER">🏢 बूथ मैनेजर (Booth Manager)</option>
                                <option value="WORKER_PANNA_PRAMUKH">📄 पन्ना प्रमुख (Panna Pramukh)</option>
                                <option value="WORKER_FIELD">🚶‍♂️ ग्राउंड वालंटियर (Ground Volunteer)</option>
                            </optgroup>
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>पासवर्ड</label>
                        <input type="password" placeholder="पासवर्ड बनाएं" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px' }} />
                        <div style={{ marginTop: '4px', fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                            जरूरी: 1 बड़ा अक्षर (Caps), 1 स्पेशल चिन्ह (@, #, $), 1 अंक
                        </div>
                    </div>

                    {/* 1. CANDIDATE: Select Assembly & Party */}
                    {formData.role === 'CANDIDATE' && (
                        <>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>विधानसभा चुनें</label>
                                <select value={formData.assemblyId} onChange={e => setFormData({ ...formData, assemblyId: e.target.value })} style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px', background: 'white' }}>
                                    <option value="">विधानसभा चुनें</option>
                                    {assemblies.map((a: any) => <option key={a.id} value={a.id}>{a.nameHindi || a.name} ({a.number})</option>)}
                                </select>
                            </div>
                            {(() => {
                                const selectedAssm = assemblies.find((a: any) => a.id === parseInt(formData.assemblyId));
                                const assmState = selectedAssm?.state?.trim();
                                return (
                                    <PartySelector
                                        value={formData.party}
                                        onChange={(val: string) => setFormData({ ...formData, party: val })}
                                        parties={parties}
                                        candidateState={assmState}
                                    />
                                );
                            })()}
                        </>
                    )}

                    {/* 2. VOLUNTEER / WORKER / ELECTION MANAGER: Select Candidate */}
                    {isVolunteerRole && (
                        <div>
                            {!directAssemblyMode ? (
                                <>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>
                                        प्रत्याशी चुनें (Select Candidate)
                                    </label>
                                    <select
                                        value={formData.candidateId}
                                        onChange={e => {
                                            const selectedId = e.target.value;
                                            const cand = candidateOptions.find(c => c.id === selectedId);
                                            setFormData({
                                                ...formData,
                                                candidateId: selectedId,
                                                assemblyId: cand?.assemblyId ? cand.assemblyId.toString() : '',
                                                campaignId: cand?.campaignId ? cand.campaignId.toString() : ''
                                            });
                                        }}
                                        style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px', background: 'white' }}
                                    >
                                        <option value="">-- प्रत्याशी चुनें --</option>
                                        {candidateOptions.map(c => (
                                            <option key={c.id} value={c.id}>
                                                👤 {c.name} - {c.assemblyName} {c.party ? `(${c.party})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    {selectedCandidate && (
                                        <div style={{ marginTop: '8px', padding: '10px 14px', background: '#EFF6FF', borderRadius: '12px', border: '1px solid #BFDBFE', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12.5px' }}>
                                            <div>
                                                <span style={{ fontWeight: '800', color: '#1E40AF' }}>📍 संबद्ध विधानसभा: </span>
                                                <span style={{ fontWeight: '700', color: '#1E293B' }}>{selectedCandidate.assemblyName}</span>
                                                {selectedCandidate.party && <span style={{ marginLeft: '6px', color: '#64748B', fontWeight: '600' }}>({selectedCandidate.party})</span>}
                                            </div>
                                            <span style={{ fontSize: '11px', background: '#DBEAFE', color: '#1E40AF', padding: '2px 8px', borderRadius: '6px', fontWeight: '800' }}>ऑटो-लिंक्ड</span>
                                        </div>
                                    )}
                                    <div style={{ marginTop: '8px' }}>
                                        <button
                                            type="button"
                                            onClick={() => setDirectAssemblyMode(true)}
                                            style={{ fontSize: '12px', color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: '700' }}
                                        >
                                            🔗 प्रत्याशी सूची में नहीं है? सीधे विधानसभा चुनें
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '6px' }}>
                                        विधानसभा चुनें (सीधे आवंटन)
                                    </label>
                                    <select
                                        value={formData.assemblyId}
                                        onChange={e => setFormData({ ...formData, assemblyId: e.target.value, candidateId: '', campaignId: '' })}
                                        style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontSize: '14px', background: 'white' }}
                                    >
                                        <option value="">विधानसभा चुनें</option>
                                        {assemblies.map((a: any) => <option key={a.id} value={a.id}>{a.nameHindi || a.name} ({a.number})</option>)}
                                    </select>
                                    <div style={{ marginTop: '8px' }}>
                                        <button
                                            type="button"
                                            onClick={() => setDirectAssemblyMode(false)}
                                            style={{ fontSize: '12px', color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: '700' }}
                                        >
                                            ↩️ वापस प्रत्याशी सूची से चुनें
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
                <div style={{ padding: '18px 24px', background: '#F8FAFC', display: 'flex', gap: '12px' }}>
                    <button onClick={onClose} style={{ flex: 1, padding: '12px', borderRadius: '14px', border: '1px solid #E2E8F0', background: 'white', color: '#64748B', fontWeight: '800', fontSize: '14px', cursor: 'pointer' }}>रद्द करें</button>
                    <button onClick={() => onSave({
                        ...formData,
                        assemblyId: formData.assemblyId ? parseInt(formData.assemblyId) : null,
                        campaignId: formData.campaignId ? parseInt(formData.campaignId) : null
                    })} style={{ flex: 1, padding: '12px', borderRadius: '14px', background: '#2563EB', color: 'white', border: 'none', fontWeight: '800', fontSize: '14px', cursor: 'pointer' }}>यूजर बनाएं</button>
                </div>
            </div>
        </div>
    );
}

/**
 * 🚩 Rich Party Selector Component showing Logo & Name
 */
function PartySelector({ value, onChange, parties, candidateState, label = "राजनैतिक दल / पार्टी (पार्टी प्रबंधन)" }: any) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = React.useRef<HTMLDivElement>(null);

    const candidateParties = React.useMemo(() => {
        return (parties || []).filter((p: any) => {
            const pState = (p.state || '').trim();
            if (!candidateState) return true;
            return !pState || pState === 'National' || pState === 'All' || pState.toLowerCase() === candidateState.toLowerCase();
        });
    }, [parties, candidateState]);

    const selectedPartyObj = candidateParties.find((p: any) => p.name === value) || (parties || []).find((p: any) => p.name === value);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '8px' }}>
                {label} {candidateState ? `[${candidateState} + नेशनल]` : ''}
            </label>

            {/* Selector Trigger */}
            <div
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '14px',
                    border: '2px solid #E2E8F0',
                    background: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    minHeight: '52px',
                    boxShadow: isOpen ? '0 0 0 3px rgba(37, 99, 235, 0.15)' : 'none',
                    borderColor: isOpen ? '#2563EB' : '#E2E8F0',
                    transition: 'all 0.2s'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    {selectedPartyObj?.logo ? (
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', overflow: 'hidden', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <img src={selectedPartyObj.logo} alt={selectedPartyObj.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                    ) : (
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexShrink: 0 }}>
                            <Flag size={18} />
                        </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: selectedPartyObj ? '#1E293B' : '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {selectedPartyObj ? selectedPartyObj.name : '-- पार्टी चुनें --'}
                        </div>
                        {selectedPartyObj?.state && (
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                                {selectedPartyObj.state === 'National' ? '🌐 राष्ट्रीय दल (National)' : `📍 ${selectedPartyObj.state}`}
                            </div>
                        )}
                    </div>
                </div>
                <ChevronDown size={18} color="#64748B" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
            </div>

            {/* Dropdown Options */}
            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    maxHeight: '260px',
                    overflowY: 'auto',
                    background: 'white',
                    borderRadius: '16px',
                    border: '1px solid #CBD5E1',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
                    zIndex: 100001,
                    padding: '6px'
                }}>
                    <div
                        onClick={() => { onChange(''); setIsOpen(false); }}
                        style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            cursor: 'pointer',
                            background: !value ? '#EFF6FF' : 'transparent',
                            color: !value ? '#2563EB' : '#64748B',
                            fontWeight: '700',
                            fontSize: '13px'
                        }}
                    >
                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <X size={14} />
                        </div>
                        <span>कोई पार्टी नहीं (None / Unassigned)</span>
                    </div>

                    {candidateParties.map((p: any) => {
                        const isSelected = p.name === value;
                        return (
                            <div
                                key={p.id}
                                onClick={() => { onChange(p.name); setIsOpen(false); }}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '10px',
                                    cursor: 'pointer',
                                    background: isSelected ? '#EFF6FF' : 'transparent',
                                    transition: 'background 0.15s'
                                }}
                                onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#F8FAFC'; }}
                                onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                    {p.logo ? (
                                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', overflow: 'hidden', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <img src={p.logo} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                        </div>
                                    ) : (
                                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexShrink: 0 }}>
                                            <Flag size={16} />
                                        </div>
                                    )}
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: '13px', fontWeight: '800', color: isSelected ? '#2563EB' : '#1E293B' }}>
                                            {p.name}
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                                            {p.state === 'National' ? '🌐 राष्ट्रीय पार्टी' : `📍 ${p.state || 'प्रदेश स्तर'}`}
                                        </div>
                                    </div>
                                </div>
                                {isSelected && <CheckCircle size={16} color="#2563EB" style={{ flexShrink: 0 }} />}
                            </div>
                        );
                    })}

                    {candidateParties.length === 0 && (
                        <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '12px', fontWeight: '700' }}>
                            पार्टी प्रबंधन में कोई पार्टी नहीं मिली
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function PremiumModal({ title, children, onClose, actions }: any) {
    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '12px', backdropFilter: 'blur(6px)' }}>
            <div onClick={onClose} style={{ position: 'absolute', inset: 0 }}></div>
            <div style={{ background: 'white', borderRadius: '24px', maxWidth: '450px', width: '100%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', zIndex: 1, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', animation: 'modalEntry 0.3s ease-out' }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '17px', fontWeight: '900', color: '#0F172A', margin: 0 }}>{title}</h3>
                    <button onClick={onClose} style={{ background: '#F8FAFC', border: 'none', width: '34px', height: '34px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748B' }}><X size={18} /></button>
                </div>
                {children}
                <div style={{ padding: '18px 24px', background: '#F8FAFC', display: 'flex', gap: '10px' }}>
                    {actions.map((btn: any, idx: number) => (
                        <button
                            key={idx}
                            onClick={btn.onClick}
                            style={{
                                flex: 1,
                                padding: '12px',
                                borderRadius: '14px',
                                border: btn.type === 'secondary' ? '1px solid #E2E8F0' : 'none',
                                background: btn.type === 'primary' ? '#2563EB' : btn.type === 'danger' ? '#DC2626' : 'white',
                                color: btn.type === 'secondary' ? '#64748B' : 'white',
                                fontWeight: '800',
                                fontSize: '13px',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            {btn.label}
                        </button>
                    ))}
                </div>
            </div>
            <style>{`
                @keyframes modalEntry {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
            `}</style>
        </div>
    );
}
