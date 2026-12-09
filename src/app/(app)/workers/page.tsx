'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    getWorkersInAssembly,
    createWorker,
    assignVotersToWorker,
    getWorkerAssignedVoters,
    updateWorker,
    updateWorkerPassword,
    autoAssignVotersByCount,
    checkCreativeTeamStatus,
    getAssemblyVillages,
    bulkTransferVoters,
    unassignVotersFromWorker,
    findVoterByEpic
} from '@/app/actions/worker';
import { getBoothsWithAssignment, getBoothCoverageStats } from '@/app/actions/booth';
import { getUnassignedVoters, updateVoterFeedback } from '@/app/actions/voters';
import { getAssemblyInfo, updateElectionDate } from '@/app/actions/admin';
import { isFeatureEnabled, WORKER_ROLE_OPTIONS } from '@/lib/features';
import {
    UserPlus, Plus, Phone, Users, Share2, X, ShieldCheck,
    LayoutList, Filter, Search, CheckCircle, ChevronRight,
    Home, UserCheck, AlertCircle, Calendar, RefreshCcw,
    TrendingUp, Zap, Map as MapIcon, Edit, Edit2, Lock, Key, ChevronDown, User, Network, MapPin, Trash2, UserMinus, Loader2
} from 'lucide-react';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import ClayFilterCard from '@/components/common/ClayFilterCard';

const tactileInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '14px',
    border: '1.5px solid rgba(207, 214, 196, 0.7)',
    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
    boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
    fontWeight: '700',
    fontSize: '13.5px',
    color: '#1E293B',
    outline: 'none',
};

const tactileLabelStyle: React.CSSProperties = {
    fontSize: '12.5px',
    fontWeight: '900',
    color: '#334155',
    display: 'block',
    marginBottom: '6px',
};

export default function WorkersPage() {
    const [workers, setWorkers] = useState<any[]>([]);
    const [booths, setBooths] = useState<any[]>([]);
    const [villages, setVillages] = useState<any[]>([]);
    const [coverage, setCoverage] = useState<any>(null);
    const [assembly, setAssembly] = useState<any>(null);
    const [hasCreativeTeam, setHasCreativeTeam] = useState(false);
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

    const [viewMode, setViewMode] = useState<'grid' | 'hierarchy'>('grid');
    const [showAdd, setShowAdd] = useState(false);
    const [showAssignVoters, setShowAssignVoters] = useState<any>(null);
    const [showVoterList, setShowVoterList] = useState<any>(null);
    const [showTransfer, setShowTransfer] = useState<any>(null);
    const [showDatePanel, setShowDatePanel] = useState(false);
    const [showEdit, setShowEdit] = useState<any>(null);
    const [showPasswordReset, setShowPasswordReset] = useState<any>(null);

    const [boothSearch, setBoothSearch] = useState('');
    const [villageSearch, setVillageSearch] = useState('');
    const [voterSearch, setVoterSearch] = useState('');
    const [availableVoters, setAvailableVoters] = useState<any[]>([]);
    const [viewingVoters, setViewingVoters] = useState<any[]>([]);
    const [selectedVoterIds, setSelectedVoterIds] = useState<number[]>([]);
    const [transferTargetId, setTransferTargetId] = useState('');
    const [newElectionDate, setNewElectionDate] = useState('');

    const [verifyingEpic, setVerifyingEpic] = useState(false);
    const [verifiedVoter, setVerifiedVoter] = useState<any | null>(null);

    const [formData, setFormData] = useState({
        name: '',
        mobile: '',
        type: 'FIELD',
        boothId: '',
        boothIds: [] as string[],
        assignedVillages: [] as string[],
        pollingStationName: '',
        password: '',
        epic: '',
        voterId: null as number | null,
        autoAssignProximity: false,
        autoAssignCount: 50
    });

    const [editData, setEditData] = useState({
        name: '',
        mobile: '',
        type: '',
        boothId: '',
        boothIds: [] as string[],
        assignedVillages: [] as string[],
        pollingStationName: ''
    });

    const [newPassword, setNewPassword] = useState('');
    const [filterType, setFilterType] = useState('ALL');
    const [sortBy, setSortBy] = useState('NAME');
    const [loading, setLoading] = useState(true);
    const { data: session, status: sessionStatus }: any = useSession();
    const { effectiveRole, effectiveWorkerType } = useView();
    const isSuperAdmin = (session?.user as any)?.role === 'SUPERADMIN';
    const role = (isSuperAdmin ? effectiveRole : null) || (session?.user as any)?.role;
    const currentWorkerType = isSuperAdmin ? effectiveWorkerType : (session?.user as any)?.workerType;
    const isAdmin = ['ADMIN', 'SUPERADMIN'].includes(role);
    const isCandidate = role === 'CANDIDATE' || role === 'ELECTION_MANAGER';
    const isBoothManager = role === 'WORKER' && currentWorkerType === 'BOOTH_MANAGER';
    const isPannaPramukh = role === 'WORKER' && currentWorkerType === 'PANNA_PRAMUKH';
    const canEditWorkers = isAdmin || isCandidate;

    const userAsmId = (session?.user as any)?.assemblyId;
    const assemblyId = userAsmId ? parseInt(userAsmId.toString(), 10) : 1;

    // 🛡️ User Role Creation Permissions (Filtered by plan or Super Admin)
    const rawFeatures = (session?.user as any)?.enabledFeatures;
    const allowedRoleOptions = useMemo(() => {
        if (isAdmin) return WORKER_ROLE_OPTIONS;
        if (!rawFeatures) return WORKER_ROLE_OPTIONS;
        try {
            const parsed = typeof rawFeatures === 'string' ? JSON.parse(rawFeatures) : rawFeatures;
            if (Array.isArray(parsed) && parsed.some((k: string) => k.startsWith('role_'))) {
                const filtered = WORKER_ROLE_OPTIONS.filter(opt => parsed.includes(opt.featureKey));
                return filtered.length > 0 ? filtered : [WORKER_ROLE_OPTIONS[0]];
            }
            return WORKER_ROLE_OPTIONS;
        } catch {
            return WORKER_ROLE_OPTIONS;
        }
    }, [isAdmin, rawFeatures]);

    useEffect(() => {
        if (allowedRoleOptions.length > 0 && !allowedRoleOptions.some(opt => opt.value === formData.type)) {
            setFormData(prev => ({ ...prev, type: allowedRoleOptions[0].value }));
        }
    }, [allowedRoleOptions, formData.type]);

    // 🚀 Instant SWR Hydration: Render cached workers & booths in 0ms!
    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                const cachedW = localStorage.getItem('va_workers_cache');
                if (cachedW) {
                    const parsedW = JSON.parse(cachedW);
                    if (Array.isArray(parsedW) && parsedW.length > 0) {
                        setWorkers(parsedW);
                        setLoading(false);
                    }
                }
                const cachedB = localStorage.getItem('va_booths_cache');
                if (cachedB) {
                    const parsedB = JSON.parse(cachedB);
                    if (Array.isArray(parsedB) && parsedB.length > 0) {
                        setBooths(parsedB);
                    }
                }
                const cachedV = localStorage.getItem('va_villages_cache');
                if (cachedV) {
                    const parsedV = JSON.parse(cachedV);
                    if (Array.isArray(parsedV) && parsedV.length > 0) {
                        setVillages(parsedV.map((name: string) => ({ name, voterCount: 0 })));
                    }
                }
            } catch {}
        }
    }, []);

    useEffect(() => {
        // Wait for session to load before fetching — prevents empty assemblyId race condition
        if (sessionStatus === 'loading') return;
        fetchData();
    }, [sessionStatus, userAsmId]);

    async function fetchData() {
        if (workers.length === 0) {
            setLoading(true);
        }
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

            if (isOffline) {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                const wTx = db.transaction('workers', 'readonly');
                const wReq = wTx.objectStore('workers').getAll();
                const bTx = db.transaction('booths', 'readonly');
                const bReq = bTx.objectStore('booths').getAll();

                await new Promise<void>((resolve) => {
                    let doneCount = 0;
                    const check = () => {
                        doneCount++;
                        if (doneCount >= 2) resolve();
                    };
                    wReq.onsuccess = () => {
                        let rawWorkers = wReq.result || [];
                        if (rawWorkers.length === 0) {
                            try {
                                const cached = localStorage.getItem('va_workers_cache');
                                if (cached) rawWorkers = JSON.parse(cached);
                            } catch {}
                        }
                        setWorkers(rawWorkers);
                        check();
                    };
                    wReq.onerror = () => check();
                    bReq.onsuccess = () => {
                        let localBooths = bReq.result || [];
                        if (localBooths.length === 0) {
                            try {
                                const cached = localStorage.getItem('va_booths_cache');
                                if (cached) localBooths = JSON.parse(cached);
                            } catch {}
                        }
                        setBooths(localBooths.map((b: any) => ({
                            ...b,
                            workers: []
                        })));
                        check();
                    };
                    bReq.onerror = () => check();
                });

                setLoading(false);
                return;
            }

            const currentAsmId = (session?.user as any)?.assemblyId ? parseInt((session?.user as any).assemblyId.toString(), 10) : assemblyId;
            if (isBoothManager) {
                const [wData, bData, aData, vilData] = await Promise.all([
                    getWorkersInAssembly(currentAsmId).catch(async () => {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const tx = db.transaction('workers', 'readonly');
                        const req = tx.objectStore('workers').getAll();
                        return new Promise((r) => { req.onsuccess = () => r(req.result || []); req.onerror = () => r([]); });
                    }),
                    getBoothsWithAssignment(currentAsmId).catch(async () => {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const tx = db.transaction('booths', 'readonly');
                        const req = tx.objectStore('booths').getAll();
                        return new Promise((r) => { req.onsuccess = () => r(req.result || []); req.onerror = () => r([]); });
                    }),
                    getAssemblyInfo(currentAsmId).catch(() => null),
                    getAssemblyVillages(currentAsmId).catch(() => [])
                ]);
                setWorkers(wData || []);
                setBooths(bData || []);
                setAssembly(aData || null);
                setVillages(vilData || []);
                try {
                    if (wData && wData.length > 0) localStorage.setItem('va_workers_cache', JSON.stringify(wData));
                    if (bData && bData.length > 0) localStorage.setItem('va_booths_cache', JSON.stringify(bData));
                } catch {}
                if (aData?.electionDate) {
                    setNewElectionDate(new Date(aData.electionDate).toISOString().split('T')[0]);
                }
            } else {
                const [wData, bData, cData, aData, teamStatus, vilData] = await Promise.all([
                    getWorkersInAssembly(currentAsmId).catch(async () => {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const tx = db.transaction('workers', 'readonly');
                        const req = tx.objectStore('workers').getAll();
                        return new Promise((r) => { req.onsuccess = () => r(req.result || []); req.onerror = () => r([]); });
                    }),
                    getBoothsWithAssignment(currentAsmId).catch(async () => {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const tx = db.transaction('booths', 'readonly');
                        const req = tx.objectStore('booths').getAll();
                        return new Promise((r) => { req.onsuccess = () => r(req.result || []); req.onerror = () => r([]); });
                    }),
                    getBoothCoverageStats(currentAsmId).catch(() => null),
                    getAssemblyInfo(currentAsmId).catch(() => null),
                    checkCreativeTeamStatus(currentAsmId).catch(() => false),
                    getAssemblyVillages(currentAsmId).catch(() => [])
                ]);
                setWorkers(wData || []);
                setBooths(bData || []);
                setCoverage(cData || null);
                setAssembly(aData || null);
                setHasCreativeTeam(teamStatus || false);
                setVillages(vilData || []);
                try {
                    if (wData && wData.length > 0) localStorage.setItem('va_workers_cache', JSON.stringify(wData));
                    if (bData && bData.length > 0) localStorage.setItem('va_booths_cache', JSON.stringify(bData));
                } catch {}
                if (aData?.electionDate) {
                    setNewElectionDate(new Date(aData.electionDate).toISOString().split('T')[0]);
                }
            }
        } catch (e) {
            console.error("Error fetching workers data:", e);
        } finally {
            setLoading(false);
        }
    }

    const validatePassword = (pwd: string) => {
        if (pwd.length < 6) return false;
        const hasUpperCase = /[A-Z]/.test(pwd);
        const hasNumber = /\d/.test(pwd);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
        return hasUpperCase && hasNumber && hasSpecialChar;
    };

    const isEpicAssignEnabled = isFeatureEnabled(session?.user, 'panna_pramukh_epic_assign');

    const handleVerifyEpic = async () => {
        if (!formData.epic.trim()) {
            alert('कृपया वोटर आईडी (EPIC) नंबर दर्ज करें।');
            return;
        }
        setVerifyingEpic(true);
        try {
            const res = await findVoterByEpic(assemblyId, formData.epic.trim());
            if (res.success && res.voter) {
                setVerifiedVoter(res.voter);
                setFormData(prev => ({
                    ...prev,
                    name: prev.name || res.voter.name,
                    voterId: res.voter.id,
                    boothId: res.voter.boothId ? res.voter.boothId.toString() : prev.boothId
                }));
            } else {
                alert(res.error || 'मतदाता नहीं मिला। कृपया सही EPIC नंबर जांचें।');
                setVerifiedVoter(null);
            }
        } catch (err: any) {
            alert(err?.message || 'सत्यापन में त्रुटि हुई।');
            setVerifiedVoter(null);
        } finally {
            setVerifyingEpic(false);
        }
    };

    const handleCreateWorker = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validatePassword(formData.password)) {
            alert('Password must contain at least 1 Uppercase, 1 Number, and 1 Special Character.');
            return;
        }

        if (formData.type === 'PANNA_PRAMUKH' && isEpicAssignEnabled) {
            if (!formData.epic.trim()) {
                alert('पन्ना प्रमुख के लिए वोटर आईडी (EPIC) अनिवार्य है। कृपया EPIC नंबर दर्ज करें।');
                return;
            }
            if (!formData.voterId) {
                alert('कृपया पहले EPIC नंबर को "सत्यापित करें" बटन दबाकर सत्यापित करें।');
                return;
            }
        }

        const newWorker = await createWorker({
            ...formData,
            boothId: formData.boothId ? parseInt(formData.boothId) : undefined,
            boothIds: formData.type === 'BOOTH_MANAGER' && formData.boothIds.length > 0 ? formData.boothIds.map(id => parseInt(id)) : undefined,
            assignedVillages: formData.type === 'FIELD' && formData.assignedVillages.length > 0 ? formData.assignedVillages : undefined,
            pollingStationName: formData.type === 'POLLING_STATION_INCHARGE' && formData.pollingStationName ? formData.pollingStationName.trim() : undefined,
            epic: formData.type === 'PANNA_PRAMUKH' && formData.epic ? formData.epic.trim().toUpperCase() : undefined,
            voterId: formData.type === 'PANNA_PRAMUKH' && formData.voterId ? formData.voterId : undefined,
            assemblyId
        });

        // If Panna Pramukh and proximity auto-assign is checked
        if (formData.type === 'PANNA_PRAMUKH' && formData.autoAssignProximity && newWorker?.id) {
            const targetBooth = booths.find(b => b.id.toString() === formData.boothId);
            const boothNum = targetBooth?.number || verifiedVoter?.boothNumber;
            if (boothNum) {
                try {
                    const autoRes = await autoAssignVotersByCount(newWorker.id, formData.autoAssignCount, assemblyId, boothNum);
                    if (autoRes.success) {
                        alert(`✅ पन्ना प्रमुख सफलतापूर्वक जुड़ गए! और निकटतम ${autoRes.familiesCount} परिवारों के कुल ${autoRes.count} मतदाता स्वतः असाइन हो गए।`);
                    } else {
                        alert(`✅ पन्ना प्रमुख जुड़ गए, परन्तु: ${autoRes.message}`);
                    }
                } catch (assignErr: any) {
                    console.error('Auto assign error:', assignErr);
                }
            }
        }

        setShowAdd(false);
        setFormData({
            name: '',
            mobile: '',
            type: 'FIELD',
            boothId: '',
            boothIds: [],
            assignedVillages: [],
            pollingStationName: '',
            password: '',
            epic: '',
            voterId: null,
            autoAssignProximity: false,
            autoAssignCount: 50
        });
        setVerifiedVoter(null);
        fetchData();
    };

    const handleUpdateWorker = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!showEdit) return;
        await updateWorker(showEdit.id, {
            name: editData.name,
            mobile: editData.mobile,
            type: editData.type,
            boothId: editData.type === 'PANNA_PRAMUKH' || editData.type === 'BOOTH_MANAGER'
                ? (editData.boothIds.length > 0 ? parseInt(editData.boothIds[0]) : (editData.boothId ? parseInt(editData.boothId) : null))
                : null,
            boothIds: editData.type === 'BOOTH_MANAGER' ? editData.boothIds.map(id => parseInt(id)) : [],
            assignedVillages: editData.type === 'FIELD' ? editData.assignedVillages : [],
            pollingStationName: editData.type === 'POLLING_STATION_INCHARGE' ? (editData.pollingStationName?.trim() || null) : null
        });
        setShowEdit(null);
        fetchData();
    };

    const handlePasswordUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!showPasswordReset) return;
        if (!validatePassword(newPassword)) {
            alert('Password must contain at least 1 Uppercase, 1 Number, and 1 Special Character.');
            return;
        }
        const res = await updateWorkerPassword(showPasswordReset.id, newPassword);
        if (res.success) {
            alert('Password updated successfully');
            setShowPasswordReset(null);
            setNewPassword('');
        } else {
            alert('Failed to update password');
        }
    };

    const openEditModal = (worker: any) => {
        let existingBoothIds: string[] = [];
        if (worker.boothIds) {
            try { existingBoothIds = JSON.parse(worker.boothIds).map(String); } catch { existingBoothIds = []; }
        } else if (worker.boothId) {
            existingBoothIds = [worker.boothId.toString()];
        }

        let existingVillages: string[] = [];
        if (worker.assignedVillages) {
            try { existingVillages = JSON.parse(worker.assignedVillages); } catch { existingVillages = []; }
        }

        setEditData({
            name: worker.name,
            mobile: worker.mobile || worker.user?.mobile || '',
            type: worker.type,
            boothId: worker.boothId?.toString() || '',
            boothIds: existingBoothIds,
            assignedVillages: existingVillages,
            pollingStationName: worker.pollingStationName || ''
        });
        setBoothSearch('');
        setVillageSearch('');
        setShowEdit(worker);
    };

    const handleOpenAssign = async (worker: any) => {
        if (!worker.booth) {
            alert('कृपया पहले इस वालंटियर को एक बूथ असाइन करें!');
            return;
        }
        setShowAssignVoters(worker);
        const voters = await getUnassignedVoters(assemblyId, worker.booth.number);
        setAvailableVoters(voters);
        setSelectedVoterIds([]);
    };

    const handleAssignSubmit = async () => {
        if (selectedVoterIds.length === 0) return;
        setLoading(true);
        await assignVotersToWorker(showAssignVoters.id, selectedVoterIds);
        setLoading(false);
        setShowAssignVoters(null);
        fetchData();
    };

    const handleAutoAssign = async (count: number) => {
        if (!showAssignVoters) return;
        setLoading(true);
        const res = await autoAssignVotersByCount(showAssignVoters.id, count, assemblyId, showAssignVoters.booth.number);
        setLoading(false);
        setShowAssignVoters(null);
        fetchData();
        if (res.success) {
            alert(res.message);
        } else {
            alert(res.message || 'कोई अनअसाइन वोटर नहीं मिला।');
        }
    };

    const [selectedForUnassign, setSelectedForUnassign] = useState<number[]>([]);

    const handleViewVoters = async (worker: any) => {
        setLoading(true);
        const voters = await getWorkerAssignedVoters(worker.id);
        setViewingVoters(voters);
        setSelectedForUnassign([]);
        setShowVoterList(worker);
        setLoading(false);
    };

    const handleUnassignVoters = async (voterIds: number[]) => {
        if (voterIds.length === 0) return;
        if (!confirm(`क्या आप वाकई ${voterIds.length} वोटर को इस पन्ना प्रमुख से हटाना (Unassign) चाहते हैं?`)) return;
        setLoading(true);
        await unassignVotersFromWorker(voterIds);
        setViewingVoters(prev => prev.filter(v => !voterIds.includes(v.id)));
        setSelectedForUnassign(prev => prev.filter(id => !voterIds.includes(id)));
        setLoading(false);
        fetchData();
    };

    const handleToggleVoted = async (voterId: number, current: boolean) => {
        await updateVoterFeedback(voterId, { isVoted: !current } as any);
        const updated = viewingVoters.map(v => v.id === voterId ? { ...v, isVoted: !current } : v);
        setViewingVoters(updated);
    };

    const handleTransfer = async () => {
        if (!transferTargetId) return;
        setLoading(true);
        await bulkTransferVoters(showTransfer.id, parseInt(transferTargetId));
        setShowTransfer(null);
        setTransferTargetId('');
        fetchData();
    };

    const handleDateUpdate = async () => {
        if (!newElectionDate) return;
        setLoading(true);
        await updateElectionDate(assemblyId, new Date(newElectionDate));
        setShowDatePanel(false);
        fetchData();
    };

    const pollingStations = useMemo(() => {
        const set = new Set<string>();
        booths.forEach((b: any) => {
            const name = b.name || b.nameHi || '';
            if (name) {
                const clean = name
                    .replace(/\s*[\(\[\{]\s*(?:कक्ष|कमरा|रूम|भाग|room|chamber|hall)?\s*(?:संख्या|नं\.?|क्र\.?|नंबर|no\.?)?\s*[-–:.]?\s*\d*\s*[\)\]\}]\s*$/gi, '')
                    .replace(/\s*(?:कमरा|कक्ष|रूम|भाग|room|chamber|hall)\s*(?:संख्या|नं\.?|क्र\.?|नंबर|no\.?)?\s*[-–:.]?\s*\d*\s*$/gi, '')
                    .replace(/\s+[-–:.]?\s*(?:नं\.?|no\.?)?\s*\d+\s*$/gi, '')
                    .replace(/[\(\[\{][-–:.,\s]*$/g, '')
                    .replace(/[-–,।\s]+$/, '')
                    .trim();
                if (clean) set.add(clean);
            }
        });
        workers.forEach((w: any) => {
            if (w.pollingStationName && w.pollingStationName.trim()) {
                set.add(w.pollingStationName.trim());
            }
        });
        return Array.from(set).sort();
    }, [booths, workers]);

    const filteredWorkers = workers
        .filter(w => {
            if (filterType === 'ALL') return true;
            if (filterType === 'ELECTION_MANAGER') return w.type === 'ELECTION_MANAGER';
            if (filterType === 'TRANSPORT_INCHARGE' || filterType === 'TRANSPORT') return ['TRANSPORT_INCHARGE', 'TRANSPORT_MANAGER', 'TRANSPORT'].includes(w.type);
            if (filterType === 'FIELD' || filterType === 'GROUND') return ['FIELD', 'GROUND'].includes(w.type);
            if (filterType === 'BOOTH_MANAGER' || filterType === 'BOOTH') return ['BOOTH_MANAGER', 'BOOTH'].includes(w.type);
            if (filterType === 'PANNA_PRAMUKH' || filterType === 'PANNA') return ['PANNA_PRAMUKH', 'PANNA'].includes(w.type);
            return w.type === filterType;
        })
        .sort((a, b) => {
            if (sortBy === 'POINTS_HIGH') return (b.totalPoints || 0) - (a.totalPoints || 0);
            if (sortBy === 'POINTS_LOW') return (a.totalPoints || 0) - (b.totalPoints || 0);
            return 0; // Default order from API
        });
    // For Booth Manager: all booths available (no restriction - one BM can manage multiple booths)
    const availableBoothsForForm = booths;
    const availableBoothsForEdit = booths;

    const hierarchyData = useMemo(() => {
        const isBoothMgr = (w: any) => ['BOOTH_MANAGER', 'BOOTH'].includes(w.type);
        const isPanna = (w: any) => ['PANNA_PRAMUKH', 'PANNA'].includes(w.type);
        const isGround = (w: any) => ['FIELD', 'GROUND'].includes(w.type);

        const generalWorkers = workers.filter(w => isGround(w));
        const boothGroups = booths.map(booth => {
            const manager = workers.find(w => isBoothMgr(w) && w.boothId === booth.id);
            const pannaPramukhs = workers.filter(w => isPanna(w) && w.boothId === booth.id);
            return {
                ...booth,
                manager,
                pannaPramukhs
            };
        }).filter(group => group.manager || group.pannaPramukhs.length > 0);

        return { generalWorkers, boothGroups };
    }, [workers, booths]);

    if (loading && workers.length === 0) {
        return <div style={{ textAlign: 'center', padding: '100px', fontWeight: '700' }}>डेटा लोड हो रहा है...</div>;
    }

    return (
        <div className="overflow-x-hidden" style={{ paddingBottom: '80px' }}>
            {/* Header */}
            <div className="mobile-stack" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: '900', color: '#1E293B' }}>वालंटियर्स एवं टीम मैनेजमेंट</h1>
                    {!isBoothManager && (
                        <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
                            <div style={{ fontSize: '14px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Calendar size={16} /> वोटिंग तिथि:
                                <span
                                    onClick={() => (isAdmin || isCandidate) && setShowDatePanel(true)}
                                    style={{ fontWeight: '800', color: '#2563EB', cursor: (isAdmin || isCandidate) ? 'pointer' : 'default', borderBottom: (isAdmin || isCandidate) ? '1px dashed #2563EB' : 'none' }}
                                >
                                    {assembly?.electionDate ? new Date(assembly.electionDate).toLocaleDateString('hi-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'सेट नहीं है'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
                <div className="mobile-full-width" style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {/* Points Sort Filter */}
                    <div style={{ position: 'relative' }}>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            style={{
                                padding: '10px 12px', paddingRight: '32px',
                                background: sortBy.includes('POINTS') ? '#FFFBEB' : 'white',
                                border: sortBy.includes('POINTS') ? '1px solid #F59E0B' : '1px solid #E2E8F0',
                                borderRadius: '12px', fontWeight: '700', fontSize: '13px',
                                color: sortBy.includes('POINTS') ? '#B45309' : '#64748B',
                                appearance: 'none', cursor: 'pointer'
                            }}
                        >
                            <option value="NAME">Sort: Normal</option>
                            <option value="POINTS_HIGH">Points: High to Low</option>
                            <option value="POINTS_LOW">Points: Low to High</option>
                        </select>
                        <TrendingUp size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: sortBy.includes('POINTS') ? '#B45309' : '#64748B', pointerEvents: 'none' }} />
                    </div>

                    <div className="mobile-full-width" style={{ display: 'flex', background: '#F1F5F9', padding: '4px', borderRadius: '12px' }}>
                        <button className="mobile-full-width" onClick={() => setViewMode('grid')} style={{ flex: 1, padding: '8px 12px', background: viewMode === 'grid' ? 'white' : 'transparent', border: 'none', borderRadius: '10px', cursor: 'pointer', boxShadow: viewMode === 'grid' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                            <LayoutList size={16} /> <span style={{ fontSize: '13px', fontWeight: '700' }}>Grid</span>
                        </button>
                        <button className="mobile-full-width" onClick={() => setViewMode('hierarchy')} style={{ flex: 1, padding: '8px 12px', background: viewMode === 'hierarchy' ? 'white' : 'transparent', border: 'none', borderRadius: '10px', cursor: 'pointer', boxShadow: viewMode === 'hierarchy' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                            <Network size={16} /> <span style={{ fontSize: '13px', fontWeight: '700' }}>Hierarchy</span>
                        </button>
                    </div>
                    {viewMode === 'grid' && (
                        <div className="mobile-full-width" style={{ minWidth: '190px' }}>
                            <ClayFilterCard
                                id="workerType"
                                title="कार्यकर्ता पद"
                                icon={<Users size={18} color="#2563EB" strokeWidth={2.4} />}
                                dishBg="linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)"
                                accentColor="#2563EB"
                                accentBorder="#93C5FD"
                                shadowColor="rgba(37, 99, 235, 0.22)"
                                isActive={filterType !== 'ALL'}
                                activeLabel={
                                    filterType === 'ELECTION_MANAGER' ? 'इलेक्शन मैनेजर' :
                                    filterType === 'TRANSPORT_INCHARGE' ? 'ट्रांसपोर्ट मैनेजर' :
                                    filterType === 'POLLING_STATION_INCHARGE' ? 'पोलिंग स्टेशन इंचार्ज' :
                                    filterType === 'SOCIAL_MEDIA_INCHARGE' ? 'सोशल मीडिया' :
                                    filterType === 'BOOTH_MANAGER' ? 'बूथ मैनेजर' :
                                    filterType === 'FIELD' ? 'ग्राउंड वालंटियर' :
                                    filterType === 'PANNA_PRAMUKH' ? 'पन्ना प्रमुख' : ''
                                }
                                defaultSubtitle="पद चुनें ⌄"
                                options={[
                                    { label: 'सभी वालंटियर्स', value: 'ALL' },
                                    ...(!isBoothManager ? [
                                        { label: 'इलेक्शन मैनेजर', value: 'ELECTION_MANAGER', color: '#7C3AED' },
                                        { label: 'ट्रांसपोर्ट मैनेजर', value: 'TRANSPORT_INCHARGE', color: '#059669' },
                                        { label: 'पोलिंग स्टेशन इंचार्ज', value: 'POLLING_STATION_INCHARGE', color: '#4F46E5' },
                                        { label: 'बूथ मैनेजर', value: 'BOOTH_MANAGER', color: '#0284C7' },
                                        { label: 'पन्ना प्रमुख', value: 'PANNA_PRAMUKH', color: '#D97706' },
                                        { label: 'सोशल मीडिया इंचार्ज', value: 'SOCIAL_MEDIA_INCHARGE', color: '#EA580C' },
                                        { label: 'ग्राउंड वालंटियर', value: 'FIELD', color: '#059669' },
                                    ] : [
                                        { label: 'पन्ना प्रमुख', value: 'PANNA_PRAMUKH', color: '#D97706' }
                                    ])
                                ]}
                                selectedValue={filterType}
                                onSelect={(val: any) => setFilterType(val)}
                                searchable={false}
                                openDropdownId={openDropdownId}
                                setOpenDropdownId={setOpenDropdownId}
                                alignRight={true}
                            />
                        </div>
                    )}
                    {!isBoothManager && (
                        <button className="mobile-full-width" onClick={() => setShowAdd(true)} style={{ padding: '12px 24px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                            <UserPlus size={18} /> नया सदस्य
                        </button>
                    )}
                </div>
            </div>

            {viewMode === 'grid' ? (
                <>
                    {/* Coverage Map */}
                    {coverage && (
                        <div className="card" style={{ marginBottom: '32px', padding: '24px', borderRadius: '24px', background: 'linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)', border: '1px solid #E0F2FE' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ padding: '10px', background: 'white', borderRadius: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                        <MapIcon size={20} color="#2563EB" />
                                    </div>
                                    <div>
                                        <h3 style={{ fontWeight: '800', color: '#1E293B' }}>बूथ कवरेज रिपोर्ट (Deployment)</h3>
                                        <p style={{ fontSize: '13px', color: '#64748B' }}>कुल {coverage.total} बूथों में से {coverage.assigned} पर कैंडिडेट तैनात</p>
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '24px', fontWeight: '900', color: '#2563EB' }}>{coverage.percent}%</div>
                                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>कवरेज स्कोर</div>
                                </div>
                            </div>
                            <div style={{ height: '12px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                                <div style={{ width: `${coverage.percent}%`, height: '100%', background: 'linear-gradient(90deg, #2563EB, #60A5FA)', borderRadius: '10px', transition: 'width 1s ease-out' }}></div>
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                        {filteredWorkers.map((worker: any) => (
                            <div key={worker.id} className="card" style={{
                                position: 'relative', overflow: 'hidden', borderRadius: '24px', border: '1px solid #E2E8F0',
                                backgroundColor: worker.stats?.progress === 100 ? '#F0FDF4' : 'white'
                            }}>
                                {canEditWorkers && (
                                    <button onClick={() => openEditModal(worker)} style={{ position: 'absolute', top: 12, left: 12, padding: '8px', background: 'white', border: '1px solid #E2E8F0', borderRadius: '50%', cursor: 'pointer', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                        <Edit2 size={14} color="#64748B" />
                                    </button>
                                )}

                                <div style={{ position: 'absolute', top: 12, right: 12, padding: '6px 12px', background: 'linear-gradient(135deg, #7C3AED, #5B21B6)', color: 'white', borderRadius: '12px', fontSize: '16px', fontWeight: '900', boxShadow: '0 4px 6px rgba(124, 58, 237, 0.4)', zIndex: 5, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    {worker.totalPoints || 0} <span style={{ fontSize: '12px' }}>✨</span>
                                </div>

                                <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', marginTop: '10px' }}>
                                    <div style={{ width: '60px', height: '60px', borderRadius: '18px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #E2E8F0' }}>
                                        <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--primary-bg)' }}>{worker.name[0]}</span>
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: '800', fontSize: '18px' }}>{worker.name}</div>
                                        <div style={{
                                            marginTop: '6px', fontSize: '11px', fontWeight: '800',
                                            color: worker.type === 'ELECTION_MANAGER' ? '#7C3AED' : worker.type === 'TRANSPORT_INCHARGE' ? '#059669' : worker.type === 'SOCIAL_MEDIA_INCHARGE' ? '#EA580C' : worker.type === 'POLLING_STATION_INCHARGE' ? '#4F46E5' : '#2563EB',
                                            background: worker.type === 'ELECTION_MANAGER' ? '#F5F3FF' : worker.type === 'TRANSPORT_INCHARGE' ? '#ECFDF5' : worker.type === 'SOCIAL_MEDIA_INCHARGE' ? '#FFF7ED' : worker.type === 'POLLING_STATION_INCHARGE' ? '#EEF2FF' : '#EFF6FF',
                                            padding: '2px 8px', borderRadius: '6px', display: 'inline-block'
                                        }}>
                                            {worker.type === 'ELECTION_MANAGER' ? '🗄️ इलेक्शन मैनेजर' : worker.type === 'TRANSPORT_INCHARGE' ? '🚗 ट्रांसपोर्ट मैनेजर' : worker.type === 'SOCIAL_MEDIA_INCHARGE' ? '📱 सोशल मीडिया इंचार्ज' : worker.type === 'POLLING_STATION_INCHARGE' ? '🏫 पोलिंग स्टेशन इंचार्ज' : ['BOOTH_MANAGER', 'BOOTH'].includes(worker.type) ? '🏢 बूथ मैनेजर' : ['PANNA_PRAMUKH', 'PANNA'].includes(worker.type) ? '📄 पन्ना प्रमुख' : '🚶‍♂️ ग्राउंड वालंटियर'}
                                        </div>
                                    </div>
                                </div>

                                {worker.type === 'POLLING_STATION_INCHARGE' && (
                                    <div style={{ marginBottom: '16px', fontSize: '13px', color: '#3730A3', fontWeight: '700', padding: '8px 12px', background: '#EEF2FF', borderRadius: '12px', border: '1.5px solid #C7D2FE' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span>🏫</span>
                                            <span>असाइंड पोलिंग स्टेशन:</span>
                                        </div>
                                        <div style={{ marginTop: '4px', fontSize: '12.5px', color: '#4338CA', fontWeight: '900' }}>
                                            {worker.pollingStationName || 'स्टेशन असाइन नहीं है'}
                                        </div>
                                    </div>
                                )}

                                {worker.type === 'BOOTH_MANAGER' && (() => {
                                    let bIds: string[] = [];
                                    if (worker.boothIds) {
                                        try { bIds = JSON.parse(worker.boothIds).map(String); } catch {}
                                    }
                                    const matchedBooths = booths.filter(b => bIds.includes(b.id.toString()));
                                    return (
                                        <div style={{ marginBottom: '16px', fontSize: '13px', color: '#1E40AF', fontWeight: '700', padding: '8px 12px', background: '#EFF6FF', borderRadius: '12px', border: '1px solid #BFDBFE' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Home size={14} color="#2563EB" />
                                                <span>असाइंड बूथ ({matchedBooths.length || (worker.booth ? 1 : 0)}):</span>
                                            </div>
                                            <div style={{ marginTop: '4px', fontSize: '12px', color: '#3B82F6', fontWeight: '800' }}>
                                                {matchedBooths.length > 0
                                                    ? matchedBooths.map(b => `बूथ #${b.number}`).join(', ')
                                                    : (worker.booth ? `बूथ #${worker.booth.number}: ${worker.booth.name || ''}` : 'कोई बूथ नहीं')}
                                            </div>
                                        </div>
                                    );
                                })()}

                                {worker.type === 'FIELD' && (() => {
                                    let vilList: string[] = [];
                                    if (worker.assignedVillages) {
                                        try { vilList = JSON.parse(worker.assignedVillages); } catch {}
                                    }
                                    return (
                                        <div style={{ marginBottom: '16px', fontSize: '13px', color: '#047857', fontWeight: '700', padding: '8px 12px', background: '#ECFDF5', borderRadius: '12px', border: '1px solid #A7F3D0' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span>🏡</span>
                                                <span>असाइंड गांव ({vilList.length || 'सभी'}):</span>
                                            </div>
                                            <div style={{ marginTop: '4px', fontSize: '12px', color: '#059669', fontWeight: '800' }}>
                                                {vilList.length > 0 ? vilList.join(', ') : 'सभी गांव (असीमित)'}
                                            </div>
                                        </div>
                                    );
                                })()}

                                {worker.type !== 'BOOTH_MANAGER' && worker.type !== 'FIELD' && worker.booth && (
                                    <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569', fontWeight: '700', padding: '8px 12px', background: '#F8FAFC', borderRadius: '12px' }}>
                                        <Home size={14} color="#2563EB" /> बूथ {worker.booth.number}: {worker.booth.name || 'N/A'}
                                    </div>
                                )}

                                {['PANNA_PRAMUKH', 'PANNA'].includes(worker.type) && (
                                    <div style={{ marginBottom: '20px', padding: '16px', background: '#F8FAFC', borderRadius: '16px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748B' }}>संपर्क प्रोग्रेस</span>
                                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#1E293B' }}>{worker.stats?.contactedVoters} / {worker.stats?.totalVoters}</span>
                                        </div>
                                        <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{ width: `${worker.stats?.progress}%`, height: '100%', background: '#2563EB' }}></div>
                                        </div>
                                    </div>
                                )}

                                {['PANNA_PRAMUKH', 'PANNA'].includes(worker.type) && (
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button onClick={() => handleOpenAssign(worker)} style={{ flex: 1, padding: '10px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}>वोटर जोड़े</button>
                                        <button onClick={() => handleViewVoters(worker)} style={{ flex: 1, padding: '10px', background: 'white', border: '1px solid #E2E8F0', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}>लिस्ट</button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
                    {/* Level 1: Candidate (Implicit Header) */}
                    {!isBoothManager && (
                        <>
                            <div style={{ textAlign: 'center', position: 'relative' }}>
                                <div style={{ background: '#1E3A8A', color: 'white', display: 'inline-flex', alignItems: 'center', gap: '10px', padding: '12px 32px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(30,58,138,0.3)', border: '2px solid white' }}>
                                    <ShieldCheck size={20} />
                                    <span style={{ fontWeight: '900', fontSize: '18px' }}>कैंडिडेट (Candidate / Admin)</span>
                                </div>
                                <div style={{ width: '2px', height: '20px', background: '#E2E8F0', margin: '0 auto' }}></div>
                            </div>

                            {/* Level 2: Ground Workers */}
                            <div>
                                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#64748B', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <Users size={18} /> जमीनी वालंटियर्स (Ground Volunteers)
                                </h3>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                                    {hierarchyData.generalWorkers.map((w: any) => (
                                        <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px' }}>
                                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB', fontWeight: '800' }}>{w.name[0]}</div>
                                            <div>
                                                <div style={{ fontWeight: '800', fontSize: '15px' }}>{w.name}</div>
                                                <div style={{ fontSize: '12px', color: '#64748B' }}>{w.mobile || 'कोई नंबर नहीं'}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Level 3: Booth Hierarchy */}
                    <div>
                        <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#64748B', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Home size={18} /> बूथ एवं पन्ना प्रमुख नेटवर्क
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                            {hierarchyData.boothGroups.map(group => (
                                <div key={group.id} style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                                    <div style={{ padding: '16px 20px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ fontWeight: '900', color: '#1E293B', fontSize: '15px' }}>बूथ {group.number}</span>
                                            <span style={{ fontSize: '13px', color: '#64748B' }}>{group.name}</span>
                                        </div>
                                        <span style={{ fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '6px', background: group.manager ? '#DCFCE7' : '#FEE2E2', color: group.manager ? '#15803D' : '#B91C1C' }}>
                                            {group.manager ? 'मैनेजर तैनात' : 'मैनेजर खाली'}
                                        </span>
                                    </div>

                                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                        {/* Booth Manager */}
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '8px' }}>बूथ मैनेजर</div>
                                            {group.manager ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', background: '#EFF6FF', borderRadius: '12px', border: '1px solid #DBEAFE' }}>
                                                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#2563EB', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '13px' }}>{group.manager.name[0]}</div>
                                                    <div>
                                                        <div style={{ fontWeight: '800', fontSize: '14px', color: '#1E3A8A' }}>{group.manager.name}</div>
                                                        <div style={{ fontSize: '12px', color: '#60A5FA' }}>{group.manager.mobile || 'कोई नंबर नहीं'}</div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div style={{ padding: '10px', background: '#FFF1F2', borderRadius: '12px', border: '1px dashed #FECDD3', textAlign: 'center', fontSize: '12px', color: '#E11D48', fontWeight: '700' }}>
                                                    बूथ मैनेजर असाइन नहीं है
                                                </div>
                                            )}
                                        </div>

                                        {/* Panna Pramukhs */}
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '8px' }}>पन्ना प्रमुख ({group.pannaPramukhs.length})</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {group.pannaPramukhs.map(p => (
                                                    <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #F1F5F9' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: '#E2E8F0', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '11px' }}>{p.name[0]}</div>
                                                            <span style={{ fontWeight: '700', fontSize: '13px' }}>{p.name}</span>
                                                        </div>
                                                        <span style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB' }}>{p.stats?.contactedVoters || 0} संपर्क</span>
                                                    </div>
                                                ))}
                                                {group.pannaPramukhs.length === 0 && (
                                                    <div style={{ fontSize: '12px', color: '#94A3B8', fontStyle: 'italic', paddingLeft: '8px' }}>कोई पन्ना प्रमुख नहीं</div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Modals */}
            {/* Add Worker Modal */}
            {showAdd && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.65)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                        overflowY: 'auto',
                    }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setShowAdd(false);
                    }}
                >
                    <div
                        style={{
                            width: '100%',
                            maxWidth: '560px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            borderRadius: '26px',
                            border: '2px solid rgba(255, 255, 255, 0.95)',
                            boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(0,0,0,0.06)',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            maxHeight: '90vh',
                            margin: 'auto',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div
                            style={{
                                padding: '18px 24px',
                                borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div
                                    style={{
                                        width: '42px',
                                        height: '42px',
                                        borderRadius: '14px',
                                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
                                        flexShrink: 0,
                                    }}
                                >
                                    <UserPlus size={22} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 950, color: '#0F172A', margin: 0, letterSpacing: '-0.3px' }}>
                                        नया सदस्य जोड़ें
                                    </h3>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748B', fontWeight: 700 }}>
                                        अभियान टीम में नए कार्यकर्ता / प्रभारी का पंजीकरण व भूमिका आवंटन
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowAdd(false)}
                                style={{
                                    width: '34px',
                                    height: '34px',
                                    borderRadius: '50%',
                                    border: '1px solid rgba(207, 214, 196, 0.6)',
                                    background: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748B',
                                    boxShadow: '0 2px 6px rgba(90, 75, 60, 0.1)',
                                }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Form Body */}
                        <form onSubmit={handleCreateWorker} style={{ padding: '22px 26px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={tactileLabelStyle}>नाम (Full Name) *</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="कार्यकर्ता का पूरा नाम लिखें"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    style={tactileInputStyle}
                                />
                            </div>

                            <div>
                                <label style={tactileLabelStyle}>मोबाइल नंबर (Login Username) *</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="10 अंकों का मोबाइल नंबर"
                                    value={formData.mobile}
                                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                                    style={tactileInputStyle}
                                />
                            </div>

                            <div>
                                <label style={tactileLabelStyle}>पासवर्ड (Login) *</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="उदा. Abc@1234"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    style={tactileInputStyle}
                                />
                                <div style={{ marginTop: '6px', fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                                    🔒 अनिवार्य: कम से कम 6 अक्षर, 1 बड़ा अक्षर (Caps), 1 स्पेशल चिन्ह, 1 अंक
                                </div>
                            </div>

                            <div>
                                <label style={tactileLabelStyle}>प्रकार (Role / पद) *</label>
                                <select
                                    value={formData.type}
                                    onChange={e => {
                                        setFormData({
                                            ...formData,
                                            type: e.target.value,
                                            boothId: '',
                                            boothIds: [],
                                            assignedVillages: [],
                                            pollingStationName: ''
                                        });
                                        setBoothSearch('');
                                        setVillageSearch('');
                                    }}
                                    style={tactileInputStyle}
                                >
                                    {allowedRoleOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Transport Manager: Info Card */}
                            {formData.type === 'TRANSPORT_INCHARGE' && (
                                <div style={{
                                    background: 'linear-gradient(150deg, #ECFDF5 0%, #D1FAE5 100%)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    border: '1.5px solid #A7F3D0',
                                    boxShadow: 'inset 0 1px 2px #FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px'
                                }}>
                                    <div style={{ fontSize: '28px' }}>🚗</div>
                                    <div>
                                        <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#065F46' }}>
                                            ट्रांसपोर्ट मैनेजर (Transport Incharge)
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#047857', marginTop: '2px', lineHeight: '1.4' }}>
                                            यह यूजर पोलिंग स्टेशन वाहनों, बोलेरो/रिक्शा फ्लीट और ड्राइवरों का आवागमन प्रबंधित करेंगे।
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Polling Station Incharge: Polling Station Picker */}
                            {formData.type === 'POLLING_STATION_INCHARGE' && (
                                <div style={{
                                    background: 'linear-gradient(150deg, #EEF2FF 0%, #E0E7FF 100%)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    border: '1.5px solid #C7D2FE',
                                    boxShadow: 'inset 0 1px 2px #FFFFFF',
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                        <label style={{ ...tactileLabelStyle, color: '#3730A3', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: 0 }}>
                                            🏫 पोलिंग स्टेशन चुनें <span style={{ color: '#EF4444' }}>*</span>
                                        </label>
                                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#4F46E5', background: '#FFFFFF', padding: '2px 8px', borderRadius: '6px' }}>
                                            {pollingStations.length} स्टेशन उपलब्ध
                                        </span>
                                    </div>

                                    <select
                                        required
                                        value={formData.pollingStationName}
                                        onChange={(e) => setFormData({ ...formData, pollingStationName: e.target.value })}
                                        style={{
                                            ...tactileInputStyle,
                                            background: '#FFFFFF',
                                            border: '1.5px solid #A5B4FC',
                                            marginBottom: '10px',
                                        }}
                                    >
                                        <option value="">-- पोलिंग स्टेशन चुनें --</option>
                                        {pollingStations.map((stationName) => (
                                            <option key={stationName} value={stationName}>
                                                {stationName}
                                            </option>
                                        ))}
                                    </select>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                        <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>या कस्टम नाम लिखें:</span>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="उदा. प्राथमिक विद्यालय सीतापुर"
                                        value={formData.pollingStationName}
                                        onChange={(e) => setFormData({ ...formData, pollingStationName: e.target.value })}
                                        style={{
                                            ...tactileInputStyle,
                                            background: '#FFFFFF',
                                            padding: '9px 12px',
                                            fontSize: '12.5px',
                                        }}
                                    />

                                    {formData.pollingStationName && (() => {
                                        const matchedBooths = booths.filter((b: any) =>
                                            (b.name && b.name.toLowerCase().includes(formData.pollingStationName.toLowerCase())) ||
                                            (b.nameHi && b.nameHi.toLowerCase().includes(formData.pollingStationName.toLowerCase()))
                                        );
                                        return matchedBooths.length > 0 ? (
                                            <div style={{ marginTop: '10px', padding: '8px 12px', background: 'rgba(255,255,255,0.9)', borderRadius: '10px', fontSize: '12px', color: '#4338CA', fontWeight: '800', border: '1px solid #C7D2FE' }}>
                                                🏛️ इस स्टेशन के अंतर्गत कुल {matchedBooths.length} बूथ: {matchedBooths.map((b: any) => `बूथ #${b.number}`).join(', ')}
                                            </div>
                                        ) : null;
                                    })()}
                                </div>
                            )}

                            {/* Booth Manager: Searchable Multi-Booth Picker */}
                            {formData.type === 'BOOTH_MANAGER' && (() => {
                                const filteredBooths = availableBoothsForForm.filter(b =>
                                    b.number.toString().includes(boothSearch) ||
                                    (b.name && b.name.toLowerCase().includes(boothSearch.toLowerCase())) ||
                                    (b.villageNameHi && b.villageNameHi.toLowerCase().includes(boothSearch.toLowerCase()))
                                );
                                return (
                                    <div style={{
                                        background: 'linear-gradient(150deg, #F0FDF4 0%, #DCFCE7 100%)',
                                        padding: '16px',
                                        borderRadius: '16px',
                                        border: '1.5px solid #BBF7D0',
                                        boxShadow: 'inset 0 1px 2px #FFFFFF',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <label style={{ ...tactileLabelStyle, color: '#166534', marginBottom: 0 }}>🗳️ बूथ चुनें (एक से अधिक)</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button type="button" onClick={() => setFormData({ ...formData, boothIds: availableBoothsForForm.map(b => b.id.toString()), boothId: availableBoothsForForm[0]?.id.toString() || '' })} style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', background: '#FFFFFF', border: '1px solid #BBF7D0', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>सभी चुनें</button>
                                                <button type="button" onClick={() => setFormData({ ...formData, boothIds: [], boothId: '' })} style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800', background: '#FFFFFF', border: '1px solid #FECDD3', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>हटाएं</button>
                                            </div>
                                        </div>

                                        {/* Sticky Search Bar */}
                                        <div style={{ position: 'relative', marginBottom: '8px' }}>
                                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type="text"
                                                placeholder="🔍 बूथ नंबर, नाम या गांव से खोजें..."
                                                value={boothSearch}
                                                onChange={e => setBoothSearch(e.target.value)}
                                                style={{ ...tactileInputStyle, background: '#FFFFFF', padding: '9px 12px 9px 36px', fontSize: '12.5px' }}
                                            />
                                        </div>

                                        <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1.5px solid rgba(207, 214, 196, 0.6)', borderRadius: '12px', padding: '8px', background: '#FFFFFF' }}>
                                            {!boothSearch.trim() && formData.boothIds.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px', fontWeight: '750' }}>
                                                    🔍 बूथ खोजने के लिए ऊपर नंबर, नाम या गांव लिखें...
                                                </div>
                                            ) : (!boothSearch.trim() ? (
                                                /* Show only already selected booths when search is empty */
                                                <>
                                                    <div style={{ padding: '4px 8px 8px', fontSize: '11px', fontWeight: '800', color: '#166534' }}>
                                                        चयनित बूथ ({formData.boothIds.length}):
                                                    </div>
                                                    {availableBoothsForForm.filter(b => formData.boothIds.includes(b.id.toString())).map(b => (
                                                        <label key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: '#EFF6FF', marginBottom: '4px', border: '1px solid #BFDBFE' }}>
                                                            <input
                                                                type="checkbox"
                                                                value={b.id}
                                                                checked={true}
                                                                onChange={() => {
                                                                    const newIds = formData.boothIds.filter(id => id !== b.id.toString());
                                                                    setFormData({ ...formData, boothIds: newIds, boothId: newIds[0] || '' });
                                                                }}
                                                                style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563EB' }}
                                                            />
                                                            <div>
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>बूथ {b.number}: {b.name || 'N/A'}</span>
                                                                {b.villageNameHi && <span style={{ fontSize: '11.5px', color: '#64748B', marginLeft: '6px' }}>({b.villageNameHi})</span>}
                                                            </div>
                                                        </label>
                                                    ))}
                                                    <div style={{ padding: '10px', textAlign: 'center', color: '#94A3B8', fontSize: '11.5px', fontWeight: '700', borderTop: '1px dashed #E2E8F0', marginTop: '6px' }}>
                                                        अन्य बूथ जोड़ने के लिए ऊपर सर्च बार में लिखें
                                                    </div>
                                                </>
                                            ) : filteredBooths.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>कोई बूथ नहीं मिला</div>
                                            ) : (
                                                filteredBooths.map(b => {
                                                    const isChecked = formData.boothIds.includes(b.id.toString());
                                                    return (
                                                        <label key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: isChecked ? '#EFF6FF' : 'transparent', marginBottom: '4px', border: isChecked ? '1px solid #BFDBFE' : '1px solid transparent' }}>
                                                            <input
                                                                type="checkbox"
                                                                value={b.id}
                                                                checked={isChecked}
                                                                onChange={e => {
                                                                    const newIds = e.target.checked
                                                                        ? [...formData.boothIds, b.id.toString()]
                                                                        : formData.boothIds.filter(id => id !== b.id.toString());
                                                                    const primaryBooth = newIds.length > 0 ? newIds[0] : '';
                                                                    setFormData({ ...formData, boothIds: newIds, boothId: primaryBooth });
                                                                }}
                                                                style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563EB' }}
                                                            />
                                                            <div>
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>बूथ {b.number}: {b.name || 'N/A'}</span>
                                                                {b.villageNameHi && <span style={{ fontSize: '11.5px', color: '#64748B', marginLeft: '6px' }}>({b.villageNameHi})</span>}
                                                            </div>
                                                        </label>
                                                    );
                                                })
                                            ))}
                                        </div>
                                        {formData.boothIds.length > 0 && (
                                            <div style={{ marginTop: '8px', padding: '8px 12px', background: '#FFFFFF', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#15803D', border: '1px solid #BBF7D0' }}>
                                                ✅ {formData.boothIds.length} बूथ चुने गए — प्राइमरी: बूथ #{availableBoothsForForm.find(b => b.id.toString() === formData.boothIds[0])?.number || '-'}
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Panna Pramukh: Single Booth & EPIC auto-assign */}
                            {formData.type === 'PANNA_PRAMUKH' && (
                                <div style={{
                                    background: 'linear-gradient(150deg, #FFFBEB 0%, #FEF3C7 100%)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    border: '1.5px solid #FDE68A',
                                    boxShadow: 'inset 0 1px 2px #FFFFFF',
                                }}>
                                    {isEpicAssignEnabled && (
                                        <div style={{ marginBottom: '16px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                <label style={{ ...tactileLabelStyle, color: '#92400E', marginBottom: 0 }}>
                                                    🪪 पन्ना प्रमुख का वोटर ID (EPIC) <span style={{ color: '#EF4444' }}>*</span>
                                                </label>
                                                <span style={{ fontSize: '11px', background: '#FFFFFF', color: '#92400E', padding: '2px 8px', borderRadius: '6px', fontWeight: '800', border: '1px solid #FDE68A' }}>
                                                    सुपर एडमिन फ़ीचर एक्टिव
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <input
                                                    type="text"
                                                    placeholder="उदा. XYZ1234567"
                                                    value={formData.epic}
                                                    onChange={e => {
                                                        setFormData({ ...formData, epic: e.target.value.toUpperCase(), voterId: null });
                                                        setVerifiedVoter(null);
                                                    }}
                                                    style={{ ...tactileInputStyle, flex: 1, background: '#FFFFFF', textTransform: 'uppercase' }}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleVerifyEpic}
                                                    disabled={verifyingEpic || !formData.epic.trim()}
                                                    style={{
                                                        padding: '0 16px',
                                                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                                        color: 'white',
                                                        border: 'none',
                                                        borderRadius: '12px',
                                                        fontWeight: '800',
                                                        fontSize: '13px',
                                                        cursor: verifyingEpic || !formData.epic.trim() ? 'not-allowed' : 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        boxShadow: '0 4px 10px rgba(37,99,235,0.25)',
                                                        opacity: verifyingEpic || !formData.epic.trim() ? 0.6 : 1
                                                    }}
                                                >
                                                    {verifyingEpic ? 'जाँच हो रही है...' : '🔍 सत्यापित करें'}
                                                </button>
                                            </div>

                                            {/* Verified Voter Preview Card */}
                                            {verifiedVoter && (
                                                <div style={{ marginTop: '12px', padding: '12px 14px', background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '12px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#047857', fontWeight: '800', fontSize: '13px', marginBottom: '6px' }}>
                                                        <CheckCircle size={16} /> मतदाता विवरण सत्यापित!
                                                    </div>
                                                    <div style={{ fontSize: '13px', color: '#1E293B', lineHeight: '1.5' }}>
                                                        <strong>नाम:</strong> {verifiedVoter.name} | <strong>संबंधी:</strong> {verifiedVoter.relativeName || '-'} ({verifiedVoter.relationType || '-'})<br />
                                                        <strong>बूथ #{verifiedVoter.boothNumber}:</strong> {verifiedVoter.boothName || '-'}<br />
                                                        <strong>मकान:</strong> {verifiedVoter.houseNumber || '-'} | <strong>गांव/वार्ड:</strong> {verifiedVoter.village || verifiedVoter.boothVillage || '-'} | <strong>क्रमांक:</strong> {verifiedVoter.serialNo || '-'}
                                                    </div>

                                                    {/* Proximity Auto Assign Checkbox */}
                                                    <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #A7F3D0' }}>
                                                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
                                                            <input
                                                                type="checkbox"
                                                                checked={formData.autoAssignProximity}
                                                                onChange={e => setFormData({ ...formData, autoAssignProximity: e.target.checked })}
                                                                style={{ width: '16px', height: '16px', marginTop: '2px', accentColor: '#059669', cursor: 'pointer' }}
                                                            />
                                                            <div style={{ fontSize: '12px', color: '#065F46' }}>
                                                                <strong style={{ display: 'block' }}>⚡ घर के आस-पास के मतदाताओं को स्वतः असाइन करें</strong>
                                                                <span>(पूरे परिवारों को एक साथ रखते हुए पन्ना प्रमुख के मकान/क्रमांक के निकटतम मतदाता असाइन होंगे)</span>
                                                            </div>
                                                        </label>

                                                        {formData.autoAssignProximity && (
                                                            <div style={{ marginTop: '8px', marginLeft: '24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                                <span style={{ fontSize: '12px', fontWeight: '700', color: '#065F46' }}>संख्या चुनें:</span>
                                                                <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '750', cursor: 'pointer' }}>
                                                                    <input
                                                                        type="radio"
                                                                        name="autoAssignCount"
                                                                        value={50}
                                                                        checked={formData.autoAssignCount === 50}
                                                                        onChange={() => setFormData({ ...formData, autoAssignCount: 50 })}
                                                                    />
                                                                    50 मतदाता
                                                                </label>
                                                                <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '750', cursor: 'pointer' }}>
                                                                    <input
                                                                        type="radio"
                                                                        name="autoAssignCount"
                                                                        value={100}
                                                                        checked={formData.autoAssignCount === 100}
                                                                        onChange={() => setFormData({ ...formData, autoAssignCount: 100 })}
                                                                    />
                                                                    100 मतदाता
                                                                </label>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div>
                                        <label style={{ ...tactileLabelStyle, color: '#92400E' }}>
                                            बूथ चुनें <span style={{ color: '#EF4444' }}>*</span>
                                        </label>
                                        <select
                                            required
                                            value={formData.boothId}
                                            onChange={e => setFormData({ ...formData, boothId: e.target.value })}
                                            style={{ ...tactileInputStyle, background: '#FFFFFF', border: '1.5px solid #FCD34D' }}
                                        >
                                            <option value="">बूथ चुनें...</option>
                                            {availableBoothsForForm.map(b => (
                                                <option key={b.id} value={b.id}>
                                                    बूथ {b.number}: {b.name || 'N/A'} {b.villageNameHi ? `(${b.villageNameHi})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Ground Worker (FIELD): Searchable Multi-Village Assignment */}
                            {formData.type === 'FIELD' && (() => {
                                const filteredVillages = villages.filter(v =>
                                    v.name.toLowerCase().includes(villageSearch.toLowerCase())
                                );
                                return (
                                    <div style={{
                                        background: 'linear-gradient(150deg, #F0FDF4 0%, #DCFCE7 100%)',
                                        padding: '16px',
                                        borderRadius: '16px',
                                        border: '1.5px solid #A7F3D0',
                                        boxShadow: 'inset 0 1px 2px #FFFFFF',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <label style={{ ...tactileLabelStyle, color: '#065F46', marginBottom: 0 }}>🏡 गांव असाइन करें (एक से अधिक चुन सकते हैं)</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button type="button" onClick={() => setFormData({ ...formData, assignedVillages: villages.map(v => v.name) })} style={{ fontSize: '11px', color: '#047857', fontWeight: '800', background: '#FFFFFF', border: '1px solid #A7F3D0', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>सभी चुनें</button>
                                                <button type="button" onClick={() => setFormData({ ...formData, assignedVillages: [] })} style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800', background: '#FFFFFF', border: '1px solid #FECDD3', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>हटाएं</button>
                                            </div>
                                        </div>

                                        {/* Sticky Village Search Bar */}
                                        <div style={{ position: 'relative', marginBottom: '8px' }}>
                                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type="text"
                                                placeholder="🔍 गांव का नाम खोजें..."
                                                value={villageSearch}
                                                onChange={e => setVillageSearch(e.target.value)}
                                                style={{ ...tactileInputStyle, background: '#FFFFFF', padding: '9px 12px 9px 36px', fontSize: '12.5px' }}
                                            />
                                        </div>

                                        <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1.5px solid rgba(207, 214, 196, 0.6)', borderRadius: '12px', padding: '8px', background: '#FFFFFF' }}>
                                            {!villageSearch.trim() && formData.assignedVillages.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px', fontWeight: '750' }}>
                                                    🔍 गांव खोजने के लिए ऊपर नाम लिखें...
                                                </div>
                                            ) : (!villageSearch.trim() ? (
                                                /* Show only already selected villages when search is empty */
                                                <>
                                                    <div style={{ padding: '4px 8px 8px', fontSize: '11px', fontWeight: '800', color: '#065F46' }}>
                                                        चयनित गांव ({formData.assignedVillages.length}):
                                                    </div>
                                                    {villages.filter(v => formData.assignedVillages.includes(v.name)).map(v => (
                                                        <label key={v.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: '#ECFDF5', marginBottom: '4px', border: '1px solid #A7F3D0' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <input
                                                                    type="checkbox"
                                                                    value={v.name}
                                                                    checked={true}
                                                                    onChange={() => {
                                                                        const newVils = formData.assignedVillages.filter(name => name !== v.name);
                                                                        setFormData({ ...formData, assignedVillages: newVils });
                                                                    }}
                                                                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#059669' }}
                                                                />
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>{v.name}</span>
                                                            </div>
                                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#047857', background: '#D1FAE5', padding: '2px 8px', borderRadius: '6px' }}>
                                                                {v.voterCount.toLocaleString('hi-IN')} वोटर
                                                            </span>
                                                        </label>
                                                    ))}
                                                    <div style={{ padding: '10px', textAlign: 'center', color: '#94A3B8', fontSize: '11.5px', fontWeight: '700', borderTop: '1px dashed #E2E8F0', marginTop: '6px' }}>
                                                        अन्य गांव जोड़ने के लिए ऊपर सर्च बार में लिखें
                                                    </div>
                                                </>
                                            ) : filteredVillages.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>कोई गांव नहीं मिला</div>
                                            ) : (
                                                filteredVillages.map(v => {
                                                    const isChecked = formData.assignedVillages.includes(v.name);
                                                    return (
                                                        <label key={v.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: isChecked ? '#ECFDF5' : 'transparent', marginBottom: '4px', border: isChecked ? '1px solid #A7F3D0' : '1px solid transparent' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <input
                                                                    type="checkbox"
                                                                    value={v.name}
                                                                    checked={isChecked}
                                                                    onChange={e => {
                                                                        const newVils = e.target.checked
                                                                            ? [...formData.assignedVillages, v.name]
                                                                            : formData.assignedVillages.filter(name => name !== v.name);
                                                                        setFormData({ ...formData, assignedVillages: newVils });
                                                                    }}
                                                                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#059669' }}
                                                                />
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>{v.name}</span>
                                                            </div>
                                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#047857', background: '#D1FAE5', padding: '2px 8px', borderRadius: '6px' }}>
                                                                {v.voterCount.toLocaleString('hi-IN')} वोटर
                                                            </span>
                                                        </label>
                                                    );
                                                })
                                            ))}
                                        </div>
                                        {formData.assignedVillages.length > 0 && (
                                            <div style={{ marginTop: '8px', padding: '8px 12px', background: '#FFFFFF', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#047857', border: '1px solid #A7F3D0' }}>
                                                ✅ {formData.assignedVillages.length} गांव चुने गए: {formData.assignedVillages.join(', ')}
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Buttons */}
                            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowAdd(false)}
                                    style={{
                                        flex: 1,
                                        padding: '13px',
                                        borderRadius: '14px',
                                        border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                        background: 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                        color: '#64748B',
                                        fontWeight: '800',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: '0 2px 6px rgba(90, 75, 60, 0.08)',
                                    }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="submit"
                                    style={{
                                        flex: 1,
                                        padding: '13px',
                                        borderRadius: '14px',
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                        color: 'white',
                                        fontWeight: '900',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    <UserPlus size={18} />
                                    सदस्य जोड़ें
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Worker Modal */}
            {showEdit && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.65)',
                        backdropFilter: 'blur(8px)',
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                        overflowY: 'auto',
                    }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setShowEdit(null);
                    }}
                >
                    <div
                        style={{
                            width: '100%',
                            maxWidth: '560px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            borderRadius: '26px',
                            border: '2px solid rgba(255, 255, 255, 0.95)',
                            boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(0,0,0,0.06)',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            maxHeight: '90vh',
                            margin: 'auto',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div
                            style={{
                                padding: '18px 24px',
                                borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div
                                    style={{
                                        width: '42px',
                                        height: '42px',
                                        borderRadius: '14px',
                                        background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
                                        flexShrink: 0,
                                    }}
                                >
                                    <Edit size={20} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 950, color: '#0F172A', margin: 0, letterSpacing: '-0.3px' }}>
                                        कार्यकर्ता विवरण अपडेट करें
                                    </h3>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748B', fontWeight: 700 }}>
                                        भूमिका, कार्यक्षेत्र या मोबाइल नंबर में संशोधन करें
                                    </p>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowPasswordReset(showEdit)}
                                    title="पासवर्ड बदलें"
                                    style={{
                                        width: '34px',
                                        height: '34px',
                                        borderRadius: '50%',
                                        border: '1px solid #FECDD3',
                                        background: '#FEF2F2',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        color: '#DC2626',
                                        boxShadow: '0 2px 6px rgba(220, 38, 38, 0.15)',
                                    }}
                                >
                                    <Key size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowEdit(null)}
                                    style={{
                                        width: '34px',
                                        height: '34px',
                                        borderRadius: '50%',
                                        border: '1px solid rgba(207, 214, 196, 0.6)',
                                        background: '#FFFFFF',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        color: '#64748B',
                                        boxShadow: '0 2px 6px rgba(90, 75, 60, 0.1)',
                                    }}
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Form Body */}
                        <form onSubmit={handleUpdateWorker} style={{ padding: '22px 26px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={tactileLabelStyle}>नाम (Full Name) *</label>
                                <input
                                    required
                                    type="text"
                                    value={editData.name}
                                    onChange={e => setEditData({ ...editData, name: e.target.value })}
                                    style={tactileInputStyle}
                                />
                            </div>

                            <div>
                                <label style={tactileLabelStyle}>मोबाइल नंबर *</label>
                                <input
                                    required
                                    type="text"
                                    value={editData.mobile}
                                    onChange={e => setEditData({ ...editData, mobile: e.target.value })}
                                    style={tactileInputStyle}
                                />
                            </div>

                            <div>
                                <label style={tactileLabelStyle}>प्रकार (Role / पद) *</label>
                                <select
                                    value={editData.type}
                                    onChange={e => {
                                        setEditData({ ...editData, type: e.target.value });
                                        setBoothSearch('');
                                        setVillageSearch('');
                                    }}
                                    style={{ ...tactileInputStyle, background: '#FFFFFF' }}
                                >
                                    {!allowedRoleOptions.some(opt => opt.value === editData.type) && (
                                        <option value={editData.type}>
                                            {WORKER_ROLE_OPTIONS.find(o => o.value === editData.type)?.label || editData.type}
                                        </option>
                                    )}
                                    {allowedRoleOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Transport Manager: Info Card in Edit Modal */}
                            {editData.type === 'TRANSPORT_INCHARGE' && (
                                <div style={{
                                    background: 'linear-gradient(150deg, #ECFDF5 0%, #D1FAE5 100%)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    border: '1.5px solid #A7F3D0',
                                    boxShadow: 'inset 0 1px 2px #FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px'
                                }}>
                                    <div style={{ fontSize: '28px' }}>🚗</div>
                                    <div>
                                        <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#065F46' }}>
                                            ट्रांसपोर्ट मैनेजर (Transport Incharge)
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#047857', marginTop: '2px', lineHeight: '1.4' }}>
                                            यह यूजर पोलिंग स्टेशन वाहनों, बोलेरो/रिक्शा फ्लीट और ड्राइवरों का आवागमन प्रबंधित करेंगे।
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Polling Station Incharge: Station Selector & Search */}
                            {editData.type === 'POLLING_STATION_INCHARGE' && (
                                <div style={{
                                    background: 'linear-gradient(150deg, #EEF2FF 0%, #E0E7FF 100%)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    border: '1.5px solid #C7D2FE',
                                    boxShadow: 'inset 0 1px 2px #FFFFFF',
                                }}>
                                    <label style={{ ...tactileLabelStyle, color: '#3730A3' }}>
                                        🏫 पोलिंग स्टेशन (मतदान केंद्र भवन) चुनें <span style={{ color: '#EF4444' }}>*</span>
                                    </label>
                                    <div style={{ fontSize: '11.5px', color: '#4338CA', marginBottom: '8px', fontWeight: '700' }}>
                                        इस भवन/स्कूल के अंतर्गत आने वाले सभी बूथ इस इंचार्ज के अधिकार क्षेत्र में होंगे
                                    </div>

                                    {pollingStations.length > 0 && (
                                        <select
                                            value={editData.pollingStationName}
                                            onChange={(e) => setEditData({ ...editData, pollingStationName: e.target.value })}
                                            style={{
                                                ...tactileInputStyle,
                                                background: '#FFFFFF',
                                                marginBottom: '10px',
                                                border: '1.5px solid #A5B4FC',
                                            }}
                                        >
                                            <option value="">-- उपलब्ध पोलिंग स्टेशनों में से चुनें --</option>
                                            {pollingStations.map(ps => (
                                                <option key={ps} value={ps}>{ps}</option>
                                            ))}
                                        </select>
                                    )}

                                    <input
                                        type="text"
                                        placeholder="या सीधे स्टेशन का नाम लिखें..."
                                        value={editData.pollingStationName}
                                        onChange={(e) => setEditData({ ...editData, pollingStationName: e.target.value })}
                                        style={{
                                            ...tactileInputStyle,
                                            background: '#FFFFFF',
                                            padding: '9px 12px',
                                            fontSize: '12.5px',
                                        }}
                                    />

                                    {editData.pollingStationName && (() => {
                                        const matchedBooths = booths.filter((b: any) =>
                                            (b.name && b.name.toLowerCase().includes(editData.pollingStationName.toLowerCase())) ||
                                            (b.nameHi && b.nameHi.toLowerCase().includes(editData.pollingStationName.toLowerCase()))
                                        );
                                        return matchedBooths.length > 0 ? (
                                            <div style={{ marginTop: '10px', padding: '8px 12px', background: 'rgba(255,255,255,0.9)', borderRadius: '10px', fontSize: '12px', color: '#4338CA', fontWeight: '800', border: '1px solid #C7D2FE' }}>
                                                🏛️ इस स्टेशन के अंतर्गत कुल {matchedBooths.length} बूथ: {matchedBooths.map((b: any) => `बूथ #${b.number}`).join(', ')}
                                            </div>
                                        ) : null;
                                    })()}
                                </div>
                            )}

                            {/* Booth Manager: Searchable Multi-Booth Picker in Edit Modal */}
                            {editData.type === 'BOOTH_MANAGER' && (() => {
                                const filteredBooths = availableBoothsForEdit.filter(b =>
                                    b.number.toString().includes(boothSearch) ||
                                    (b.name && b.name.toLowerCase().includes(boothSearch.toLowerCase())) ||
                                    (b.villageNameHi && b.villageNameHi.toLowerCase().includes(boothSearch.toLowerCase()))
                                );
                                return (
                                    <div style={{
                                        background: 'linear-gradient(150deg, #F0FDF4 0%, #DCFCE7 100%)',
                                        padding: '16px',
                                        borderRadius: '16px',
                                        border: '1.5px solid #BBF7D0',
                                        boxShadow: 'inset 0 1px 2px #FFFFFF',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <label style={{ ...tactileLabelStyle, color: '#166534', marginBottom: 0 }}>🗳️ बूथ चुनें (एक से अधिक)</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button type="button" onClick={() => setEditData({ ...editData, boothIds: availableBoothsForEdit.map(b => b.id.toString()), boothId: availableBoothsForEdit[0]?.id.toString() || '' })} style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', background: '#FFFFFF', border: '1px solid #BBF7D0', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>सभी चुनें</button>
                                                <button type="button" onClick={() => setEditData({ ...editData, boothIds: [], boothId: '' })} style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800', background: '#FFFFFF', border: '1px solid #FECDD3', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>हटाएं</button>
                                            </div>
                                        </div>

                                        {/* Sticky Search Bar */}
                                        <div style={{ position: 'relative', marginBottom: '8px' }}>
                                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type="text"
                                                placeholder="🔍 बूथ नंबर, नाम या गांव से खोजें..."
                                                value={boothSearch}
                                                onChange={e => setBoothSearch(e.target.value)}
                                                style={{ ...tactileInputStyle, background: '#FFFFFF', padding: '9px 12px 9px 36px', fontSize: '12.5px' }}
                                            />
                                        </div>

                                        <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1.5px solid rgba(207, 214, 196, 0.6)', borderRadius: '12px', padding: '8px', background: '#FFFFFF' }}>
                                            {!boothSearch.trim() && editData.boothIds.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px', fontWeight: '750' }}>
                                                    🔍 बूथ खोजने के लिए ऊपर नंबर, नाम या गांव लिखें...
                                                </div>
                                            ) : (!boothSearch.trim() ? (
                                                /* Show only already selected booths when search is empty */
                                                <>
                                                    <div style={{ padding: '4px 8px 8px', fontSize: '11px', fontWeight: '800', color: '#166534' }}>
                                                        चयनित बूथ ({editData.boothIds.length}):
                                                    </div>
                                                    {availableBoothsForEdit.filter((b: any) => editData.boothIds.includes(b.id.toString())).map((b: any) => (
                                                        <label key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: '#EFF6FF', marginBottom: '4px', border: '1px solid #BFDBFE' }}>
                                                            <input
                                                                type="checkbox"
                                                                value={b.id}
                                                                checked={true}
                                                                onChange={() => {
                                                                    const newIds = editData.boothIds.filter(id => id !== b.id.toString());
                                                                    setEditData({ ...editData, boothIds: newIds, boothId: newIds[0] || '' });
                                                                }}
                                                                style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563EB' }}
                                                            />
                                                            <div>
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>बूथ {b.number}: {b.name || 'N/A'}</span>
                                                                {b.villageNameHi && <span style={{ fontSize: '11.5px', color: '#64748B', marginLeft: '6px' }}>({b.villageNameHi})</span>}
                                                            </div>
                                                        </label>
                                                    ))}
                                                    <div style={{ padding: '10px', textAlign: 'center', color: '#94A3B8', fontSize: '11.5px', fontWeight: '700', borderTop: '1px dashed #E2E8F0', marginTop: '6px' }}>
                                                        अन्य बूथ जोड़ने के लिए ऊपर सर्च बार में लिखें
                                                    </div>
                                                </>
                                            ) : filteredBooths.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>कोई बूथ नहीं मिला</div>
                                            ) : (
                                                filteredBooths.map((b: any) => {
                                                    const isChecked = editData.boothIds.includes(b.id.toString());
                                                    return (
                                                        <label key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: isChecked ? '#EFF6FF' : 'transparent', marginBottom: '4px', border: isChecked ? '1px solid #BFDBFE' : '1px solid transparent' }}>
                                                            <input
                                                                type="checkbox"
                                                                value={b.id}
                                                                checked={isChecked}
                                                                onChange={e => {
                                                                    const newIds = e.target.checked
                                                                        ? [...editData.boothIds, b.id.toString()]
                                                                        : editData.boothIds.filter(id => id !== b.id.toString());
                                                                    const primaryBooth = newIds.length > 0 ? newIds[0] : '';
                                                                    setEditData({ ...editData, boothIds: newIds, boothId: primaryBooth });
                                                                }}
                                                                style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563EB' }}
                                                            />
                                                            <div>
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>बूथ {b.number}: {b.name || 'N/A'}</span>
                                                                {b.villageNameHi && <span style={{ fontSize: '11.5px', color: '#64748B', marginLeft: '6px' }}>({b.villageNameHi})</span>}
                                                            </div>
                                                        </label>
                                                    );
                                                })
                                            ))}
                                        </div>
                                        {editData.boothIds.length > 0 && (
                                            <div style={{ marginTop: '8px', padding: '8px 12px', background: '#FFFFFF', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#15803D', border: '1px solid #BBF7D0' }}>
                                                ✅ {editData.boothIds.length} बूथ चुने गए — प्राइमरी: बूथ #{availableBoothsForEdit.find((b: any) => b.id.toString() === editData.boothIds[0])?.number || '-'}
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Panna Pramukh: Single Booth in Edit Modal */}
                            {editData.type === 'PANNA_PRAMUKH' && (
                                <div style={{
                                    background: 'linear-gradient(150deg, #FFFBEB 0%, #FEF3C7 100%)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    border: '1.5px solid #FDE68A',
                                    boxShadow: 'inset 0 1px 2px #FFFFFF',
                                }}>
                                    <label style={{ ...tactileLabelStyle, color: '#92400E' }}>
                                        बूथ बदलें <span style={{ color: '#EF4444' }}>*</span>
                                    </label>
                                    <select
                                        value={editData.boothId}
                                        onChange={e => setEditData({ ...editData, boothId: e.target.value })}
                                        style={{ ...tactileInputStyle, background: '#FFFFFF', border: '1.5px solid #FCD34D' }}
                                    >
                                        <option value="">कोई बूथ नहीं</option>
                                        {availableBoothsForEdit.map((b: any) => (
                                            <option key={b.id} value={b.id}>
                                                बूथ {b.number}: {b.name || 'N/A'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Ground Worker (FIELD): Searchable Multi-Village in Edit Modal */}
                            {editData.type === 'FIELD' && (() => {
                                const filteredVillages = villages.filter(v =>
                                    v.name.toLowerCase().includes(villageSearch.toLowerCase())
                                );
                                return (
                                    <div style={{
                                        background: 'linear-gradient(150deg, #F0FDF4 0%, #DCFCE7 100%)',
                                        padding: '16px',
                                        borderRadius: '16px',
                                        border: '1.5px solid #A7F3D0',
                                        boxShadow: 'inset 0 1px 2px #FFFFFF',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <label style={{ ...tactileLabelStyle, color: '#065F46', marginBottom: 0 }}>🏡 गांव असाइन करें (एक से अधिक चुन सकते हैं)</label>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button type="button" onClick={() => setEditData({ ...editData, assignedVillages: villages.map(v => v.name) })} style={{ fontSize: '11px', color: '#047857', fontWeight: '800', background: '#FFFFFF', border: '1px solid #A7F3D0', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>सभी चुनें</button>
                                                <button type="button" onClick={() => setEditData({ ...editData, assignedVillages: [] })} style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800', background: '#FFFFFF', border: '1px solid #FECDD3', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer' }}>हटाएं</button>
                                            </div>
                                        </div>

                                        {/* Sticky Village Search Bar */}
                                        <div style={{ position: 'relative', marginBottom: '8px' }}>
                                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type="text"
                                                placeholder="🔍 गांव का नाम खोजें..."
                                                value={villageSearch}
                                                onChange={e => setVillageSearch(e.target.value)}
                                                style={{ ...tactileInputStyle, background: '#FFFFFF', padding: '9px 12px 9px 36px', fontSize: '12.5px' }}
                                            />
                                        </div>

                                        <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1.5px solid rgba(207, 214, 196, 0.6)', borderRadius: '12px', padding: '8px', background: '#FFFFFF' }}>
                                            {!villageSearch.trim() && editData.assignedVillages.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px', fontWeight: '750' }}>
                                                    🔍 गांव खोजने के लिए ऊपर नाम लिखें...
                                                </div>
                                            ) : (!villageSearch.trim() ? (
                                                /* Show only already selected villages when search is empty */
                                                <>
                                                    <div style={{ padding: '4px 8px 8px', fontSize: '11px', fontWeight: '800', color: '#065F46' }}>
                                                        चयनित गांव ({editData.assignedVillages.length}):
                                                    </div>
                                                    {villages.filter(v => editData.assignedVillages.includes(v.name)).map(v => (
                                                        <label key={v.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: '#ECFDF5', marginBottom: '4px', border: '1px solid #A7F3D0' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <input
                                                                    type="checkbox"
                                                                    value={v.name}
                                                                    checked={true}
                                                                    onChange={() => {
                                                                        const newVils = editData.assignedVillages.filter(name => name !== v.name);
                                                                        setEditData({ ...editData, assignedVillages: newVils });
                                                                    }}
                                                                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#059669' }}
                                                                />
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>{v.name}</span>
                                                            </div>
                                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#047857', background: '#D1FAE5', padding: '2px 8px', borderRadius: '6px' }}>
                                                                {v.voterCount.toLocaleString('hi-IN')} वोटर
                                                            </span>
                                                        </label>
                                                    ))}
                                                    <div style={{ padding: '10px', textAlign: 'center', color: '#94A3B8', fontSize: '11.5px', fontWeight: '700', borderTop: '1px dashed #E2E8F0', marginTop: '6px' }}>
                                                        अन्य गांव जोड़ने के लिए ऊपर सर्च बार में लिखें
                                                    </div>
                                                </>
                                            ) : filteredVillages.length === 0 ? (
                                                <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>कोई गांव नहीं मिला</div>
                                            ) : (
                                                filteredVillages.map(v => {
                                                    const isChecked = editData.assignedVillages.includes(v.name);
                                                    return (
                                                        <label key={v.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', background: isChecked ? '#ECFDF5' : 'transparent', marginBottom: '4px', border: isChecked ? '1px solid #A7F3D0' : '1px solid transparent' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                <input
                                                                    type="checkbox"
                                                                    value={v.name}
                                                                    checked={isChecked}
                                                                    onChange={e => {
                                                                        const newVils = e.target.checked
                                                                            ? [...editData.assignedVillages, v.name]
                                                                            : editData.assignedVillages.filter(name => name !== v.name);
                                                                        setEditData({ ...editData, assignedVillages: newVils });
                                                                    }}
                                                                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#059669' }}
                                                                />
                                                                <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>{v.name}</span>
                                                            </div>
                                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#047857', background: '#D1FAE5', padding: '2px 8px', borderRadius: '6px' }}>
                                                                {v.voterCount.toLocaleString('hi-IN')} वोटर
                                                            </span>
                                                        </label>
                                                    );
                                                })
                                            ))}
                                        </div>
                                        {editData.assignedVillages.length > 0 && (
                                            <div style={{ marginTop: '8px', padding: '8px 12px', background: '#FFFFFF', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#047857', border: '1px solid #A7F3D0' }}>
                                                ✅ {editData.assignedVillages.length} गांव चुने गए: {editData.assignedVillages.join(', ')}
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Buttons */}
                            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowEdit(null)}
                                    style={{
                                        flex: 1,
                                        padding: '13px',
                                        borderRadius: '14px',
                                        border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                        background: 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                        color: '#64748B',
                                        fontWeight: '800',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: '0 2px 6px rgba(90, 75, 60, 0.08)',
                                    }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="submit"
                                    style={{
                                        flex: 1,
                                        padding: '13px',
                                        borderRadius: '14px',
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                        color: 'white',
                                        fontWeight: '900',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
                                    }}
                                >
                                    अपडेट करें
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Voter List Modal (Jan-Sampark & Campaign Progress) */}
            {showVoterList && (() => {
                const total = viewingVoters.length;
                const contacted = viewingVoters.filter(v => {
                    const fb = v.feedbacks?.[0];
                    return (fb?.supportStatus && fb.supportStatus !== 'Neutral') || (v.supportStatus && v.supportStatus !== 'Neutral') || fb?.notes || v.notes || fb?.updatedByName || v.updatedByName;
                }).length;
                const supporters = viewingVoters.filter(v => {
                    const fb = v.feedbacks?.[0];
                    return (fb?.supportStatus === 'Support') || (v.supportStatus === 'Support');
                }).length;
                const pending = total - contacted;

                return (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                        <div className="card" style={{ background: 'white', width: '100%', maxWidth: '750px', borderRadius: '28px', overflow: 'hidden', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
                            {/* Modal Header */}
                            <div style={{ padding: '24px 32px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A' }}>पन्ना प्रमुख जनसंपर्क रिपोर्ट</h2>
                                    <p style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>{showVoterList.name} (बूथ #{showVoterList.booth?.number || '-'})</p>
                                </div>
                                <button onClick={() => setShowVoterList(null)} style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '50%', padding: '8px', cursor: 'pointer' }}><X size={20} /></button>
                            </div>

                            {/* Summary Bar */}
                            <div style={{ padding: '16px 32px', background: '#F1F5F9', borderBottom: '1px solid #E2E8F0', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', textAlign: 'center' }}>
                                <div style={{ background: 'white', padding: '10px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>कुल वोटर</div>
                                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A' }}>{total}</div>
                                </div>
                                <div style={{ background: 'white', padding: '10px', borderRadius: '12px', border: '1px solid #BBF7D0' }}>
                                    <div style={{ fontSize: '11px', color: '#15803D', fontWeight: '700' }}>संपर्क हुआ</div>
                                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#15803D' }}>{contacted}</div>
                                </div>
                                <div style={{ background: 'white', padding: '10px', borderRadius: '12px', border: '1px solid #BFDBFE' }}>
                                    <div style={{ fontSize: '11px', color: '#1D4ED8', fontWeight: '700' }}>समर्थक</div>
                                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#1D4ED8' }}>{supporters}</div>
                                </div>
                                <div style={{ background: 'white', padding: '10px', borderRadius: '12px', border: '1px solid #FED7AA' }}>
                                    <div style={{ fontSize: '11px', color: '#C2410C', fontWeight: '700' }}>संपर्क बाकी</div>
                                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#C2410C' }}>{pending}</div>
                                </div>
                            </div>

                            {/* Actions & Selection Bar for Unassigning */}
                            <div style={{ padding: '12px 24px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            checked={viewingVoters.length > 0 && selectedForUnassign.length === viewingVoters.length}
                                            onChange={e => {
                                                if (e.target.checked) {
                                                    setSelectedForUnassign(viewingVoters.map(v => v.id));
                                                } else {
                                                    setSelectedForUnassign([]);
                                                }
                                            }}
                                            style={{ width: '16px', height: '16px', accentColor: '#EF4444', cursor: 'pointer' }}
                                        />
                                        <span>सभी चुनें ({viewingVoters.length})</span>
                                    </label>
                                    {selectedForUnassign.length > 0 && (
                                        <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                            ({selectedForUnassign.length} चयनित)
                                        </span>
                                    )}
                                </div>

                                {selectedForUnassign.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => handleUnassignVoters(selectedForUnassign)}
                                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#FEE2E2', color: '#DC2626', border: '1px solid #FCA5A5', borderRadius: '10px', fontSize: '13px', fontWeight: '800', cursor: 'pointer' }}
                                    >
                                        <UserMinus size={16} />
                                        <span>{selectedForUnassign.length} वोटर हटाएं (Unassign)</span>
                                    </button>
                                )}
                            </div>

                            {/* Voters List */}
                            <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
                                {viewingVoters.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94A3B8' }}>
                                        <Users size={36} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                                        <p style={{ fontSize: '15px', fontWeight: '700' }}>इस पन्ना प्रमुख को कोई वोटर असाइन नहीं है।</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {viewingVoters.map((v: any) => {
                                            const fb = v.feedbacks?.[0];
                                            const isContacted = Boolean((fb?.supportStatus && fb.supportStatus !== 'Neutral') || (v.supportStatus && v.supportStatus !== 'Neutral') || fb?.notes || v.notes || fb?.updatedByName || v.updatedByName);
                                            const currentSupport = fb?.supportStatus || v.supportStatus || 'Neutral';
                                            const notes = fb?.notes || v.notes;
                                            const updater = fb?.updatedByName || v.updatedByName;
                                            const isChecked = selectedForUnassign.includes(v.id);

                                            return (
                                                <div key={v.id} style={{ padding: '16px', background: isChecked ? '#FEF2F2' : (isContacted ? '#F8FAFC' : '#FFFFFF'), borderRadius: '16px', border: isChecked ? '1px solid #FCA5A5' : (isContacted ? '1px solid #CBD5E1' : '1px solid #E2E8F0'), boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                                            <input
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                onChange={e => {
                                                                    if (e.target.checked) {
                                                                        setSelectedForUnassign(prev => [...prev, v.id]);
                                                                    } else {
                                                                        setSelectedForUnassign(prev => prev.filter(id => id !== v.id));
                                                                    }
                                                                }}
                                                                style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: '#EF4444', cursor: 'pointer' }}
                                                            />
                                                            <div>
                                                                <div style={{ fontWeight: '800', fontSize: '15px', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                    {v.name}
                                                                    {v.houseNumber && (
                                                                        <span style={{ fontSize: '11px', background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: '6px', fontWeight: '700' }}>
                                                                            🏠 मकान: {v.houseNumber}
                                                                        </span>
                                                                    )}
                                                                    {v.village && (
                                                                        <span style={{ fontSize: '11px', color: '#64748B' }}>
                                                                            📍 {v.village}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                                                    <span>{v.gender === 'M' ? 'पुरुष' : 'महिला'}, {v.age} वर्ष</span>
                                                                    {v.epic && <span>EPIC: <b>{v.epic}</b></span>}
                                                                    {v.mobile && <span>📞 <b>{v.mobile}</b></span>}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            {isContacted ? (
                                                                <span style={{ padding: '4px 10px', borderRadius: '20px', background: '#DCFCE7', color: '#15803D', fontSize: '11px', fontWeight: '800' }}>
                                                                    ✓ संपर्क संपन्न
                                                                </span>
                                                            ) : (
                                                                <span style={{ padding: '4px 10px', borderRadius: '20px', background: '#FEF3C7', color: '#B45309', fontSize: '11px', fontWeight: '800' }}>
                                                                    ⏳ संपर्क बाकी
                                                                </span>
                                                            )}

                                                            {currentSupport === 'Support' && (
                                                                <span style={{ padding: '4px 10px', borderRadius: '20px', background: '#DCFCE7', color: '#15803D', fontSize: '11px', fontWeight: '800' }}>
                                                                    🟢 समर्थक
                                                                </span>
                                                            )}
                                                            {currentSupport === 'Oppose' && (
                                                                <span style={{ padding: '4px 10px', borderRadius: '20px', background: '#FEE2E2', color: '#DC2626', fontSize: '11px', fontWeight: '800' }}>
                                                                    🔴 विरोधी
                                                                </span>
                                                            )}
                                                            {currentSupport === 'Neutral' && (
                                                                <span style={{ padding: '4px 10px', borderRadius: '20px', background: '#F1F5F9', color: '#64748B', fontSize: '11px', fontWeight: '700' }}>
                                                                    ⚪ न्यूट्रल
                                                                </span>
                                                            )}

                                                            <button
                                                                type="button"
                                                                title="इस पन्ना प्रमुख से वोटर हटाएं"
                                                                onClick={() => handleUnassignVoters([v.id])}
                                                                style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '700', marginLeft: '4px' }}
                                                            >
                                                                <UserMinus size={14} />
                                                                <span>हटाएं</span>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {(notes || updater) && (
                                                        <div style={{ marginTop: '10px', padding: '8px 12px', background: '#F1F5F9', borderRadius: '10px', fontSize: '12px', color: '#334155', borderLeft: '3px solid #2563EB' }}>
                                                            {notes && <div><b>📝 अपडेट / नोट:</b> {notes}</div>}
                                                            {updater && <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>👤 दर्जकर्ता: {updater}</div>}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Voter Assignment Modal */}
            {showAssignVoters && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="card" style={{ background: 'white', width: '100%', maxWidth: '600px', padding: '32px', borderRadius: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <div>
                                <h2 style={{ fontSize: '20px', fontWeight: '900' }}>परिवारवार वोटर असाइनमेंट</h2>
                                <p style={{ fontSize: '13px', color: '#64748B' }}>{showAssignVoters.name} (बूथ {showAssignVoters.booth.number})</p>
                            </div>
                            <button onClick={() => setShowAssignVoters(null)} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px' }}><X size={20} /></button>
                        </div>

                        {/* Quick Preference Buttons */}
                        <div style={{ marginBottom: '24px', padding: '16px', background: '#F0FDF4', borderRadius: '16px', border: '1px solid #BBF7D0' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#166534', marginBottom: '12px' }}>मकान क्रम से परिवार असाइन करें (Family-Atomic Assignment)</label>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button onClick={() => handleAutoAssign(50)} style={{ flex: 1, padding: '12px', background: 'white', border: '1px solid #86EFAC', borderRadius: '12px', color: '#15803D', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <Zap size={16} /> ~50 वोटर (मकानवार)
                                </button>
                                <button onClick={() => handleAutoAssign(100)} style={{ flex: 1, padding: '12px', background: 'white', border: '1px solid #86EFAC', borderRadius: '12px', color: '#15803D', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <Zap size={16} /> ~100 वोटर (मकानवार)
                                </button>
                            </div>
                            <p style={{ fontSize: '11px', color: '#475569', marginTop: '10px', lineHeight: '1.5' }}>
                                💡 <b>नियम:</b> एड्रेस/मकान संख्या के क्रम में पूरे-पूरे परिवार असाइन होंगे ताकि किसी भी परिवार के सदस्य अलग-अलग पन्ना प्रमुखों में न बंटें (उदा. 92 के बाद अगला मकान 8 सदस्यों का होने पर कुल 100 मतदाता पूरे परिवार सहित असाइन होंगे)।
                            </p>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '14px', fontWeight: '800', marginBottom: '8px' }}>मैनुअल चयन ({selectedVoterIds.length} सिलेक्टेड)</label>
                            <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px' }}>
                                {availableVoters.map(v => (
                                    <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px', borderBottom: '1px solid #F1F5F9' }}>
                                        <input
                                            type="checkbox"
                                            checked={selectedVoterIds.includes(v.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) setSelectedVoterIds([...selectedVoterIds, v.id]);
                                                else setSelectedVoterIds(selectedVoterIds.filter(id => id !== v.id));
                                            }}
                                        />
                                        <div style={{ fontSize: '13px' }}>
                                            <div style={{ fontWeight: '700' }}>{v.name} {v.houseNumber ? <span style={{ color: '#2563EB', fontSize: '11px', fontWeight: '800' }}>(मकान: {v.houseNumber})</span> : ''}</div>
                                            <div style={{ fontSize: '11px', color: '#64748B' }}>{v.gender === 'M' ? 'पुरुष' : 'महिला'}, {v.age} वर्ष | EPIC: {v.epic || 'N/A'}</div>
                                        </div>
                                    </div>
                                ))}
                                {availableVoters.length === 0 && <div style={{ textAlign: 'center', padding: '20px', color: '#94A3B8' }}>कोई अनअसाइन वोटर नहीं मिला।</div>}
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
                            <button onClick={() => setShowAssignVoters(null)} style={{ flex: 1, padding: '14px', border: '1px solid #E2E8F0', borderRadius: '12px' }}>कैंसिल</button>
                            <button onClick={handleAssignSubmit} disabled={selectedVoterIds.length === 0} style={{ flex: 1, padding: '14px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '900', opacity: selectedVoterIds.length === 0 ? 0.5 : 1 }}>चयनित सेव करें</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Password Reset Modal */}
            {showPasswordReset && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '20px' }}>
                    <div className="card" style={{ background: 'white', width: '100%', maxWidth: '450px', padding: '32px', borderRadius: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: '900' }}>पासवर्ड रीसेट करें</h2>
                            <button onClick={() => { setShowPasswordReset(null); setNewPassword(''); }} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px' }}><X size={20} /></button>
                        </div>
                        <p style={{ marginBottom: '16px', fontSize: '14px', color: '#64748B' }}>वालंटियर: <span style={{ fontWeight: '800', color: '#1E293B' }}>{showPasswordReset.name}</span></p>
                        <form onSubmit={handlePasswordUpdate}>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: '800', marginBottom: '8px' }}>नया पासवर्ड</label>
                                <div style={{ position: 'relative' }}>
                                    <Key size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                    <input
                                        required
                                        type="text"
                                        placeholder="नया पासवर्ड लिखें"
                                        value={newPassword}
                                        onChange={e => setNewPassword(e.target.value)}
                                        style={{ width: '100%', padding: '14px 14px 14px 44px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '15px' }}
                                    />
                                </div>
                                <div style={{ marginTop: '8px', fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                                    नियम: कम से कम 6 अक्षर, 1 बड़ा अक्षर, 1 चिन्ह, 1 अंक
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button type="button" onClick={() => { setShowPasswordReset(null); setNewPassword(''); }} style={{ flex: 1, padding: '14px', border: '1px solid #E2E8F0', borderRadius: '12px', fontWeight: '700' }}>कैंसिल</button>
                                <button type="submit" style={{ flex: 1, padding: '14px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '900' }}>अपडेट करें</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
