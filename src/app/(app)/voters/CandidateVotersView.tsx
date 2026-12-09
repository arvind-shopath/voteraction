/**
 * 🛡️ [PROTECTED] CANDIDATE VIEW - VOTER LIST
 * ⚠️ DO NOT MODIFY THIS FILE WITHOUT EXPLICIT USER CONSENT.
 * This is a stable, premium component isolated for Candidate/Manager roles.
 */
'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useSearchParams } from 'next/navigation';
import {
    Search, Filter, Users, MapPin, Phone, Edit2, Eye, User, Home,
    ChevronDown, ChevronUp, X, Loader2, Share2, Activity, Star,
    Printer, UserPlus, CheckCircle, Building2, Sparkles, Layers,
    Network, Calendar, Vote, ThumbsUp, SlidersHorizontal, FileSpreadsheet,
    History, Clock, Check, AlertCircle, CloudDownload, RefreshCw,
    WifiOff, Save, Trash2, UserMinus, PhoneCall, Tag, Plane, Award,
    Accessibility, MessageCircle, Crown, Cake, Heart, Car
} from 'lucide-react';
import { getVoters, getFilterOptions, getAllVotersForExport, updateVoterFeedback, updateVoter, updateFamilySupport, getVoterWithFamily, createVoter, verifyVoter, deleteVoter, getVoterEditRequests, approveVoterEditRequest, rejectVoterEditRequest, addToFamily, removeFromFamily, separateFromFamily, searchVotersForFamily, requestEciDeletion, setHeadOfFamily, getVoterAuditHistory } from '@/app/actions/voters';
import * as XLSX from 'xlsx';
import { useView } from '@/context/ViewContext';
import { getWorkerBooth } from '@/app/actions/worker';
import { saveVotersLocally, getLocalVoters, updateLocalVoter, deleteLocalVoter, searchLocalVoters, queryLocalVoters } from '@/lib/voter-store';
import { SearchableSelect } from '@/components/SearchableSelect';
import { ClayFilterCard } from '@/components/voters/ClayFilterCard';
import HouseholdsTabView from '@/components/voters/HouseholdsTabView';
import MapTabView from '@/components/voters/MapTabView';
import { SupportStatusModal, getSupportBadgeInfo, DEFAULT_OPPOSITION_PARTIES } from '@/components/voters/SupportStatusModal';
import { recordVoterDirectVisit, resetVoterVisit } from '@/app/actions/households';
import VoterSlipModal from '@/components/voters/VoterSlipModal';
import CallFeedbackModal from '@/components/voters/CallFeedbackModal';
import VoterTaggingModal from '@/components/voters/VoterTaggingModal';
import { generateWhatsAppVoterSlipText, getWhatsAppShareUrl } from '@/lib/whatsapp-slip';
import { isFeatureEnabled } from '@/lib/features';
import VoterSwipeCardStack from '@/components/voters/VoterSwipeCardStack';
import SwipeableVoterCard from '@/components/voters/SwipeableVoterCard';
import FamilySupportConfirmModal from '@/components/voters/FamilySupportConfirmModal';

// --- STYLES & SUB-COMPONENTS (HOISTED) ---
// ... (omitting repeated styles for brevity if needed, but tool needs exact match or full block)

const glassButtonStyle = {
    padding: '10px 20px',
    background: 'rgba(255,255,255,0.15)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '12px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    backdropFilter: 'blur(4px)'
};

const inputStyle = {
    width: '100%',
    padding: '14px 34px 14px 16px',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    fontSize: '14px',
    fontWeight: '500',
    color: '#334155',
    appearance: 'none' as const,
    background: '#F8FAFC',
    cursor: 'pointer'
};

const pillStyle = {
    padding: '8px 16px',
    borderRadius: '50px',
    fontSize: '13px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.2s'
};

const badgeStyle = (color: string) => ({
    fontSize: '10px',
    background: color,
    color: 'white',
    padding: '2px 6px',
    borderRadius: '4px',
    marginLeft: '6px',
    fontWeight: '700'
});

const FilterChip = ({ label, color, icon }: any) => (
    <div style={{
        display: 'flex', alignItems: 'center', gap: '6px',
        padding: '6px 12px',
        background: 'rgba(255,255,255,0.15)',
        backdropFilter: 'blur(4px)',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: '600',
        border: '1px solid rgba(255,255,255,0.1)'
    }}>
        {icon && <span>{icon}</span>}
        {color && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }}></div>}
        {label}
    </div>
);

const StyledSelect = ({ children, ...props }: any) => (
    <div style={{ position: 'relative' }}>
        <select {...props} style={inputStyle}>
            {children}
        </select>
        <ChevronDown size={14} style={{ position: 'absolute', right: '14px', top: '18px', pointerEvents: 'none', color: '#64748B' }} />
    </div>
);

const ToggleCheck = ({ label, checked, onChange, name, icon }: any) => (
    <label style={{
        ...pillStyle,
        background: checked ? '#EEF2FF' : 'white',
        border: checked ? '1px solid #4338CA' : '1px solid #E2E8F0',
        color: checked ? '#4338CA' : '#64748B',
        cursor: 'pointer'
    }}>
        <input type="checkbox" name={name} checked={checked} onChange={onChange} style={{ display: 'none' }} />
        <span style={{ marginRight: '6px' }}>{icon}</span> {label}
    </label>
);

const CASTE_OPTIONS: any = {
    'सामान्य (General)': ['ब्राह्मण', 'ठाकुर (राजपूत)', 'बनिया', 'लाला (कायस्थ)', 'त्यागी', 'भूमिहार', 'अन्य'],
    'ओबीसी (OBC)': ['यादव', 'कुर्मी', 'कुशवाहा', 'मौर्य', 'लोध', 'जाट', 'गुज्जर', 'सैनी', 'विश्वकर्मा', 'प्रजापति', 'प्रजापति/कुम्हार', 'अन्य'],
    'ईबीसी (EBC)': ['बिंद', 'निषाद', 'मल्लाह', 'कश्यप', 'नाई', 'तेली', 'पाल/गड़ेरिया', 'अन्य'],
    'एससी (SC)': ['जाटव', 'पासी', 'धोबी', 'कोरी', 'वाल्मीकि', 'अन्य'],
    'एसटी (ST)': ['गोंद', 'खरवार', 'सहारिया', 'अन्य'],
    'अल्पसंख्यक (Minority)': ['मुस्लिम', 'ईसाई', 'सिख', 'बौद्ध', 'जैन', 'पारसी', 'अन्य']
};

export const getCategoryKey = (cat?: string | null, casteVal?: string | null) => {
    if (cat) {
        const cUpper = String(cat).trim().toUpperCase();
        if (cUpper === 'OBC' || cat === 'ओबीसी' || cUpper.includes('OBC') || cat.includes('ओबीसी')) return 'ओबीसी (OBC)';
        if (cUpper === 'EBC' || cat === 'ईबीसी' || cUpper.includes('EBC') || cat.includes('ईबीसी')) return 'ईबीसी (EBC)';
        if (cUpper === 'SC' || cat === 'एससी' || cUpper.includes('SC') || cat.includes('एससी')) return 'एससी (SC)';
        if (cUpper === 'ST' || cat === 'एसटी' || cUpper.includes('ST') || cat.includes('एसटी')) return 'एसटी (ST)';
        if (cUpper === 'GENERAL' || cUpper === 'GEN' || cat === 'सामान्य' || cUpper.includes('GEN') || cat.includes('सामान्य')) return 'सामान्य (General)';
        if (cUpper === 'MINORITY' || cUpper === 'MUSLIM' || cat === 'अल्पसंख्यक' || cat === 'मुस्लिम' || cUpper.includes('MINORITY') || cUpper.includes('MUSLIM') || cat.includes('अल्पसंख्यक') || cat.includes('मुस्लिम')) return 'अल्पसंख्यक (Minority)';
    }
    if (casteVal) {
        const cVal = String(casteVal).trim().toLowerCase();
        for (const [key, list] of Object.entries(CASTE_OPTIONS)) {
            if ((list as string[]).some(item => item.toLowerCase() === cVal || cVal.includes(item.toLowerCase()) || item.toLowerCase().includes(cVal))) {
                return key;
            }
        }
    }
    return '';
};

export const formatVoterForEdit = (v: any) => {
    const catKey = getCategoryKey(v.casteCategory, v.caste);
    const dbCat = catKey.includes('OBC') ? 'OBC' : catKey.includes('SC') ? 'SC' : catKey.includes('ST') ? 'ST' : catKey.includes('Muslim') ? 'Muslim' : catKey.includes('General') ? 'General' : (v.casteCategory || '');
    return {
        ...v,
        casteCategoryKey: catKey,
        casteCategory: dbCat,
        caste: v.caste || '',
        subCaste: v.subCaste || ''
    };
};

const InfoBox = ({ label, value }: any) => {
    const isBlank = !value || value === 'N/A' || String(value).trim() === '' || value === 'null' || value === 'undefined';
    return (
        <div style={{
            background: isBlank ? '#FFFBEB' : '#F8FAFC',
            padding: '12px 14px',
            borderRadius: '12px',
            border: isBlank ? '1.5px dashed #F59E0B' : '1px solid #E2E8F0',
            transition: 'all 0.2s'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <div style={{ fontSize: '11px', color: isBlank ? '#B45309' : '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>{label}</div>
                {isBlank && (
                    <span style={{ fontSize: '10px', background: '#FEF3C7', color: '#B45309', padding: '2px 6px', borderRadius: '6px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '3px' }}>
                        ⚠️ रिक्त (Blank)
                    </span>
                )}
            </div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: isBlank ? '#D97706' : '#0F172A' }}>
                {isBlank ? '— (जानकारी उपलब्ध नहीं)' : value}
            </div>
        </div>
    );
};

const getEditFieldStyle = (val: any) => {
    const isBlank = !val || String(val).trim() === '';
    return {
        width: '100%',
        padding: '10px 14px',
        borderRadius: '12px',
        fontSize: '13.5px',
        fontWeight: '500',
        appearance: 'none' as const,
        background: isBlank ? 'rgba(245, 158, 11, 0.08)' : '#0F172A',
        border: isBlank ? '1.5px dashed #F59E0B' : '1px solid #334155',
        color: isBlank ? '#FBBF24' : '#F8FAFC',
        transition: 'all 0.2s',
        outline: 'none'
    };
};


/**
 * 🧡 CANDIDATE VIEW - VOTER LIST
 */
export default function CandidateVotersView() {
    const { data: session }: any = useSession();
    const userAsmId = session?.user?.assemblyId;
    let initialAssemblyId: number | undefined = userAsmId ? Number(userAsmId) : undefined;
    if (!initialAssemblyId && typeof window !== 'undefined') {
        try {
            const cached = localStorage.getItem('va_cached_session');
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed?.user?.assemblyId) initialAssemblyId = Number(parsed.user.assemblyId);
            }
        } catch (e) {}
    }
    const [assemblyId, setAssemblyId] = useState<number | undefined>(initialAssemblyId);

    useEffect(() => {
        if (session?.user?.assemblyId) {
            setAssemblyId(Number(session.user.assemblyId));
        } else if (!assemblyId && typeof window !== 'undefined') {
            try {
                const cached = localStorage.getItem('va_cached_session');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (parsed?.user?.assemblyId) setAssemblyId(Number(parsed.user.assemblyId));
                }
            } catch (e) {}
        }
    }, [session, assemblyId]);

    const { effectiveRole, effectiveWorkerType } = useView();
    const role = effectiveRole || (session?.user as any)?.role;
    const workerType = effectiveWorkerType || (session?.user as any)?.workerType;
    const isBoothManager = workerType === 'BOOTH_MANAGER';
    const [assignedBooth, setAssignedBooth] = useState<any>(null);

    const [lang, setLang] = useState('hi');

    useEffect(() => {
        const savedLang = localStorage.getItem('app_lang');
        if (savedLang) setLang(savedLang);
    }, []);

    const t = {
        title: lang === 'hi' ? 'मतदाता सूची' : 'Voter List',
        totalVoters: lang === 'hi' ? 'कुल मतदाता' : 'Total Voters',
        searchPlaceholder: lang === 'hi' ? 'खोजें (नाम, फोन, EPIC, मकान नं, गाँव/मोहल्ला, पता)...' : 'Search (Name, Phone, EPIC, House No, Village, Address)...',
        allBooths: lang === 'hi' ? 'सभी बूथ' : 'All Booths',
        allVillages: lang === 'hi' ? 'सभी गांव / वार्ड' : 'All Villages / Wards',
        allPanna: lang === 'hi' ? 'सभी पन्ना प्रमुख' : 'All Page Leads',
        allCaste: lang === 'hi' ? 'सभी जाति' : 'All Castes',
        allFamily: lang === 'hi' ? 'सभी परिवार' : 'All Families',
        allAge: lang === 'hi' ? 'सभी आयु' : 'All Ages',
        allGender: lang === 'hi' ? 'सभी लिंग' : 'All Genders',
        allStatus: lang === 'hi' ? 'सभी स्थिति' : 'All Status',
        filters: lang === 'hi' ? 'फिल्टर' : 'Filters',
        print: lang === 'hi' ? 'प्रिंट' : 'Print',
        addVoter: lang === 'hi' ? '+ वोटर' : '+ Voter',
        approvals: lang === 'hi' ? 'अनुमोदन' : 'Approvals',
        syncing: lang === 'hi' ? 'सिंक हो रहा है...' : 'Syncing...',
        male: lang === 'hi' ? 'पुरुष' : 'Male',
        female: lang === 'hi' ? 'महिला' : 'Female',
        other: lang === 'hi' ? 'अन्य' : 'Other',
        favor: lang === 'hi' ? 'पक्ष' : 'Favor',
        neutral: lang === 'hi' ? 'न्यूट्रल' : 'Neutral',
        anti: lang === 'hi' ? 'विपक्ष' : 'Against',
        head: lang === 'hi' ? 'मुखिया' : 'Head',
        pwd: lang === 'hi' ? 'दिव्यांग' : 'PwD',
        vip: lang === 'hi' ? 'वीआईपी' : 'VIP',
        voted: lang === 'hi' ? 'वोट दिया' : 'Voted',
        results: lang === 'hi' ? 'परिणाम' : 'Results',
        next: lang === 'hi' ? 'अगला' : 'Next',
        prev: lang === 'hi' ? 'पिछला' : 'Prev'
    };

    const rawFeatures = (session?.user as any)?.enabledFeatures;
    const canDirectCall = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'direct_calling');
    const canWhatsAppSlip = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'whatsapp_slip');
    const canHouseholds = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'households');
    const canMapView = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'map_view');

    const searchParams = useSearchParams();
    const urlTab = searchParams.get('tab');

    const [voters, setVoters] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const fetchIdRef = useRef(0); // stale-result guard: tracks the latest fetch invocation
    const [activeTab, setActiveTab] = useState<'voters' | 'households' | 'map' | 'swipe'>(
        urlTab === 'map' ? 'map' : (urlTab === 'households' ? 'households' : (urlTab === 'swipe' ? 'swipe' : 'voters'))
    );

    useEffect(() => {
        if (urlTab === 'map') {
            setActiveTab('map');
        } else if (urlTab === 'households') {
            setActiveTab('households');
        } else if (urlTab === 'swipe') {
            setActiveTab('swipe');
        } else if (urlTab === 'voters') {
            setActiveTab('voters');
        }
    }, [urlTab]);
    const [householdTotalCount, setHouseholdTotalCount] = useState<number>(0);
    const [mapPointsCount, setMapPointsCount] = useState<number>(0);
    const [isFilterExpanded, setIsFilterExpanded] = useState(false);
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    const [viewVoter, setViewVoter] = useState<any | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState<any>({});
    const [customCasteInput, setCustomCasteInput] = useState('');
    const [isCustomCaste, setIsCustomCaste] = useState(false);
    const [dynamicCasteOptions, setDynamicCasteOptions] = useState<Record<string, string[]>>(() => {
        try {
            if (typeof window !== 'undefined') {
                const saved = localStorage.getItem('va_system_custom_castes');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    const merged: Record<string, string[]> = {};
                    for (const [k, v] of Object.entries(CASTE_OPTIONS)) {
                        merged[k] = [...(v as string[])];
                    }
                    for (const [cat, list] of Object.entries(parsed)) {
                        if (merged[cat]) {
                            const existing = new Set(merged[cat]);
                            (list as string[]).forEach(c => {
                                if (!existing.has(c)) {
                                    const otherIdx = merged[cat].indexOf('अन्य');
                                    if (otherIdx !== -1) {
                                        merged[cat].splice(otherIdx, 0, c);
                                    } else {
                                        merged[cat].push(c);
                                    }
                                }
                            });
                        }
                    }
                    return merged;
                }
            }
        } catch (e) {}
        return CASTE_OPTIONS;
    });

    const saveNewCustomCaste = (categoryKey: string, newCaste: string) => {
        const trimmed = newCaste.trim();
        if (!trimmed || trimmed === 'अन्य') return;

        setDynamicCasteOptions(prev => {
            const catList = prev[categoryKey] ? [...prev[categoryKey]] : ['अन्य'];
            if (!catList.includes(trimmed)) {
                const otherIdx = catList.indexOf('अन्य');
                if (otherIdx !== -1) {
                    catList.splice(otherIdx, 0, trimmed);
                } else {
                    catList.push(trimmed);
                }
            }
            const updated = { ...prev, [categoryKey]: catList };
            try {
                if (typeof window !== 'undefined') {
                    const existingSaved = JSON.parse(localStorage.getItem('va_system_custom_castes') || '{}');
                    const catSaved = existingSaved[categoryKey] || [];
                    if (!catSaved.includes(trimmed)) catSaved.push(trimmed);
                    existingSaved[categoryKey] = catSaved;
                    localStorage.setItem('va_system_custom_castes', JSON.stringify(existingSaved));
                }
            } catch (e) {}
            return updated;
        });
    };

    const [activeVoterModalTab, setActiveVoterModalTab] = useState<'personal' | 'family' | 'tags_ops'>('personal');

    const openVoterEditModal = (v: any) => {
        const formatted = formatVoterForEdit(v);
        setViewVoter({ ...v, family: [] });
        setIsEditing(true);
        setEditData(formatted);
        const currentList = dynamicCasteOptions[formatted.casteCategoryKey] || CASTE_OPTIONS[formatted.casteCategoryKey] || [];
        if (formatted.caste && !currentList.includes(formatted.caste) && formatted.caste !== 'अन्य') {
            setIsCustomCaste(true);
            setCustomCasteInput(formatted.caste);
        } else if (formatted.caste === 'अन्य') {
            setIsCustomCaste(true);
            setCustomCasteInput('');
        } else {
            setIsCustomCaste(false);
            setCustomCasteInput('');
        }
        setActiveVoterModalTab('personal');
        setIsLoadingFamily(true);
        getVoterWithFamily(v.id).then(fullData => {
            if (fullData) {
                const fullFormatted = formatVoterForEdit(fullData);
                setViewVoter(fullData);
                setEditData(fullFormatted);
                const curL = dynamicCasteOptions[fullFormatted.casteCategoryKey] || CASTE_OPTIONS[fullFormatted.casteCategoryKey] || [];
                if (fullFormatted.caste && !curL.includes(fullFormatted.caste) && fullFormatted.caste !== 'अन्य') {
                    setIsCustomCaste(true);
                    setCustomCasteInput(fullFormatted.caste);
                }
            }
            setIsLoadingFamily(false);
        });
    };

    const [familySearch, setFamilySearch] = useState('');
    const [familyResults, setFamilyResults] = useState<any[]>([]);
    const [isLoadingFamily, setIsLoadingFamily] = useState(false);
    const [slipModalVoter, setSlipModalVoter] = useState<any>(null);
    const [familyPromptModal, setFamilyPromptModal] = useState<{ voter: any; status: 'Support' | 'Oppose' | string; } | null>(null);

    const handleApplyToFamily = async (voter: any, status: string) => {
        try {
            const res = await updateFamilySupport({
                voterId: voter.id,
                houseNumber: voter.houseNumber,
                village: voter.village,
                assemblyId: voter.assemblyId || assemblyId,
                familyId: voter.familyId,
                supportStatus: status
            });
            if (res?.success && res.memberIds) {
                const memberIdSet = new Set(res.memberIds);
                setVoters(prev => prev.map(p => memberIdSet.has(p.id) ? { ...p, supportStatus: status } : p));
                for (const mId of res.memberIds) {
                    await updateLocalVoter(mId, { supportStatus: status });
                }
            }
        } catch (err) {
            console.error('Failed to update family support:', err);
        }
    };

    const handleApplyToHeadOnly = async (voter: any, status: string) => {
        try {
            await updateLocalVoter(voter.id, { supportStatus: status });
            setVoters(prev => prev.map(p => p.id === voter.id ? { ...p, supportStatus: status } : p));
            await updateVoterFeedback(voter.id, { supportStatus: status });
        } catch (err) {
            console.error('Failed to update head support:', err);
        }
    };

    const handleVoterSwipe = (swiped: any, targetStatus: 'Support' | 'Oppose') => {
        if (swiped.isHead) {
            setFamilyPromptModal({ voter: swiped, status: targetStatus });
        } else {
            handleApplyToHeadOnly(swiped, targetStatus);
        }
    };

    // Add Voter State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [addVoterCardType, setAddVoterCardType] = useState<'HAS_CARD' | 'MAKE_CARD'>('HAS_CARD');
    const [newVoter, setNewVoter] = useState<any>({
        name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
        mobile: '', epic: '', village: '', boothNumber: '', houseNumber: '', address: '',
        supportStatus: 'Neutral', caste: '', subCaste: ''
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isOfflineMode, setIsOfflineMode] = useState(false);

    // ECI Deletion Modal State
    const [deleteEciModalVoter, setDeleteEciModalVoter] = useState<any | null>(null);
    const [deleteReason, setDeleteReason] = useState('मृत्यु (Deceased)');
    const [deleteNotes, setDeleteNotes] = useState('');
    const [isSubmittingEciDelete, setIsSubmittingEciDelete] = useState(false);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (viewVoter || isAddModalOpen || deleteEciModalVoter || familyPromptModal) {
            document.body.classList.add('has-modal-open');
        } else {
            document.body.classList.remove('has-modal-open');
        }
        return () => {
            document.body.classList.remove('has-modal-open');
        };
    }, [viewVoter, isAddModalOpen, deleteEciModalVoter, familyPromptModal]);

    // Voter Change History / Audit Trail State (For Candidate: Worker changes only)
    const [voterHistoryLogs, setVoterHistoryLogs] = useState<any[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    useEffect(() => {
        if (viewVoter?.id) {
            setIsLoadingHistory(true);
            getVoterAuditHistory(viewVoter.id)
                .then(res => {
                    if (res?.success) {
                        setVoterHistoryLogs(res.logs || []);
                    } else {
                        setVoterHistoryLogs([]);
                    }
                })
                .catch(() => setVoterHistoryLogs([]))
                .finally(() => setIsLoadingHistory(false));
        } else {
            setVoterHistoryLogs([]);
        }
    }, [viewVoter?.id]);

    useEffect(() => {
        if (isBoothManager && session?.user?.boothNumber) {
            setNewVoter(prev => ({ ...prev, boothNumber: session.user.boothNumber.toString() }));
        }
    }, [isBoothManager, session]);

    // Approvals State
    const [isApprovalsModalOpen, setIsApprovalsModalOpen] = useState(false);
    const [approvalTab, setApprovalTab] = useState<'NEW' | 'EDIT'>('NEW');
    const [pendingNewVoters, setPendingNewVoters] = useState<any[]>([]);
    const [editRequests, setEditRequests] = useState<any[]>([]);
    const [isLoadingApprovals, setIsLoadingApprovals] = useState(false);

    const fetchApprovals = async () => {
        setIsLoadingApprovals(true);
        try {
            if (assemblyId) {
                // 1. Pending New Voters
                const newVoters = await getVoters({ assemblyId, verificationStatus: 'PENDING', pageSize: 100 });
                setPendingNewVoters(newVoters.voters);

                // 2. Edit Requests
                const edits = await getVoterEditRequests(assemblyId);
                setEditRequests(edits);
            }
        } finally {
            setIsLoadingApprovals(false);
        }
    };

    const handleVerifyNewVoter = async (id: number) => {
        if (!confirm('क्या आप इस वोटर को Confirm करना चाहते हैं?')) return;
        await verifyVoter(id);
        fetchApprovals();
        fetchVoters(); // Update main list
        // Background Sync: Trigger offline data update
        handleFullDownload();
    };

    const handleRejectNewVoter = async (id: number) => {
        if (!confirm('क्या आप इस वोटर को Reject करना चाहते हैं?')) return;
        await deleteVoter(id);
        fetchApprovals();
    };

    const handleApproveEdit = async (id: number) => {
        if (!confirm('क्या आप इस बदलाव को Approve करना चाहते हैं?')) return;
        await approveVoterEditRequest(id);
        fetchApprovals();
        fetchVoters();
        // Background Sync: Trigger offline data update
        handleFullDownload();
    };

    const handleRejectEdit = async (reqId: number) => {
        if (!confirm('क्या आप इन बदलावों को Reject करना चाहते हैं?')) return;
        await rejectVoterEditRequest(reqId);
        fetchApprovals();
    };

    const handleSaveEdit = async () => {
        if (!viewVoter) return;
        setIsSaving(true);
        try {
            let finalEditData = { ...editData };
            if (customCasteInput.trim() && (editData.caste === 'अन्य' || !editData.caste || isCustomCaste)) {
                const newCaste = customCasteInput.trim();
                finalEditData.caste = newCaste;
                if (editData.casteCategoryKey) {
                    saveNewCustomCaste(editData.casteCategoryKey, newCaste);
                }
            }
            // Always update local IndexedDB first for instant 0ms latency
            await updateLocalVoter(viewVoter.id, finalEditData);
            setViewVoter({ ...viewVoter, ...finalEditData });
            setVoters(prev => prev.map(p => p.id === viewVoter.id ? { ...p, ...finalEditData } : p));

            // Try sending to server if online
            try {
                await updateVoter(viewVoter.id, finalEditData);
            } catch (netErr) {
                console.log("[OFFLINE EDIT] Server offline, queued locally in IndexedDB:", netErr);
            }

            alert('बदलाव सुरक्षित कर दिए गए हैं (लोकल व सिंक)।');
            fetchVoters();
            setIsEditing(false);
        } catch (error: any) {
            alert(error.message || 'Error saving changes');
        } finally {
            setIsSaving(false);
        }
    };

    const handleFamilySearch = async (query: string) => {
        setFamilySearch(query);
        if (query.length > 2 && assemblyId) {
            const results = await searchVotersForFamily(query, assemblyId);
            setFamilyResults(results);
        } else {
            setFamilyResults([]);
        }
    };

    const handleAddToFamilyAction = async (voterId: number) => {
        if (!viewVoter) return;
        try {
            await addToFamily(voterId, viewVoter.houseNumber, viewVoter.village, viewVoter.area);
            alert('परिवार में जोड़ा गया।');
            setFamilyResults([]);
            setFamilySearch('');
            // Refresh family
            const fullData = await getVoterWithFamily(viewVoter.id);
            if (fullData) setViewVoter(fullData);
        } catch (error) {
            alert('Error adding to family');
        }
    };

    // Separation Modal State
    const [separateModalVoter, setSeparateModalVoter] = useState<any>(null);
    const [separateReason, setSeparateReason] = useState('पारिवारिक बंटवारा / अलग मकान (Family Division)');
    const [separateNewHouse, setSeparateNewHouse] = useState('');
    const [separateNotes, setSeparateNotes] = useState('');
    const [isSeparating, setIsSeparating] = useState(false);

    const handleOpenSeparateModal = (member: any) => {
        setSeparateModalVoter(member);
        setSeparateReason('पारिवारिक बंटवारा / अलग मकान (Family Division)');
        setSeparateNewHouse(member.houseNumber ? `${member.houseNumber}/A` : '');
        setSeparateNotes('');
    };

    const handleConfirmSeparate = async () => {
        if (!separateModalVoter) return;
        setIsSeparating(true);
        try {
            const res = await separateFromFamily(
                separateModalVoter.id,
                separateReason,
                separateNewHouse,
                separateNotes
            );
            alert(res.message || 'सदस्य को नए परिवार में अलग कर दिया गया!');
            setSeparateModalVoter(null);
            if (viewVoter) {
                const fullData = await getVoterWithFamily(viewVoter.id);
                if (fullData) setViewVoter(fullData);
            }
            fetchVoters();
        } catch (e: any) {
            alert(e.message || 'त्रुटि हुई');
        } finally {
            setIsSeparating(false);
        }
    };

    const handleRemoveFromFamilyAction = async (member: any) => {
        handleOpenSeparateModal(member);
    };

    const [isRecordingVisit, setIsRecordingVisit] = useState(false);
    const [visitSuccessMsg, setVisitSuccessMsg] = useState<string | null>(null);

    const handleDirectVisitRecord = async (voter: any) => {
        if (!voter) return;
        setIsRecordingVisit(true);
        setVisitSuccessMsg(null);

        const performSave = async (lat?: number, lng?: number) => {
            try {
                const currentSupport = isEditing ? (editData.supportStatus || voter.supportStatus) : voter.supportStatus;
                const currentPartyId = isEditing ? (editData.votedPartyId !== undefined ? editData.votedPartyId : voter.votedPartyId) : voter.votedPartyId;
                const currentNotes = isEditing ? (editData.notes || voter.notes) : voter.notes;

                const res = await recordVoterDirectVisit({
                    voterId: voter.id,
                    householdId: voter.householdId || voter.household?.id,
                    latitude: lat,
                    longitude: lng,
                    supportStatus: currentSupport,
                    votedPartyId: currentPartyId,
                    notes: currentNotes
                });

                if (res.success) {
                    const msg = (lat && lng)
                        ? `✅ विजिट और फील्ड GPS लोकेशन (${lat.toFixed(4)}, ${lng.toFixed(4)}) सफलतापूर्वक दर्ज हो गई!`
                        : '✅ विजिट रिपोर्ट सफलतापूर्वक दर्ज हो गई!';
                    setVisitSuccessMsg(msg);

                    const updated = await getVoterWithFamily(voter.id);
                    if (updated) {
                        setViewVoter(updated);
                        setEditData(formatVoterForEdit(updated));
                    }
                    fetchVoters();
                } else {
                    alert(res.error || 'विजिट दर्ज करने में त्रुटि आई।');
                }
            } catch (err: any) {
                console.error(err);
                alert(err.message || 'विजिट दर्ज करने में समस्या आई।');
            } finally {
                setIsRecordingVisit(false);
            }
        };

        if (typeof window !== 'undefined' && navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    performSave(position.coords.latitude, position.coords.longitude);
                },
                (error) => {
                    console.warn("GPS error/denied:", error);
                    performSave();
                },
                { enableHighAccuracy: true, timeout: 10000 }
            );
        } else {
            performSave();
        }
    };

    const handleDirectVisitReset = async (voter: any) => {
        if (!voter) return;
        if (!confirm('क्या आप इस वोटर/घर की विजिट और फील्ड लोकेशन को रीसेट करना चाहते हैं?')) return;
        setIsRecordingVisit(true);
        setVisitSuccessMsg(null);
        try {
            const res = await resetVoterVisit(voter.id);
            if (res.success) {
                setVisitSuccessMsg('✅ विजिट व फील्ड लोकेशन सफलतापूर्वक रीसेट हो गई!');
                const updated = await getVoterWithFamily(voter.id);
                if (updated) {
                    setViewVoter(updated);
                    setEditData(formatVoterForEdit(updated));
                }
                fetchVoters();
            } else {
                alert(res.error || 'रीसेट करने में त्रुटि आई।');
            }
        } catch (err: any) {
            alert(err.message || 'त्रुटि हुई।');
        } finally {
            setIsRecordingVisit(false);
        }
    };

    const handleSetHeadAction = async (voterId: number) => {
        try {
            await setHeadOfFamily(voterId);
            if (viewVoter) {
                const fullData = await getVoterWithFamily(viewVoter.id);
                if (fullData) setViewVoter(fullData);
            }
            fetchVoters();
            alert('परिवार का मुखिया सफलतापूर्वक अपडेट कर दिया गया!');
        } catch (error: any) {
            alert(error.message || 'मुखिया अपडेट करने में त्रुटि हुई');
        }
    };

    const handleShareWhatsAppSlip = (v: any) => {
        if (!v) return;
        const text = generateWhatsAppVoterSlipText({
            voterName: v.nameHi || v.name,
            serialNo: v.serialNo,
            boothNumber: v.boothNumber,
            boothName: v.booth?.name || v.village,
            village: v.village,
            epic: v.epic,
            mobile: v.mobile,
            candidateName: options.assembly?.candidateName || 'प्रत्याशी',
            partyName: options.assembly?.party,
            symbolName: options.assembly?.symbolName,
            candidateVoiceUrl: options.assembly?.candidateVoiceUrl,
            assemblyId: assemblyId,
            customTemplate: options.assembly?.whatsappTemplateText
        });
        const url = getWhatsAppShareUrl(v.mobile, text);
        window.open(url, '_blank');
    };

    // Filter Logic
    const [pagination, setPagination] = useState({
        totalCount: 0,
        totalPages: 0,
        currentPage: 1,
        pageSize: 50
    });

    const [options, setOptions] = useState<any>({
        castes: [], subCastes: [], surnames: [], villages: [], booths: [], parties: [], pannaPramukhs: []
    });

    const [statusModalVoter, setStatusModalVoter] = useState<any | null>(null);
    const [activeCallVoter, setActiveCallVoter] = useState<any | null>(null);
    const [taggingVoter, setTaggingVoter] = useState<any | null>(null);
    const [filters, setFilters] = useState({
        search: '', booth: 'सभी बूथ', boothName: 'सभी बूथ नाम', status: 'सभी स्थिति', supportSubLayer: 'ALL', contactStatus: 'सभी', predictedPastVote: 'सभी', gender: 'सभी', village: 'सभी गांव / वार्ड',
        religion: 'सभी धर्म', casteCategory: 'सभी वर्ग', caste: 'सभी जाति', subCaste: 'सभी उपजाति', surname: 'सभी उपनाम',
        familySize: 'सभी परिवार', ageFilter: 'सभी आयु', pannaId: 'सभी पन्ना प्रमुख',
        specialTag: 'ALL',
        isHead: false, isPwD: false, isOutstation: false, isInfluencer: false, needsPickup: false,
        isVoted: 'All', votedPartyId: '',
        page: 1, pageSize: 50
    });

    const [isExportingExcel, setIsExportingExcel] = useState(false);
    const [isPrintingList, setIsPrintingList] = useState(false);
    const userRole = (session?.user as any)?.role;
    const isCandidateOrManager = ['CANDIDATE', 'ELECTION_MANAGER', 'ADMIN', 'SUPERADMIN'].includes(userRole);
    const canExportVoterList = isCandidateOrManager && isFeatureEnabled({ enabledFeatures: options.assembly?.enabledFeatures || (session?.user as any)?.enabledFeatures }, 'voter_list_export');

    // URL Query Params Parser (e.g. /voters?booth=1, ?caste=..., ?casteCategory=..., ?ageRange=...)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            const boothParam = urlParams.get('booth');
            const villageParam = urlParams.get('village');
            const searchParam = urlParams.get('search');
            const casteParam = urlParams.get('caste');
            const casteCategoryParam = urlParams.get('casteCategory');
            const ageRangeParam = urlParams.get('ageRange') || urlParams.get('ageFilter');

            let normalizedCategory: string | undefined = undefined;
            if (casteCategoryParam) {
                const rawCat = decodeURIComponent(casteCategoryParam);
                if (rawCat === 'General' || rawCat === 'सामान्य') normalizedCategory = 'सामान्य';
                else if (rawCat === 'OBC' || rawCat === 'ओबीसी') normalizedCategory = 'ओबीसी';
                else if (rawCat === 'EBC' || rawCat === 'ईबीसी') normalizedCategory = 'ईबीसी';
                else if (rawCat === 'SC' || rawCat === 'एससी') normalizedCategory = 'एससी';
                else if (rawCat === 'ST' || rawCat === 'एसटी') normalizedCategory = 'एसटी';
                else if (rawCat === 'Minority' || rawCat === 'अल्पसंख्यक') normalizedCategory = 'अल्पसंख्यक';
                else normalizedCategory = rawCat;
            }

            let normalizedAge: string | undefined = undefined;
            if (ageRangeParam) {
                const rawAge = decodeURIComponent(ageRangeParam);
                if (rawAge.includes('60+')) normalizedAge = '60+';
                else if (rawAge.includes('18-24') || rawAge.includes('18-25') || rawAge.includes('18')) normalizedAge = '18-24';
                else if (rawAge.includes('25-35') || rawAge.includes('26-45')) normalizedAge = '25-35';
                else if (rawAge.includes('36-60') || rawAge.includes('46-60')) normalizedAge = '36-60';
                else normalizedAge = rawAge;
            }

            if (boothParam || villageParam || searchParam || casteParam || normalizedCategory || normalizedAge) {
                setFilters(prev => ({
                    ...prev,
                    ...(boothParam ? { booth: boothParam } : {}),
                    ...(villageParam ? { village: decodeURIComponent(villageParam) } : {}),
                    ...(searchParam ? { search: decodeURIComponent(searchParam) } : {}),
                    ...(casteParam ? { caste: decodeURIComponent(casteParam) } : {}),
                    ...(normalizedCategory ? { casteCategory: normalizedCategory } : {}),
                    ...(normalizedAge ? { ageFilter: normalizedAge } : {}),
                    page: 1
                }));
            }
        }
    }, []);

    useEffect(() => {
        const targetAssemblyId = assemblyId || (session?.user?.assemblyId ? Number(session.user.assemblyId) : undefined);
        if (targetAssemblyId) {
            getFilterOptions(targetAssemblyId).then((res) => {
                if (res) setOptions(res);
            });
        }
    }, [assemblyId, session?.user?.assemblyId]);

    const myBoothNum = assignedBooth?.number || session?.user?.boothNumber;

    // Booth Manager logic: Lock filter to assigned booth
    useEffect(() => {
        if (isBoothManager) {
            if (session?.user?.boothNumber) {
                setFilters(prev => ({ ...prev, booth: session.user.boothNumber.toString() }));
                setNewVoter(prev => ({ ...prev, boothNumber: session.user.boothNumber.toString() }));
            }
            if (session?.user?.id) {
                getWorkerBooth(parseInt(session.user.id), assemblyId || 1).then(booth => {
                    if (booth) {
                        setAssignedBooth(booth);
                        setFilters(prev => ({ ...prev, booth: booth.number.toString() }));
                        setNewVoter(prev => ({ ...prev, boothNumber: booth.number.toString() }));
                    }
                });
            }
        }
    }, [isBoothManager, session?.user?.id, session?.user?.boothNumber, assemblyId]);

    const selectedBoothNum = filters.booth !== 'सभी बूथ' ? parseInt(filters.booth) : null;
    const selectedVillageName = filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड' ? filters.village : null;

    const availableVillages = useMemo(() => {
        let vList = options.villages || [];
        if (selectedBoothNum && Array.isArray(options.villageBooths)) {
            const matches = options.villageBooths
                .filter((vb: any) => vb.boothNumber === selectedBoothNum)
                .map((vb: any) => vb.village);
            if (matches.length > 0) {
                vList = vList.filter((vName: string) => matches.includes(vName));
            }
        }
        return vList;
    }, [options.villages, options.villageBooths, selectedBoothNum]);

    const availableBooths = useMemo(() => {
        if (isBoothManager && myBoothNum) {
            const matched = (options.booths || []).find((b: any) => (typeof b === 'object' ? b.number : b) === myBoothNum);
            return [matched || assignedBooth || { number: myBoothNum, name: `बूथ ${myBoothNum}` }];
        }
        let bList = (Array.isArray(options.booths) && options.booths.length > 0)
            ? options.booths
            : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ({ number: n, name: `बूथ ${n}` }));

        if (selectedVillageName && Array.isArray(options.villageBooths) && options.villageBooths.length > 0) {
            const matchedBoothNums = options.villageBooths
                .filter((vb: any) => vb.village === selectedVillageName)
                .map((vb: any) => vb.boothNumber);
            if (matchedBoothNums.length > 0) {
                bList = bList.filter((b: any) => typeof b === 'object' ? matchedBoothNums.includes(b.number) : matchedBoothNums.includes(parseInt(b)));
            }
        }
        return bList;
    }, [options.booths, options.villageBooths, selectedVillageName, isBoothManager, myBoothNum, assignedBooth]);

    const CATEGORY_DEFAULT_CASTES: Record<string, string[]> = {
        'सामान्य': ['ब्राह्मण', 'क्षत्रिय/राजपूत', 'वैश्य/बनिया', 'कायस्थ/लाला', 'भूमिहार', 'त्यागी'],
        'ओबीसी': ['यादव', 'कुर्मी/पटेल', 'मौर्य/कुशवाहा', 'प्रजापति/कुम्हार', 'विश्वकर्मा', 'पाल/बघेल', 'सैनी', 'जाट'],
        'ईबीसी': ['बिंद', 'निषाद', 'मल्लाह', 'कश्यप', 'नाई', 'तेली', 'पाल/गड़ेरिया'],
        'एससी': ['जाटव/रविदास', 'पासी', 'पासवान', 'धोबी/कनौजिया', 'वाल्मीकि', 'सोनकर/खटीक', 'कोरी'],
        'एसटी': ['मीणा', 'गोंड', 'खरवार'],
        'अल्पसंख्यक': ['मुस्लिम', 'ईसाई', 'सिख', 'बौद्ध', 'जैन', 'पारसी']
    };

    const MASTER_SUB_CASTES: Record<string, string[]> = {
        'ब्राह्मण': ['शुक्ला', 'मिश्रा', 'पांडेय', 'तिवारी', 'दूबे', 'चौबे', 'उपाध्याय', 'द्विवेदी', 'त्रिवेदी', 'चतुर्वेदी', 'पाठक', 'जोशी', 'दीक्षित', 'त्यागी', 'झा', 'शर्मा', 'ओझा'],
        'क्षत्रिय/राजपूत': ['सिंह', 'ठाकुर', 'चौहान', 'राठौड़', 'सोलंकी', 'तोमर', 'रघुवंशी', 'बघेल'],
        'कायस्थ/लाला': ['श्रीवास्तव', 'सक्सेना', 'निगम', 'माथुर', 'भटनागर', 'अस्थाना', 'खरे', 'लाला'],
        'वैश्य/बनिया': ['गुप्ता', 'अग्रवाल', 'बंसल', 'जायसवाल', 'चौरसिया', 'साहू', 'केसरी', 'गर्ग', 'गोयल', 'मित्तल'],
        'यादव': ['यादव', 'अहीर'],
        'कुर्मी/पटेल': ['पटेल', 'कुर्मी', 'वर्मा', 'कटियार', 'गंगवार'],
        'मौर्य/कुशवाहा': ['मौर्य', 'कुशवाहा', 'सैनी', 'शाक्य'],
        'बिंद': ['बिंद', 'निषाद', 'मल्लाह', 'कश्यप'],
        'कश्यप/निषाद': ['निषाद', 'मल्लाह', 'कश्यप', 'केवट', 'साहनी'],
        'प्रजापति/कुम्हार': ['प्रजापति', 'कुम्हार'],
        'विश्वकर्मा': ['विश्वकर्मा', 'लोहार', 'बढ़ई', 'शर्मा'],
        'पाल/बघेल': ['पाल', 'गडरिया', 'बघेल'],
        'जाटव/रविदास': ['जाटव', 'चमार', 'राम', 'भारती', 'गौतम'],
        'पासी': ['पासी', 'सरोज', 'रावत'],
        'धोबी/कनौजिया': ['धोबी', 'कनौजिया'],
        'सोनकर/खटीक': ['सोनकर', 'खटीक'],
        'मुस्लिम': ['अंसारी', 'कुरैशी', 'शेख', 'पठान', 'सैयद', 'सैय्यद', 'मंसूरी', 'खान', 'सिद्दीकी', 'मलिक', 'अब्बासी', 'सैलमानी', 'राइन', 'गादी', 'धोबी', 'कसाब', 'अन्य'],
        'ईसाई': ['ईसाई'],
        'सिख': ['सिख'],
        'बौद्ध': ['बौद्ध'],
        'जैन': ['जैन'],
        'पारसी': ['पारसी']
    };

    const filteredCastes = useMemo(() => {
        if (!filters.casteCategory || filters.casteCategory === 'सभी वर्ग') {
            const dbCastes = Array.isArray(options.castes)
                ? options.castes.map((c: any) => typeof c === 'object' ? c.caste : c).filter(Boolean)
                : [];
            const allMaster = Object.values(CATEGORY_DEFAULT_CASTES).flat();
            return Array.from(new Set([...dbCastes, ...allMaster])).filter(Boolean);
        }

        const cat = filters.casteCategory;
        const dbCastesForCat = Array.isArray(options.castes)
            ? options.castes.filter((c: any) => {
                if (typeof c !== 'object') return false;
                const itemCat = c.category || c.rawCategory || '';
                return itemCat === cat ||
                    (cat === 'सामान्य' && (itemCat === 'General' || itemCat === 'सामान्य' || itemCat === 'GEN' || itemCat === 'GENERAL')) ||
                    (cat === 'ओबीसी' && (itemCat === 'OBC' || itemCat === 'ओबीसी')) ||
                    (cat === 'ईबीसी' && (itemCat === 'EBC' || itemCat === 'ईबीसी')) ||
                    (cat === 'एससी' && (itemCat === 'SC' || itemCat === 'एससी')) ||
                    (cat === 'एसटी' && (itemCat === 'ST' || itemCat === 'एसटी')) ||
                    (cat === 'अल्पसंख्यक' && (itemCat === 'Minority' || itemCat === 'अल्पसंख्यक' || itemCat === 'Muslim' || itemCat === 'मुस्लिम' || itemCat === 'MUSLIM'));
            }).map((c: any) => c.caste).filter(Boolean)
            : [];

        const defaultForCat = CATEGORY_DEFAULT_CASTES[cat] || [];
        return Array.from(new Set([...dbCastesForCat, ...defaultForCat])).filter(Boolean);
    }, [options.castes, filters.casteCategory]);

    const availableSubCastes = useMemo(() => {
        if (filters.caste && filters.caste !== 'सभी जाति') {
            const masterList = MASTER_SUB_CASTES[filters.caste] || [];
            const dbList = Array.isArray(options.subCastes)
                ? options.subCastes.filter((s: any) => typeof s === 'object' ? s.parent === filters.caste : true).map((s: any) => typeof s === 'object' ? s.value : s)
                : [];
            return Array.from(new Set([...masterList, ...dbList])).filter(Boolean);
        }

        if (filters.casteCategory && filters.casteCategory !== 'सभी वर्ग') {
            const castesForCat = CATEGORY_DEFAULT_CASTES[filters.casteCategory] || [];
            const allSub = castesForCat.flatMap(c => MASTER_SUB_CASTES[c] || []);
            return Array.from(new Set(allSub)).filter(Boolean);
        }

        const all = Object.values(MASTER_SUB_CASTES).flat();
        return Array.from(new Set(all)).filter(Boolean);
    }, [filters.caste, filters.casteCategory, options.subCastes]);

    // Fetch Voters
    const fetchOptions = async () => {
        if (assemblyId) {
            const res = await getFilterOptions(assemblyId);
            setOptions(res);
        }
    };

    const fetchVoters = async () => {
        // Try to resolve assemblyId — from state, session, or localStorage cache
        let effectiveAssemblyId = assemblyId;
        if (!effectiveAssemblyId) {
            try {
                const cachedSession = localStorage.getItem('va_cached_session');
                if (cachedSession) {
                    const parsed = JSON.parse(cachedSession);
                    effectiveAssemblyId = Number(parsed?.user?.assemblyId) || undefined;
                }
            } catch (e) {}
        }
        if (!effectiveAssemblyId) return;

        // Claim a unique ID for this invocation; any earlier in-flight fetch will see a mismatch and bail out.
        const currentFetchId = ++fetchIdRef.current;

        setLoading(true);
        // NOTE: We intentionally do NOT clear voters here — keep showing previous results
        // while the new search loads, so the list never flashes empty.
        const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        setIsOfflineMode(!isOnline);

        const effectiveBooth = (isBoothManager && myBoothNum)
            ? String(myBoothNum)
            : filters.booth;

        const payload = {
            ...filters,
            booth: effectiveBooth,
            isHead: filters.isHead ? 'true' : undefined,
            isOutstation: filters.isOutstation ? 'true' : (filters.specialTag === 'OUTSTATION' ? 'true' : undefined),
            isInfluencer: filters.isInfluencer ? 'true' : (filters.specialTag === 'INFLUENCER' ? 'true' : undefined),
            needsPickup: filters.needsPickup ? 'true' : (filters.specialTag === 'PICKUP' ? 'true' : undefined),
            isPwD: filters.isPwD ? 'true' : (filters.specialTag === 'PWD' ? 'true' : undefined),
            assemblyId: effectiveAssemblyId
        };

        try {
            // 🚀 LOCAL-FIRST: Read from local IndexedDB first so page displays instantly in 15ms!
            const localRes = await queryLocalVoters(payload as any);
            // Discard if a newer fetch has already been started
            if (currentFetchId !== fetchIdRef.current) return;
            if (localRes && localRes.voters && localRes.voters.length > 0) {
                setVoters(localRes.voters);
                setPagination({
                    totalCount: localRes.totalCount,
                    totalPages: localRes.totalPages,
                    currentPage: localRes.page,
                    pageSize: localRes.pageSize
                });
                setLoading(false); // Screen appears in 15 milliseconds!
            }

            if (isOnline) {
                // Background update from server to sync any changes
                const result = await getVoters(payload);
                // Discard stale server responses
                if (currentFetchId !== fetchIdRef.current) return;
                if (result && Array.isArray(result.voters)) {
                    setVoters(result.voters);
                    setPagination({
                        totalCount: result.totalCount ?? 0,
                        totalPages: result.totalPages ?? 0,
                        currentPage: result.page ?? 1,
                        pageSize: filters.pageSize
                    });
                    if (result.voters.length > 0) {
                        saveVotersLocally(result.voters);
                    }
                }
            } else {
                setIsOfflineMode(true);
            }
        } catch (error) {
            console.warn("[OFFLINE FALLBACK] Server unreachable, loading from local IndexedDB:", error);
            const localRes = await queryLocalVoters(payload as any);
            // Discard if superseded
            if (currentFetchId !== fetchIdRef.current) return;
            if (localRes?.voters) {
                setVoters(localRes.voters);
                setPagination({
                    totalCount: localRes.totalCount,
                    totalPages: localRes.totalPages,
                    currentPage: localRes.page,
                    pageSize: localRes.pageSize
                });
            }
            setIsOfflineMode(true);
        } finally {
            // Only clear loading spinner if we're still the active fetch
            if (currentFetchId === fetchIdRef.current) {
                setLoading(false);
            }
        }
    };

    const handleFullDownload = async () => {
        if (!assemblyId || isDownloading) return;

        // AUTO-SYNC: Made silent (no confirm/alert) for a true "auto" experience
        setIsDownloading(true);
        try {
            const result = await getVoters({
                assemblyId,
                booth: filters.booth !== 'सभी बूथ' ? filters.booth : undefined,
                pageSize: 10000,
                page: 1
            });

            if (result.voters.length > 0) {
                await saveVotersLocally(result.voters);
                // Removed alert for seamless auto experience
            }
        } catch (error) {
            console.error("Auto-sync failed:", error);
        } finally {
            setIsDownloading(false);
        }
    };

    const handleExportExcel = async () => {
        try {
            setIsExportingExcel(true);
            const targetAssemblyId = assemblyId || 1;
            const data = await getAllVotersForExport(targetAssemblyId, filters);
            if (!data || data.length === 0) {
                alert('डाउनलोड करने के लिए कोई मतदाता रिकॉर्ड नहीं मिला।');
                return;
            }
            const exportRows = data.map((v: any) => ({
                'बूथ नं.': v.boothNumber ?? '',
                'क्रम सं.': v.serialNo ?? '',
                'वोटर कार्ड (EPIC)': v.epic ?? '',
                'मतदाता का नाम': v.name ?? '',
                'संबंधी का नाम': `${v.relationType ? `(${v.relationType}) ` : ''}${v.relativeName ?? ''}`,
                'उम्र': (v.age !== null && v.age !== undefined) ? Number(v.age) : '',
                'लिंग': v.gender === 'M' || v.gender === 'Male' ? 'पुरुष' : v.gender === 'F' || v.gender === 'Female' ? 'महिला' : (v.gender ?? ''),
                'मकान नं.': v.houseNumber ?? '',
                'गांव / वार्ड': v.village ?? '',
                'जाति': v.caste ?? '',
                'उपजाति': v.subCaste ?? '',
                'वर्ग': v.casteCategory ?? '',
                'मोबाइल': v.mobile ?? '',
                'समर्थन स्थिति': v.supportStatus === 'Support' ? '✅ समर्थक' : v.supportStatus === 'Oppose' ? '❌ विरोधी' : v.supportStatus === 'Neutral' ? '⚪ तटस्थ' : '❓ अनिर्णित'
            }));

            const ws = XLSX.utils.json_to_sheet(exportRows);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'मतदाता सूची');
            const assemTitle = options?.assemblyName || 'विधानसभा';
            XLSX.writeFile(wb, `Voters_${assemTitle}_${new Date().toISOString().slice(0, 10)}.xlsx`);
        } catch (err: any) {
            console.error('Export Excel failed:', err);
            alert('एक्सेल फाइल डाउनलोड करने में त्रुटि: ' + (err.message || 'Error'));
        } finally {
            setIsExportingExcel(false);
        }
    };

    const handlePrintVoterList = async () => {
        try {
            setIsPrintingList(true);
            const targetAssemblyId = assemblyId || 1;
            const data = await getAllVotersForExport(targetAssemblyId, filters);
            if (!data || data.length === 0) {
                alert('प्रिंट करने के लिए कोई मतदाता रिकॉर्ड नहीं मिला।');
                return;
            }
            const assemTitle = options?.assemblyName || 'विधानसभा';

            const rowsHtml = data.map((v: any, idx: number) => `
                <tr style="border-bottom: 1px solid #ddd; font-size: 11px;">
                    <td style="padding: 4px; text-align: center;">${idx + 1}</td>
                    <td style="padding: 4px; text-align: center;">${v.boothNumber ?? ''}</td>
                    <td style="padding: 4px; text-align: center;">${v.serialNo ?? ''}</td>
                    <td style="padding: 4px; font-weight: bold;">${v.epic ?? ''}</td>
                    <td style="padding: 4px; font-weight: bold;">${v.name ?? ''}</td>
                    <td style="padding: 4px;">${v.relationType ? `(${v.relationType}) ` : ''}${v.relativeName ?? ''}</td>
                    <td style="padding: 4px; text-align: center;">${v.age ?? ''} / ${v.gender === 'M' || v.gender === 'Male' ? 'पु' : v.gender === 'F' || v.gender === 'Female' ? 'म' : (v.gender ?? '')}</td>
                    <td style="padding: 4px; text-align: center;">${v.houseNumber ?? ''}</td>
                    <td style="padding: 4px;">${v.village ?? ''}</td>
                    <td style="padding: 4px;">${v.caste || v.casteCategory || ''}</td>
                    <td style="padding: 4px;">${v.mobile ?? ''}</td>
                    <td style="padding: 4px; text-align: center;">${v.supportStatus === 'Support' ? 'समर्थक' : v.supportStatus === 'Oppose' ? 'विरोधी' : v.supportStatus === 'Neutral' ? 'तटस्थ' : 'अनिर्णित'}</td>
                </tr>
            `).join('');

            const htmlContent = `<!DOCTYPE html>
<html>
<head>
    <title>मतदाता सूची - ${assemTitle}</title>
    <meta charset="utf-8"/>
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 15px; color: #111; }
        h2, p { margin: 2px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background: #f0f0f0; border: 1px solid #999; padding: 6px 4px; font-size: 11px; text-align: left; }
        td { border: 1px solid #ccc; }
        @page { margin: 10mm; size: landscape; }
    </style>
</head>
<body>
    <div style="border-bottom: 2px solid #333; padding-bottom: 8px; margin-bottom: 8px;">
        <h2>${assemTitle} - मतदाता सूची</h2>
        <p style="font-size: 12px; color: #555;">कुल मतदाता: ${data.length} | दिनांक: ${new Date().toLocaleDateString('hi-IN')}</p>
    </div>
    <table>
        <thead>
            <tr>
                <th style="width: 30px; text-align: center;">क्र.</th>
                <th style="width: 45px; text-align: center;">बूथ</th>
                <th style="width: 45px; text-align: center;">क्रम</th>
                <th style="width: 90px;">EPIC नं.</th>
                <th>मतदाता का नाम</th>
                <th>संबंधी का नाम</th>
                <th style="width: 60px; text-align: center;">आयु/लिंग</th>
                <th style="width: 60px; text-align: center;">मकान</th>
                <th>गांव / वार्ड</th>
                <th>जाति/वर्ग</th>
                <th>मोबाइल</th>
                <th style="width: 65px; text-align: center;">स्थिति</th>
            </tr>
        </thead>
        <tbody>
            ${rowsHtml}
        </tbody>
    </table>
</body>
</html>`;

            // ✅ iframe-based print — no popup needed, no browser block
            let iframe = document.getElementById('va-print-iframe') as HTMLIFrameElement | null;
            if (!iframe) {
                iframe = document.createElement('iframe');
                iframe.id = 'va-print-iframe';
                iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;';
                document.body.appendChild(iframe);
            }
            const doc = (iframe as HTMLIFrameElement).contentDocument || (iframe as HTMLIFrameElement).contentWindow?.document;
            if (!doc) { alert('प्रिंट तैयार करने में त्रुटि।'); return; }
            doc.open();
            doc.write(htmlContent);
            doc.close();
            setTimeout(() => {
                (iframe as HTMLIFrameElement).contentWindow?.focus();
                (iframe as HTMLIFrameElement).contentWindow?.print();
            }, 600);
        } catch (err: any) {
            console.error('Print list failed:', err);
            alert('प्रिंट तैयार करने में त्रुटि: ' + (err.message || 'Error'));
        } finally {
            setIsPrintingList(false);
        }
    };

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('app_lang');
            if (stored) setLang(stored);

            const handleNetworkOrLocalUpdate = () => {
                fetchVoters();
            };

            window.addEventListener('online', handleNetworkOrLocalUpdate);
            window.addEventListener('offline', handleNetworkOrLocalUpdate);
            window.addEventListener('local-voter-updated', handleNetworkOrLocalUpdate);

            return () => {
                window.removeEventListener('online', handleNetworkOrLocalUpdate);
                window.removeEventListener('offline', handleNetworkOrLocalUpdate);
                window.removeEventListener('local-voter-updated', handleNetworkOrLocalUpdate);
            };
        }
    }, [assemblyId]);

    useEffect(() => {
        if (assemblyId) {
            const timeoutId = setTimeout(() => {
                fetchVoters();
            }, 450);
            return () => clearTimeout(timeoutId);
        }
    }, [
        assemblyId, filters.page, filters.search, filters.booth, filters.status, filters.supportSubLayer, filters.contactStatus, filters.predictedPastVote, filters.gender, filters.village,
        filters.religion, filters.casteCategory, filters.caste, filters.subCaste, filters.surname, filters.familySize, filters.ageFilter, filters.pannaId,
        filters.isHead, filters.isPwD, filters.isOutstation, filters.isInfluencer, filters.isVoted, filters.votedPartyId
    ]);

    const handleFilterChange = (e: any) => {
        const { name, value, type, checked } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
            page: 1
        }));
    };

    const handleAddVoterSubmit = async () => {
        setIsSaving(true);
        try {
            await createVoter({ ...newVoter, assemblyId });
            setIsAddModalOpen(false);
            setNewVoter({
                name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
                mobile: '', epic: '', village: '', boothNumber: '', houseNumber: '', address: '',
                supportStatus: 'Neutral', caste: '', subCaste: ''
            });
            fetchVoters(); // Refresh list
        } catch (error) {
            console.error(error);
            alert('Error creating voter');
        } finally {
            setIsSaving(false);
        }
    };

    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 1024);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.search && filters.search.trim() !== '') count++;
        if (filters.booth && filters.booth !== 'सभी बूथ' && (!isBoothManager || (assignedBooth && filters.booth !== assignedBooth.number.toString()))) count++;
        if (filters.boothName && filters.boothName !== 'सभी बूथ नाम') count++;
        if (filters.status && filters.status !== 'सभी स्थिति') count++;
        if (filters.contactStatus && filters.contactStatus !== 'सभी') count++;
        if (filters.gender && filters.gender !== 'सभी') count++;
        if (filters.village && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड') count++;
        if (filters.religion && filters.religion !== 'सभी धर्म') count++;
        if (filters.casteCategory && filters.casteCategory !== 'सभी वर्ग') count++;
        if (filters.caste && filters.caste !== 'सभी जाति') count++;
        if (filters.subCaste && filters.subCaste !== 'सभी उपजाति') count++;
        if (filters.surname && filters.surname !== 'सभी उपनाम') count++;
        if (filters.familySize && filters.familySize !== 'सभी परिवार') count++;
        if (filters.ageFilter && filters.ageFilter !== 'सभी आयु') count++;
        if (filters.pannaId && filters.pannaId !== 'सभी पन्ना प्रमुख') count++;
        if (filters.isHead) count++;
        if (filters.isPwD) count++;
        if (filters.isOutstation) count++;
        if (filters.isInfluencer) count++;
        if (filters.needsPickup) count++;
        if (filters.isVoted && filters.isVoted !== 'All') count++;
        if (filters.votedPartyId && filters.votedPartyId !== '') count++;
        return count;
    }, [filters, isBoothManager, assignedBooth]);

    const handleClearFilters = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setFilters({
            search: '',
            booth: isBoothManager && assignedBooth ? assignedBooth.number.toString() : 'सभी बूथ',
            boothName: 'सभी बूथ नाम',
            status: 'सभी स्थिति',
            supportSubLayer: 'ALL',
            contactStatus: 'सभी',
            predictedPastVote: 'सभी',
            gender: 'सभी',
            village: 'सभी गांव / वार्ड',
            religion: 'सभी धर्म',
            casteCategory: 'सभी वर्ग',
            caste: 'सभी जाति',
            subCaste: 'सभी उपजाति',
            surname: 'सभी उपनाम',
            familySize: 'सभी परिवार',
            ageFilter: 'सभी आयु',
            pannaId: 'सभी पन्ना प्रमुख',
            specialTag: 'ALL',
            isHead: false,
            isPwD: false,
            isOutstation: false,
            isInfluencer: false,
            needsPickup: false,
            isVoted: 'All',
            votedPartyId: '',
            page: 1,
            pageSize: 50
        });
    };

    return (
        <div style={{ paddingBottom: '100px', fontFamily: 'var(--font-geist-sans)', background: '#F1F5F9', minHeight: '100vh', width: '100%', overflowX: 'hidden' }}>

            {/* Print Styles */}
            <style jsx global>{`
                @media print {
                    .no-print { display: none !important; }
                    .print-only { display: block !important; }
                    body { background: white !important; -webkit-print-color-adjust: exact; }
                    .voter-table-container { background: white !important; box-shadow: none !important; overflow: visible !important; }
                    .voter-table { color: black !important; }
                    .voter-table th { background: #f3f4f6 !important; color: black !important; border: 1px solid #ccc !important; }
                    .voter-table tr { background: white !important; border-bottom: 1px solid #ddd !important; break-inside: avoid; }
                    .voter-table td { color: black !important; border: 1px solid #ddd !important; }
                }
            `}</style>

            {/* 1. COMPACT HEADER */}
            <div className="no-print" style={{
                background: 'linear-gradient(135deg, var(--primary-bg, #0D9488) 0%, rgba(0,0,0,0.25) 100%), var(--primary-bg, #0D9488)',
                color: 'white',
                borderRadius: isMobile ? '0 0 24px 24px' : '0 0 32px 32px',
                padding: isMobile ? '16px 14px 34px 14px' : '22px 28px 40px 28px',
                marginBottom: '0px',
                position: 'relative',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)'
            }}>
                <div style={{
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    justifyContent: 'space-between',
                    alignItems: isMobile ? 'stretch' : 'center',
                    gap: isMobile ? '12px' : '16px'
                }}>
                    {/* Compact Headline: [मेरे मतदाता] [गाजीपुर सदर विधानसभा] [कुल मतदाता: 7,848] */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: isMobile ? '8px' : '14px',
                        flexWrap: 'wrap',
                        justifyContent: isMobile ? 'center' : 'flex-start'
                    }}>
                        <div style={{
                            padding: '4px 10px',
                            background: 'rgba(255,255,255,0.2)',
                            borderRadius: '20px',
                            fontSize: '11px',
                            fontWeight: '800',
                            letterSpacing: '0.5px',
                            backdropFilter: 'blur(5px)',
                            whiteSpace: 'nowrap'
                        }}>
                            मेरे मतदाता (MY VOTERS)
                        </div>
                        <div style={{
                            fontSize: isMobile ? '15px' : '18px',
                            fontWeight: '800',
                            color: 'rgba(255,255,255,0.95)',
                            whiteSpace: 'nowrap'
                        }}>
                            {options?.assemblyName ? `${options.assemblyName} विधानसभा` : ((session?.user as any)?.assemblyName ? `${(session?.user as any)?.assemblyName} विधानसभा` : (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_name') ? `${localStorage.getItem('va_active_assembly_name')} विधानसभा` : 'भगवंतनगर विधानसभा'))}
                        </div>
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'rgba(0,0,0,0.22)',
                            padding: '4px 12px',
                            borderRadius: '12px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            whiteSpace: 'nowrap'
                        }}>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: 'rgba(255,255,255,0.85)' }}>
                                {activeTab === 'households' ? 'कुल हाउसहोल्ड' : activeTab === 'map' ? 'नक्शा पॉइंट्स' : 'कुल मतदाता'}:
                            </span>
                            <span style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: '900', color: '#FEF08A' }}>
                                {activeTab === 'households'
                                    ? (householdTotalCount !== null ? householdTotalCount.toLocaleString() : (loading ? '...' : pagination.totalCount.toLocaleString()))
                                    : activeTab === 'map'
                                        ? (mapPointsCount !== null ? mapPointsCount.toLocaleString() : (loading ? '...' : pagination.totalCount.toLocaleString()))
                                        : (loading ? '...' : pagination.totalCount.toLocaleString())
                                }
                            </span>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{
                        display: 'flex',
                        gap: '8px',
                        justifyContent: isMobile ? 'center' : 'flex-end',
                        flexWrap: 'wrap'
                    }}>
                        {isDownloading && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.15)', padding: '6px 10px', borderRadius: '10px', fontSize: '10px', fontWeight: '800', whiteSpace: 'nowrap' }}>
                                <RefreshCw className="animate-spin" size={12} /> सिंक...
                            </div>
                        )}
                        <button style={{ ...glassButtonStyle, background: 'white', color: 'var(--primary-bg, #0F766E)', padding: isMobile ? '6px 14px' : '8px 16px', fontSize: '12px', fontWeight: '800' }} onClick={() => setIsAddModalOpen(true)}>
                            <UserPlus size={15} /> <span>+ वोटर</span>
                        </button>
                        <button
                            onClick={() => { setIsApprovalsModalOpen(true); fetchApprovals(); }}
                            style={{
                                ...glassButtonStyle,
                                background: '#F59E0B',
                                color: 'white',
                                border: 'none',
                                boxShadow: '0 4px 10px rgba(245, 158, 11, 0.4)',
                                padding: isMobile ? '6px 14px' : '8px 16px',
                                fontSize: '12px'
                            }}
                        >
                            <Clock size={15} /> <span>Approvals</span>
                        </button>

                        {canExportVoterList && (
                            <>
                                <button
                                    onClick={handleExportExcel}
                                    disabled={isExportingExcel}
                                    style={{
                                        ...glassButtonStyle,
                                        background: '#16A34A',
                                        color: 'white',
                                        border: 'none',
                                        boxShadow: '0 4px 10px rgba(22, 163, 74, 0.3)',
                                        padding: isMobile ? '6px 12px' : '8px 14px',
                                        fontSize: '12px',
                                        cursor: isExportingExcel ? 'not-allowed' : 'pointer'
                                    }}
                                    title="फिल्टर अनुसार एक्सेल डाउनलोड करें"
                                >
                                    {isExportingExcel ? <Loader2 className="animate-spin" size={15} /> : <FileSpreadsheet size={15} />}
                                    <span>{isExportingExcel ? 'डाउनलोड...' : 'एक्सेल'}</span>
                                </button>
                                <button
                                    onClick={handlePrintVoterList}
                                    disabled={isPrintingList}
                                    style={{
                                        ...glassButtonStyle,
                                        background: '#475569',
                                        color: 'white',
                                        border: 'none',
                                        boxShadow: '0 4px 10px rgba(71, 85, 105, 0.3)',
                                        padding: isMobile ? '6px 12px' : '8px 14px',
                                        fontSize: '12px',
                                        cursor: isPrintingList ? 'not-allowed' : 'pointer'
                                    }}
                                    title="फिल्टर अनुसार पूरी सूची प्रिंट करें"
                                >
                                    {isPrintingList ? <Loader2 className="animate-spin" size={15} /> : <Printer size={15} />}
                                    <span>{isPrintingList ? 'प्रिंट...' : 'प्रिंट'}</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* 🌟 4 CORE TABS */}
                <div className="no-print" style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? 'repeat(4, 1fr)' : 'repeat(4, minmax(130px, 1fr))',
                    gap: isMobile ? '5px' : '10px',
                    background: 'rgba(0, 0, 0, 0.22)',
                    padding: isMobile ? '4px' : '6px',
                    borderRadius: isMobile ? '14px' : '16px',
                    backdropFilter: 'blur(10px)',
                    marginTop: isMobile ? '14px' : '18px'
                }}>
                    <button
                        onClick={() => setActiveTab('voters')}
                        style={{
                            padding: isMobile ? '8px 2px' : '10px 16px',
                            borderRadius: isMobile ? '10px' : '12px',
                            border: activeTab === 'voters' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                            background: activeTab === 'voters' ? 'white' : 'rgba(255,255,255,0.08)',
                            color: activeTab === 'voters' ? 'var(--primary-bg, #0F766E)' : 'white',
                            fontWeight: '800',
                            fontSize: isMobile ? '11px' : '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            boxShadow: activeTab === 'voters' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <Users size={isMobile ? 13 : 16} />
                        <span>मतदाता</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('swipe')}
                        style={{
                            padding: isMobile ? '8px 2px' : '10px 16px',
                            borderRadius: isMobile ? '10px' : '12px',
                            border: activeTab === 'swipe' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                            background: activeTab === 'swipe' ? 'white' : 'rgba(255,255,255,0.08)',
                            color: activeTab === 'swipe' ? 'var(--primary-bg, #0F766E)' : 'white',
                            fontWeight: '800',
                            fontSize: isMobile ? '11px' : '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            boxShadow: activeTab === 'swipe' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <Sparkles size={isMobile ? 13 : 16} />
                        <span>स्वाइप कार्ड्स</span>
                    </button>

                    {canHouseholds && (
                        <button
                            onClick={() => setActiveTab('households')}
                            style={{
                                padding: isMobile ? '8px 2px' : '10px 16px',
                                borderRadius: isMobile ? '10px' : '12px',
                                border: activeTab === 'households' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                                background: activeTab === 'households' ? 'white' : 'rgba(255,255,255,0.08)',
                                color: activeTab === 'households' ? 'var(--primary-bg, #0F766E)' : 'white',
                                fontWeight: '800',
                                fontSize: isMobile ? '11px' : '14px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px',
                                boxShadow: activeTab === 'households' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <Home size={isMobile ? 13 : 16} />
                            <span>हाउसहोल्ड</span>
                        </button>
                    )}

                    {canMapView && (
                        <button
                            onClick={() => setActiveTab('map')}
                            style={{
                                padding: isMobile ? '8px 2px' : '10px 16px',
                                borderRadius: isMobile ? '10px' : '12px',
                                border: activeTab === 'map' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                                background: activeTab === 'map' ? 'white' : 'rgba(255,255,255,0.08)',
                                color: activeTab === 'map' ? 'var(--primary-bg, #0F766E)' : 'white',
                                fontWeight: '800',
                                fontSize: isMobile ? '11px' : '14px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px',
                                boxShadow: activeTab === 'map' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <MapPin size={isMobile ? 13 : 16} />
                            <span>लाइव नक्शा</span>
                        </button>
                    )}
                </div>
            </div>

            <div style={{ padding: isMobile ? '0 12px' : '0 24px' }}>
                {/* 2. OVERLAPPING SEARCH & FILTERS CARD */}
                <div className="no-print" style={{
                    background: 'white',
                    borderRadius: isMobile ? '18px' : '24px',
                    padding: isMobile ? '14px 16px' : '18px 24px',
                    boxShadow: '0 12px 35px -5px rgba(0,0,0,0.1)',
                    marginTop: isMobile ? '-22px' : '-28px',
                    marginBottom: '20px',
                    position: 'relative',
                    zIndex: 20,
                    border: '1px solid #F1F5F9'
                }}>
                    {/* 🔍 Search Input (Full Width) */}
                    <div style={{ position: 'relative', width: '100%', marginBottom: '12px' }}>
                        <Search style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} size={18} />
                        <input
                            name="search"
                            placeholder="मतदाता खोजें (नाम, EPIC, पिता/पति, मोबाइल, मकान नं, गाँव/मोहल्ला)..."
                            value={filters.search}
                            onChange={handleFilterChange}
                            style={{
                                width: '100%',
                                padding: isMobile ? '12px 38px 12px 42px' : '14px 44px 14px 44px',
                                borderRadius: '14px',
                                border: filters.search ? '1.5px solid #2563EB' : '1.5px solid #E2E8F0',
                                background: filters.search ? '#EFF6FF' : '#F8FAFC',
                                fontSize: isMobile ? '13px' : '14px',
                                fontWeight: '600',
                                color: '#0F172A',
                                outline: 'none',
                                boxShadow: filters.search ? '0 0 0 3px rgba(37, 99, 235, 0.12)' : 'none',
                                transition: 'all 0.2s'
                            }}
                        />
                        {filters.search && (
                            <button
                                type="button"
                                onClick={() => setFilters(prev => ({ ...prev, search: '', page: 1 }))}
                                style={{
                                    position: 'absolute',
                                    right: '12px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: '#E2E8F0',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: '24px',
                                    height: '24px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#475569'
                                }}
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    {/* 🎛️ Clickable Filter Bar (Click to Expand / Collapse & Hide) */}
                    <div
                        onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: isMobile ? '10px 14px' : '12px 18px',
                            background: isFilterExpanded ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)' : 'linear-gradient(145deg, #FFFFFF 0%, #F6F4F0 100%)',
                            borderRadius: '16px',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            border: isFilterExpanded ? '1.5px solid #CBD5E1' : '1.5px solid rgba(255,255,255,0.9)',
                            boxShadow: isFilterExpanded
                                ? '0 6px 16px -2px rgba(90, 75, 60, 0.12), inset 0 2px 2px #FFFFFF'
                                : '0 8px 18px -3px rgba(90, 75, 60, 0.1), inset 0 2px 2px #FFFFFF',
                            marginBottom: isFilterExpanded ? '14px' : '0px'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '10px',
                                background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: 'inset 0 2px 4px rgba(37,99,235,0.2)'
                            }}>
                                <SlidersHorizontal size={16} color="#2563EB" />
                            </div>
                            <h3 style={{ fontSize: isMobile ? '14px' : '15px', fontWeight: '850', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A', margin: 0 }}>
                                फ़िल्टर विकल्प
                                {activeFilterCount > 0 && (
                                    <span style={{
                                        background: '#2563EB',
                                        color: 'white',
                                        padding: '2px 9px',
                                        borderRadius: '12px',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        boxShadow: '0 2px 6px rgba(37,99,235,0.3)'
                                    }}>
                                        {activeFilterCount} सक्रिय
                                    </span>
                                )}
                            </h3>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {activeFilterCount > 0 && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleClearFilters(e);
                                    }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '5px 12px',
                                        borderRadius: '10px',
                                        border: '1px solid #FECACA',
                                        background: '#FEF2F2',
                                        color: '#DC2626',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <X size={12} /> साफ़ करें
                                </button>
                            )}
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                background: 'white',
                                borderRadius: '20px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                                fontSize: '12px',
                                fontWeight: '700',
                                color: '#475569'
                            }}>
                                <span>{isFilterExpanded ? 'छिपाएं' : 'दिखाएं'}</span>
                                {isFilterExpanded ? <ChevronUp size={15} color="#475569" /> : <ChevronDown size={15} color="#475569" />}
                            </div>
                        </div>
                    </div>

                    {/* 🎛️ Filter Content Section (Tactile 3D Clay Cards) */}
                    {isFilterExpanded && (
                        <div style={{ marginTop: '14px', animation: 'fadeIn 0.22s ease' }}>
                            {/* 18 Unified Tactile Clay Cards Grid (2 Clean Rows of 9) */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : 'repeat(9, 1fr)',
                                gap: isMobile ? '6px' : '8px'
                            }}>
                                {/* 1. बूथ (Booth Number) */}
                                <ClayFilterCard
                                    id="booth"
                                    title="बूथ"
                                    icon={<Building2 size={isMobile ? 13 : 15} color="#0284C7" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)"
                                    accentColor="#0284C7"
                                    accentBorder="#38BDF8"
                                    shadowColor="rgba(2, 132, 199, 0.22)"
                                    isActive={Boolean(filters.booth && filters.booth !== 'सभी बूथ' && (!isBoothManager || (assignedBooth && filters.booth !== assignedBooth.number.toString())))}
                                    activeLabel={filters.booth && filters.booth !== 'सभी बूथ' ? `बूथ ${filters.booth}` : ''}
                                    options={[
                                        ...((isBoothManager && myBoothNum) ? [] : [{ label: 'सभी बूथ', value: 'सभी बूथ' }]),
                                        ...availableBooths.map((b: any) => {
                                            const num = typeof b === 'object' ? b.number : b;
                                            return { label: `बूथ ${num}`, value: String(num) };
                                        })
                                    ]}
                                    selectedValue={filters.booth}
                                    onSelect={(val: any) => {
                                        const selectedNum = parseInt(val);
                                        let matchedName = 'सभी बूथ नाम';
                                        let validVillage = filters.village;
                                        if (!isNaN(selectedNum)) {
                                            const bObj = options.booths?.find((b: any) => typeof b === 'object' && b.number === selectedNum);
                                            if (bObj && bObj.name) {
                                                matchedName = bObj.name.replace(/^(?:भाग|बूथ|Booth)\s*\d+\s*[\-\:]\s*/i, '').trim();
                                            }
                                            if (Array.isArray(options.villageBooths)) {
                                                const matches = options.villageBooths.filter((vb: any) => vb.boothNumber === selectedNum).map((vb: any) => vb.village);
                                                if (matches.length > 0 && !matches.includes(filters.village)) {
                                                    validVillage = 'सभी गांव / वार्ड';
                                                }
                                            }
                                        }
                                        setFilters(prev => ({ ...prev, booth: val, boothName: matchedName, village: validVillage, page: 1 }));
                                    }}
                                    searchPlaceholder="बूथ संख्या खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 2. बूथ नाम (Booth Name) */}
                                <ClayFilterCard
                                    id="boothName"
                                    title="बूथ नाम"
                                    icon={<Building2 size={isMobile ? 13 : 15} color="#0284C7" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)"
                                    accentColor="#0284C7"
                                    accentBorder="#38BDF8"
                                    shadowColor="rgba(2, 132, 199, 0.22)"
                                    isActive={Boolean(filters.boothName && filters.boothName !== 'सभी बूथ नाम')}
                                    activeLabel={filters.boothName}
                                    options={[
                                        ...((isBoothManager && myBoothNum) ? [] : [{ label: 'सभी बूथ नाम', value: 'सभी बूथ नाम' }]),
                                        ...availableBooths.map((b: any) => {
                                            const rawName = typeof b === 'object' ? b.name : b;
                                            const nameClean = (rawName || '').replace(/^(?:भाग|बूथ|Booth)\s*\d+\s*[\-\:]\s*/i, '').trim();
                                            return nameClean ? { label: nameClean, value: nameClean } : null;
                                        }).filter(Boolean)
                                    ]}
                                    selectedValue={filters.boothName}
                                    onSelect={(val: any) => {
                                        let matchedNum = 'सभी बूथ';
                                        let validVillage = filters.village;
                                        if (val !== 'सभी बूथ नाम') {
                                            const bObj = options.booths?.find((b: any) => typeof b === 'object' && (b.name === val || b.name?.endsWith(val)));
                                            if (bObj && bObj.number) {
                                                matchedNum = String(bObj.number);
                                                const num = bObj.number;
                                                if (Array.isArray(options.villageBooths)) {
                                                    const matches = options.villageBooths.filter((vb: any) => vb.boothNumber === num).map((vb: any) => vb.village);
                                                    if (matches.length > 0 && !matches.includes(filters.village)) {
                                                        validVillage = 'सभी गांव / वार्ड';
                                                    }
                                                }
                                            }
                                        }
                                        setFilters(prev => ({ ...prev, boothName: val, booth: matchedNum, village: validVillage, page: 1 }));
                                    }}
                                    searchPlaceholder="बूथ नाम खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 3. गांव / वार्ड (Village / Ward) */}
                                <ClayFilterCard
                                    id="village"
                                    title="गांव / वार्ड"
                                    icon={<Home size={isMobile ? 13 : 15} color="#059669" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 100%)"
                                    accentColor="#059669"
                                    accentBorder="#34D399"
                                    shadowColor="rgba(5, 150, 105, 0.22)"
                                    isActive={Boolean(filters.village && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड')}
                                    activeLabel={filters.village}
                                    options={['सभी गांव / वार्ड', ...availableVillages].map(v => ({ label: v, value: v }))}
                                    selectedValue={filters.village}
                                    onSelect={(val: any) => {
                                        let validBooth = filters.booth;
                                        let validBoothName = filters.boothName;
                                        if (val !== 'सभी गांव' && val !== 'सभी गांव / वार्ड' && Array.isArray(options.villageBooths)) {
                                            const matchedBoothNums = options.villageBooths.filter((vb: any) => vb.village === val).map((vb: any) => vb.boothNumber);
                                            if (matchedBoothNums.length > 0 && selectedBoothNum && !matchedBoothNums.includes(selectedBoothNum)) {
                                                validBooth = 'सभी बूथ';
                                                validBoothName = 'सभी बूथ नाम';
                                            }
                                        }
                                        setFilters(prev => ({ ...prev, village: val, booth: validBooth, boothName: validBoothName, page: 1 }));
                                    }}
                                    searchPlaceholder="गांव / वार्ड खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 4. धर्म (Religion) */}
                                <ClayFilterCard
                                    id="religion"
                                    title="धर्म"
                                    icon={<Sparkles size={isMobile ? 13 : 15} color="#D97706" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)"
                                    accentColor="#D97706"
                                    accentBorder="#FBBF24"
                                    shadowColor="rgba(217, 119, 6, 0.22)"
                                    isActive={Boolean(filters.religion && filters.religion !== 'सभी धर्म')}
                                    activeLabel={filters.religion}
                                    options={['सभी धर्म', 'हिंदू', 'मुस्लिम', 'सिख', 'ईसाई', 'जैन', 'बौद्ध', 'अन्य'].map(r => ({ label: r, value: r }))}
                                    selectedValue={filters.religion}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, religion: val, page: 1 }))}
                                    searchPlaceholder="धर्म खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 5. वर्ग (Category) */}
                                <ClayFilterCard
                                    id="category"
                                    title="वर्ग"
                                    icon={<Layers size={isMobile ? 13 : 15} color="#7C3AED" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 100%)"
                                    accentColor="#7C3AED"
                                    accentBorder="#A78BFA"
                                    shadowColor="rgba(124, 58, 237, 0.22)"
                                    isActive={Boolean(filters.casteCategory && filters.casteCategory !== 'सभी वर्ग')}
                                    activeLabel={filters.casteCategory}
                                    options={['सभी वर्ग', 'सामान्य (General)', 'ओबीसी (OBC)', 'ईबीसी (EBC)', 'एससी (SC)', 'एसटी (ST)', 'अल्पसंख्यक (Minority)'].map(c => ({ label: c, value: c }))}
                                    selectedValue={filters.casteCategory}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, casteCategory: val, caste: 'सभी जाति', page: 1 }))}
                                    searchPlaceholder="वर्ग खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 6. जाति (Caste) */}
                                <ClayFilterCard
                                    id="caste"
                                    title="जाति"
                                    icon={<Users size={isMobile ? 13 : 15} color="#9333EA" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 100%)"
                                    accentColor="#9333EA"
                                    accentBorder="#C084FC"
                                    shadowColor="rgba(147, 51, 234, 0.22)"
                                    isActive={Boolean(filters.caste && filters.caste !== 'सभी जाति')}
                                    activeLabel={filters.caste}
                                    options={[
                                        { label: 'सभी जाति', value: 'सभी जाति' },
                                        ...(filters.casteCategory && filters.casteCategory !== 'सभी वर्ग' && CASTE_OPTIONS[filters.casteCategory]
                                            ? CASTE_OPTIONS[filters.casteCategory].map((c: string) => ({ label: c, value: c }))
                                            : filteredCastes.map((c: string) => ({ label: c, value: c }))
                                        )
                                    ]}
                                    selectedValue={filters.caste}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, caste: val, page: 1 }))}
                                    searchPlaceholder="जाति खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 7. उपजाति (Sub-Caste) */}
                                <ClayFilterCard
                                    id="subCaste"
                                    title="उपजाति"
                                    icon={<Network size={isMobile ? 13 : 15} color="#6366F1" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)"
                                    accentColor="#6366F1"
                                    accentBorder="#818CF8"
                                    shadowColor="rgba(99, 102, 241, 0.22)"
                                    isActive={Boolean(filters.subCaste && filters.subCaste !== 'सभी उपजाति')}
                                    activeLabel={filters.subCaste}
                                    options={['सभी उपजाति', ...availableSubCastes].map(s => ({ label: s, value: s }))}
                                    selectedValue={filters.subCaste}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, subCaste: val, page: 1 }))}
                                    searchPlaceholder="उपजाति / उपनाम खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    alignRight={!isMobile}
                                    isMobile={isMobile}
                                />

                                {/* 8. परिवार साइज़ (Family Size) */}
                                <ClayFilterCard
                                    id="family"
                                    title="परिवार"
                                    icon={<Users size={isMobile ? 13 : 15} color="#0D9488" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #CCFBF1 0%, #99F6E4 100%)"
                                    accentColor="#0D9488"
                                    accentBorder="#2DD4BF"
                                    shadowColor="rgba(13, 148, 136, 0.22)"
                                    isActive={Boolean(filters.familySize && filters.familySize !== 'सभी परिवार')}
                                    activeLabel={filters.familySize === '1-3' ? 'छोटा (1-3)' : filters.familySize === '4-6' ? 'मध्यम (4-6)' : filters.familySize === '7+' ? 'बड़ा (7+)' : filters.familySize}
                                    options={[
                                        { label: 'सभी परिवार साइज़', value: 'सभी परिवार' },
                                        { label: 'छोटा (1-3 सदस्य)', value: '1-3' },
                                        { label: 'मध्यम (4-6 सदस्य)', value: '4-6' },
                                        { label: 'बड़ा (7+ सदस्य)', value: '7+' }
                                    ]}
                                    selectedValue={filters.familySize}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, familySize: val, page: 1 }))}
                                    searchPlaceholder="परिवार साइज़ खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    alignRight={!isMobile}
                                    isMobile={isMobile}
                                />

                                {/* 9. आयु (Age) */}
                                <ClayFilterCard
                                    id="age"
                                    title="आयु"
                                    icon={<Cake size={isMobile ? 13 : 15} color="#F59E0B" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)"
                                    accentColor="#F59E0B"
                                    accentBorder="#FCD34D"
                                    shadowColor="rgba(245, 158, 11, 0.22)"
                                    isActive={Boolean(filters.ageFilter && filters.ageFilter !== 'सभी आयु')}
                                    activeLabel={filters.ageFilter === '18-24' ? '18-24' : filters.ageFilter === '25-35' ? '25-35' : filters.ageFilter === '36-60' ? '36-60' : filters.ageFilter === '60+' ? '60+' : filters.ageFilter}
                                    options={[
                                        { label: 'सभी आयु वर्ग', value: 'सभी आयु' },
                                        { label: '18-24 वर्ष (नौजवान)', value: '18-24' },
                                        { label: '25-35 वर्ष (युवा)', value: '25-35' },
                                        { label: '36-60 वर्ष (मध्यम)', value: '36-60' },
                                        { label: '60+ वर्ष (वरिष्ठ)', value: '60+' }
                                    ]}
                                    selectedValue={filters.ageFilter}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, ageFilter: val, page: 1 }))}
                                    searchPlaceholder="आयु वर्ग खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    alignRight={true}
                                    isMobile={isMobile}
                                />

                                {/* ROW 2: CARDS 10 TO 18 */}

                                {/* 10. लिंग (Gender) */}
                                <ClayFilterCard
                                    id="gender"
                                    title="लिंग"
                                    icon={<User size={isMobile ? 13 : 15} color="#E11D48" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #FFE4E6 0%, #FECDD3 100%)"
                                    accentColor="#E11D48"
                                    accentBorder="#FB7185"
                                    shadowColor="rgba(225, 29, 72, 0.22)"
                                    isActive={Boolean(filters.gender && filters.gender !== 'सभी')}
                                    activeLabel={filters.gender === 'M' ? 'पुरुष' : filters.gender === 'F' ? 'महिला' : filters.gender === 'O' ? 'अन्य' : ''}
                                    options={[
                                        { label: 'सभी लिंग', value: 'सभी' },
                                        { label: 'पुरुष (Male)', value: 'M' },
                                        { label: 'महिला (Female)', value: 'F' },
                                        { label: 'अन्य (Other)', value: 'O' }
                                    ]}
                                    selectedValue={filters.gender}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, gender: val, page: 1 }))}
                                    searchPlaceholder="लिंग खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 11. संपर्क (Contact Status) */}
                                <ClayFilterCard
                                    id="contact"
                                    title="संपर्क"
                                    icon={<PhoneCall size={isMobile ? 13 : 15} color="#16A34A" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)"
                                    accentColor="#16A34A"
                                    accentBorder="#4ADE80"
                                    shadowColor="rgba(22, 163, 74, 0.22)"
                                    isActive={Boolean(filters.contactStatus && filters.contactStatus !== 'सभी')}
                                    activeLabel={filters.contactStatus === 'Contacted' ? 'संपर्कित' : filters.contactStatus === 'Pending' ? 'बाकी' : ''}
                                    options={[
                                        { label: 'सभी संपर्क स्थिति', value: 'सभी' },
                                        { label: '🟢 संपर्कित (Contacted)', value: 'Contacted' },
                                        { label: '⏳ संपर्क बाकी (Pending)', value: 'Pending' }
                                    ]}
                                    selectedValue={filters.contactStatus}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, contactStatus: val, page: 1 }))}
                                    searchPlaceholder="संपर्क स्थिति खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    isMobile={isMobile}
                                />

                                {/* 12. पिछला मतदान (Past Vote) */}
                                <ClayFilterCard
                                    id="pastVote"
                                    title="पिछला मतदान"
                                    icon={<Vote size={isMobile ? 13 : 15} color="#DC2626" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%)"
                                    accentColor="#DC2626"
                                    accentBorder="#F87171"
                                    shadowColor="rgba(220, 38, 38, 0.22)"
                                    isActive={Boolean(filters.predictedPastVote && filters.predictedPastVote !== 'सभी')}
                                    activeLabel={filters.predictedPastVote}
                                    options={[
                                        { label: 'सभी पिछला मतदान', value: 'सभी' },
                                        { label: '🔴 सपा (SP) संभावित', value: 'SP' },
                                        { label: '🟠 भाजपा (BJP) संभावित', value: 'BJP' },
                                        { label: '🔵 बसपा (BSP) संभावित', value: 'BSP' },
                                        { label: '🟢 कांग्रेस (INC) संभावित', value: 'INC' },
                                        { label: '⚪ स्विंग / तटस्थ', value: 'SWING' }
                                    ]}
                                    selectedValue={filters.predictedPastVote}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, predictedPastVote: val, page: 1 }))}
                                    searchPlaceholder="पिछला मतदान खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    alignRight={!isMobile}
                                    isMobile={isMobile}
                                />

                                {/* 13. समर्थन (Support Status) */}
                                <ClayFilterCard
                                    id="status"
                                    title="समर्थन"
                                    icon={<Heart size={isMobile ? 13 : 15} color="#16A34A" strokeWidth={2.4} fill="#16A34A" fillOpacity={0.2} />}
                                    dishBg="linear-gradient(135deg, #DCFCE7 0%, #86EFAC 100%)"
                                    accentColor="#16A34A"
                                    accentBorder="#4ADE80"
                                    shadowColor="rgba(22, 163, 74, 0.22)"
                                    isActive={Boolean(filters.status && filters.status !== 'सभी स्थिति')}
                                    activeLabel={filters.status === 'Support' ? 'पक्ष' : filters.status === 'Neutral' ? 'न्यूट्रल' : filters.status === 'Oppose' ? 'विपक्ष' : ''}
                                    options={[
                                        { label: 'सभी समर्थन स्थिति', value: 'सभी स्थिति' },
                                        { label: '🟢 पक्ष (Support)', value: 'Support' },
                                        { label: '⚪ न्यूट्रल (Neutral)', value: 'Neutral' },
                                        { label: '🔴 विपक्ष (Oppose)', value: 'Oppose' }
                                    ]}
                                    selectedValue={filters.status}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, status: val, supportSubLayer: 'ALL', votedPartyId: '', page: 1 }))}
                                    searchPlaceholder="समर्थन स्थिति खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    alignRight={!isMobile}
                                    isMobile={isMobile}
                                />

                                {/* 14. मुखिया (Head of Family - Toggle) */}
                                <ClayFilterCard
                                    id="isHead"
                                    title="मुखिया"
                                    icon={<Crown size={isMobile ? 13 : 15} color="#EA580C" strokeWidth={2.4} fill={filters.isHead ? "#EA580C" : "none"} />}
                                    dishBg="linear-gradient(135deg, #FFEDD5 0%, #FED7AA 100%)"
                                    accentColor="#EA580C"
                                    accentBorder="#FB923C"
                                    shadowColor="rgba(234, 88, 12, 0.22)"
                                    isActive={Boolean(filters.isHead)}
                                    activeLabel="मुखिया"
                                    isToggle={true}
                                    onToggle={() => setFilters(prev => ({ ...prev, isHead: !prev.isHead, page: 1 }))}
                                    isMobile={isMobile}
                                />

                                {/* 15. दिव्यांग (PwD - Toggle) */}
                                <ClayFilterCard
                                    id="isPwD"
                                    title="दिव्यांग"
                                    icon={<Accessibility size={isMobile ? 13 : 15} color="#0284C7" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)"
                                    accentColor="#0284C7"
                                    accentBorder="#38BDF8"
                                    shadowColor="rgba(2, 132, 199, 0.22)"
                                    isActive={Boolean(filters.isPwD)}
                                    activeLabel="दिव्यांग"
                                    isToggle={true}
                                    onToggle={() => setFilters(prev => ({ ...prev, isPwD: !prev.isPwD, page: 1 }))}
                                    isMobile={isMobile}
                                />

                                {/* 16. प्रवासी (Outstation - Toggle) */}
                                <ClayFilterCard
                                    id="isOutstation"
                                    title="प्रवासी"
                                    icon={<Plane size={isMobile ? 13 : 15} color="#0D9488" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #CCFBF1 0%, #99F6E4 100%)"
                                    accentColor="#0D9488"
                                    accentBorder="#2DD4BF"
                                    shadowColor="rgba(13, 148, 136, 0.22)"
                                    isActive={Boolean(filters.isOutstation)}
                                    activeLabel="प्रवासी"
                                    isToggle={true}
                                    onToggle={() => setFilters(prev => ({ ...prev, isOutstation: !prev.isOutstation, page: 1 }))}
                                    isMobile={isMobile}
                                />

                                {/* 17. इन्फ्लुएंसर (Influencer - Toggle) */}
                                <ClayFilterCard
                                    id="isInfluencer"
                                    title="इन्फ्लुएंसर"
                                    icon={<Sparkles size={isMobile ? 13 : 15} color="#D97706" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)"
                                    accentColor="#D97706"
                                    accentBorder="#FBBF24"
                                    shadowColor="rgba(217, 119, 6, 0.22)"
                                    isActive={Boolean(filters.isInfluencer)}
                                    activeLabel="इन्फ्लुएंसर"
                                    isToggle={true}
                                    onToggle={() => setFilters(prev => ({ ...prev, isInfluencer: !prev.isInfluencer, page: 1 }))}
                                    isMobile={isMobile}
                                />

                                {/* 18. पिकअप आवश्यक (Needs Pickup - Toggle) */}
                                <ClayFilterCard
                                    id="needsPickup"
                                    title="पिकअप"
                                    icon={<Car size={isMobile ? 13 : 15} color="#4F46E5" strokeWidth={2.4} />}
                                    dishBg="linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)"
                                    accentColor="#4F46E5"
                                    accentBorder="#818CF8"
                                    shadowColor="rgba(79, 70, 229, 0.22)"
                                    isActive={Boolean(filters.needsPickup)}
                                    activeLabel="पिकअप"
                                    isToggle={true}
                                    onToggle={() => setFilters(prev => ({ ...prev, needsPickup: !prev.needsPickup, page: 1 }))}
                                    isMobile={isMobile}
                                />
                            </div>

                            {/* Dynamic Sublayer: Support Layer Options */}
                            {filters.status === 'Support' && (
                                <div style={{
                                    marginTop: '12px',
                                    background: '#F0FDF4',
                                    padding: '10px 14px',
                                    borderRadius: '14px',
                                    border: '1px solid #BBF7D0',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    flexWrap: 'wrap'
                                }}>
                                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#166534' }}>
                                        पक्ष लेयर:
                                    </span>
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        {[
                                            { val: 'ALL', label: 'सभी पक्ष समर्थक' },
                                            { val: 'BOTH', label: '👥 दोनों (पार्टी + प्रत्याशी)' },
                                            { val: 'PARTY', label: '🟢 केवल पार्टी समर्थक' },
                                            { val: 'CANDIDATE', label: '🔵 केवल प्रत्याशी समर्थक' }
                                        ].map(sub => (
                                            <button
                                                key={sub.val}
                                                type="button"
                                                onClick={() => setFilters(prev => ({ ...prev, supportSubLayer: sub.val, page: 1 }))}
                                                style={{
                                                    padding: '5px 10px',
                                                    borderRadius: '8px',
                                                    fontSize: '11px',
                                                    fontWeight: '800',
                                                    cursor: 'pointer',
                                                    border: (filters.supportSubLayer || 'ALL') === sub.val ? '1.5px solid #16A34A' : '1px solid #CBD5E1',
                                                    background: (filters.supportSubLayer || 'ALL') === sub.val ? '#DCFCE7' : '#FFFFFF',
                                                    color: (filters.supportSubLayer || 'ALL') === sub.val ? '#15803D' : '#334155'
                                                }}
                                            >
                                                {sub.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Dynamic Sublayer: Oppose Layer & Opposition Party Selection */}
                            {filters.status === 'Oppose' && (
                                <div style={{
                                    marginTop: '12px',
                                    background: '#FEF2F2',
                                    padding: '10px 14px',
                                    borderRadius: '14px',
                                    border: '1px solid #FECACA',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '8px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        <span style={{ fontSize: '12px', fontWeight: '800', color: '#991B1B' }}>
                                            विपक्ष लेयर:
                                        </span>
                                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                            {[
                                                { val: 'ALL', label: 'सभी विरोधी' },
                                                { val: 'BOTH', label: '👥 दोनों विरोधी' },
                                                { val: 'PARTY', label: '🔴 केवल पार्टी विरोधी' },
                                                { val: 'CANDIDATE', label: '🟠 केवल प्रत्याशी विरोधी' }
                                            ].map(sub => (
                                                <button
                                                    key={sub.val}
                                                    type="button"
                                                    onClick={() => setFilters(prev => ({ ...prev, supportSubLayer: sub.val, page: 1 }))}
                                                    style={{
                                                        padding: '5px 10px',
                                                        borderRadius: '8px',
                                                        fontSize: '11px',
                                                        fontWeight: '800',
                                                        cursor: 'pointer',
                                                        border: (filters.supportSubLayer || 'ALL') === sub.val ? '1.5px solid #DC2626' : '1px solid #CBD5E1',
                                                        background: (filters.supportSubLayer || 'ALL') === sub.val ? '#FEE2E2' : '#FFFFFF',
                                                        color: (filters.supportSubLayer || 'ALL') === sub.val ? '#B91C1C' : '#334155'
                                                    }}
                                                >
                                                    {sub.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div style={{ maxWidth: '320px' }}>
                                        <SearchableSelect
                                            icon={<Vote size={14} color="#DC2626" />}
                                            options={[
                                                { label: 'विपक्षी दल (सभी)', value: 'सभी पार्टियां' },
                                                ...(options.parties && options.parties.length > 0
                                                    ? options.parties.map((p: any) => ({ label: p.name, value: String(p.id) }))
                                                    : DEFAULT_OPPOSITION_PARTIES.map(p => ({ label: p.name, value: String(p.id) }))
                                                )
                                            ]}
                                            value={filters.votedPartyId || 'सभी पार्टियां'}
                                            onChange={(val) => setFilters(prev => ({ ...prev, votedPartyId: val, page: 1 }))}
                                            placeholder="विपक्षी दल"
                                            searchPlaceholder="पार्टी खोजें..."
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* 3. TAB CONTENT VIEWS */}
                {activeTab === 'households' ? (
                    <HouseholdsTabView
                        assemblyId={assemblyId}
                        filters={filters}
                        isMobile={isMobile}
                        onTotalCountChange={setHouseholdTotalCount}
                        onOpenVoterDetails={openVoterEditModal}
                    />
                ) : activeTab === 'map' ? (
                    <MapTabView
                        assemblyId={assemblyId}
                        filters={filters}
                        isMobile={isMobile}
                        onTotalCountChange={setMapPointsCount}
                        onOpenVoterDetails={openVoterEditModal}
                    />
                ) : activeTab === 'swipe' ? (
                    <div style={{ maxWidth: '640px', margin: '0 auto', minHeight: '520px' }}>
                        <VoterSwipeCardStack
                            voters={voters}
                            onSupportChange={async (voterId, status, currentVoter) => {
                                const supportStatus = status === 'FAVOR' ? 'Support' : status === 'OPPOSE' ? 'Oppose' : 'Neutral';
                                const targetVoter = currentVoter || voters.find(v => v.id === voterId);
                                if (targetVoter?.isHead && (supportStatus === 'Support' || supportStatus === 'Oppose')) {
                                    setFamilyPromptModal({ voter: targetVoter, status: supportStatus });
                                } else {
                                    await updateLocalVoter(voterId, { supportStatus });
                                    setVoters(prev => prev.map(p => p.id === voterId ? { ...p, supportStatus } : p));
                                    await updateVoterFeedback(voterId, { supportStatus });
                                }
                            }}
                            onEditVoter={openVoterEditModal}
                            onViewSlip={(v) => setSlipModalVoter(v)}
                            canDirectCall={true}
                            canWhatsAppSlip={true}
                            isMobile={isMobile}
                            onSwitchToTable={() => setActiveTab('voters')}
                        />
                    </div>
                ) : (
                    /* VOTERS TAB (Table / Cards + Pagination) */
                    <div>
                        {loading ? (
                            <div style={{ padding: '60px', textAlign: 'center', color: '#94A3B8' }}>
                                <Loader2 className="animate-spin" size={40} style={{ margin: '0 auto 16px', display: 'block' }} />
                                डेटा लोड हो रहा है...
                            </div>
                        ) : isMobile ? (
                            /* MOBILE CARD VIEW */
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {/* 📱 Mobile Swipe Action Helper Banner */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '8px 14px',
                                    background: 'linear-gradient(135deg, #F0FDF4 0%, #FEF2F2 100%)',
                                    borderRadius: '12px',
                                    border: '1px solid #E2E8F0',
                                    fontSize: '11.5px',
                                    color: '#334155',
                                    fontWeight: '800'
                                }}>
                                    <span style={{ color: '#15803D' }}>👉 दायें स्वाइप: समर्थक</span>
                                    <span style={{ color: '#B91C1C' }}>👈 बायें स्वाइप: विरोधी</span>
                                </div>
                                {voters.map((v) => {
                                    const isContacted = Boolean(
                                        (v.supportStatus && v.supportStatus !== 'Neutral') ||
                                        v.updatedByName ||
                                        (v.notes && v.notes.trim().length > 0)
                                    );

                                    return (
                                        <SwipeableVoterCard
                                            key={v.id}
                                            voter={v}
                                            onSwipeRight={(swiped) => handleVoterSwipe(swiped, 'Support')}
                                            onSwipeLeft={(swiped) => handleVoterSwipe(swiped, 'Oppose')}
                                        >
                                            <div style={{ background: '#1E293B', borderRadius: '16px', padding: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', border: '1px solid #334155' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                                <div>
                                                    <div
                                                        onClick={() => openVoterEditModal(v)}
                                                        style={{ fontSize: '16px', fontWeight: '800', color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', cursor: 'pointer' }}
                                                        title="एडिट करने के लिए क्लिक करें"
                                                    >
                                                        <span>{lang === 'hi' ? (v.nameHi || v.name) : (v.nameEn || v.name)} {v.age ? ` (${v.age})` : ''}</span>
                                                        {isContacted ? (
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#059669', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', boxShadow: '0 2px 4px rgba(5,150,105,0.3)' }}>
                                                                <CheckCircle size={12} fill="white" color="#059669" /> संपर्कित
                                                            </span>
                                                        ) : (
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#334155', color: '#CBD5E1', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '700' }}>
                                                                ⏳ संपर्क बाकी
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '2px' }}>
                                                        ({(v.relationType === 'Mother' || v.relationshipType === 'Mother') ? 'माता' : ((v.relationType === 'Husband' || v.relationshipType === 'Husband') ? 'पति' : 'पिता')}) - {lang === 'hi' ? (v.relativeNameHi || v.relativeName) : (v.relativeNameEn || v.relativeName)}
                                                    </div>
                                                    {v.updatedByName && (
                                                        <div style={{ fontSize: '11px', color: '#10B981', fontWeight: '700', marginTop: '2px' }}>
                                                            संपर्ककर्ता: {v.updatedByName}
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '800' }}>बूथ #{v.boothNumber}</div>
                                                    <div style={{ fontSize: '10px', color: '#64748B', fontFamily: 'monospace' }}>{v.epic}</div>
                                                </div>
                                            </div>

                                            <div style={{ marginBottom: '16px', fontSize: '12px', color: '#94A3B8' }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '4px', marginBottom: '4px' }}>
                                                    <MapPin size={10} style={{ marginTop: '2px', flexShrink: 0 }} />
                                                    <div>
                                                        <div style={{ color: '#E2E8F0', fontWeight: '500' }}>
                                                            {v.houseNumber ? `मकान संख्या- ${v.houseNumber}, ` : ''}{v.village || ''}
                                                        </div>
                                                        <div style={{ fontSize: '11px', marginTop: '1px' }}>
                                                            {v.area && v.village && v.area.startsWith(v.village)
                                                                ? v.area.substring(v.village.length).replace(/^[\s,]+/, '')
                                                                : (v.area || v.address || '').replace(/(?:Makan Number|मकान संख्या|मकान नं०|मकान नंबर)-\s*.*?,/, '').trim()}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                                    {v.mobile ? (
                                                        canDirectCall ? (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    window.location.href = `tel:${v.mobile.replace(/\D/g, '')}`;
                                                                    setActiveCallVoter(v);
                                                                }}
                                                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#059669', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 2px 4px rgba(5,150,105,0.3)' }}
                                                                title="कॉल करें व फीडबैक दर्ज करें"
                                                            >
                                                                <PhoneCall size={12} /> {v.mobile}
                                                            </button>
                                                        ) : (
                                                            <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700', padding: '3px 8px', background: '#1E293B', borderRadius: '6px', border: '1px solid #334155' }}>
                                                                📞 {v.mobile}
                                                            </span>
                                                        )
                                                    ) : (
                                                        <span style={{ fontSize: '11px', color: '#64748B' }}>फोन नहीं</span>
                                                    )}

                                                    {v.isHead && (
                                                        <span style={badgeStyle('#F59E0B')}>👑 मुखिया</span>
                                                    )}
                                                    {v.isOutstation && (
                                                        <span style={badgeStyle('#0284C7')}>✈️ {v.outstationCity ? `प्रवासी (${v.outstationCity})` : 'प्रवासी'}</span>
                                                    )}
                                                    {v.isInfluencer && (
                                                        <span style={badgeStyle('#D97706')}>🌟 {v.influencerDesignation || 'इन्फ्लुएंसर'} (+{v.influencerVoteImpact || 0})</span>
                                                    )}
                                                    {v.needsPickup && (
                                                        <span style={badgeStyle('#10B981')}>♿ पिकअप</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                {(() => {
                                                    const hasLiveOverride = (v.supportStatus && v.supportStatus !== 'Neutral') || v.votedPartyId;
                                                    const badge = hasLiveOverride ? getSupportBadgeInfo(v, options.parties) : (v.defaultSupport ? {
                                                        text: v.defaultSupport.badgeText,
                                                        bg: v.defaultSupport.badgeBg,
                                                        color: v.defaultSupport.badgeColor
                                                    } : {
                                                        text: '⚪ न्यूट्रल',
                                                        bg: '#F1F5F9',
                                                        color: '#64748B'
                                                    });

                                                    return (
                                                        <button
                                                            type="button"
                                                            onClick={() => setStatusModalVoter(v)}
                                                            style={{
                                                                flex: 1, padding: '10px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: '800',
                                                                border: 'none', 
                                                                background: badge.bg,
                                                                color: badge.color,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                <span>{badge.text}</span>
                                                                {!hasLiveOverride && <span style={{ fontSize: '9px', opacity: 0.75, background: 'rgba(0,0,0,0.06)', padding: '1px 5px', borderRadius: '4px' }}>अनुमानित</span>}
                                                            </span>
                                                            <span style={{ fontSize: '11px', opacity: 0.75 }}>बदलें ✎</span>
                                                        </button>
                                                    );
                                                })()}
                                                <button
                                                    onClick={() => openVoterEditModal(v)}
                                                    style={{ width: '44px', height: '44px', borderRadius: '12px', border: '1.5px solid #6366F1', background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)', color: '#A5B4FC', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(99, 102, 241, 0.25)' }}
                                                    title="एडिट करें"
                                                >
                                                    <Edit2 size={17} />
                                                </button>
                                            </div>
                                            </div>
                                        </SwipeableVoterCard>
                                    );
                                })}
                            </div>
                        ) : (
                            /* DESKTOP TABLE VIEW */
                            <div className="voter-table-container responsive-table-wrapper" style={{ background: '#1E293B', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                                <div style={{ overflowX: 'auto' }}>
                                    <table className="voter-table" style={{ width: '100%', minWidth: '1000px', borderCollapse: 'collapse', color: 'white' }}>
                                        <thead>
                                            <tr style={{ background: '#0F172A', borderBottom: '1px solid #334155', textAlign: 'left', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94A3B8' }}>
                                                <th style={{ padding: '16px' }}>नाम (NAME)</th>
                                                <th style={{ padding: '16px' }}>गांव/वार्ड</th>
                                                <th style={{ padding: '16px' }}>बूथ</th>
                                                <th style={{ padding: '16px' }}>EPIC</th>
                                                <th style={{ padding: '16px' }}>मोबाइल</th>
                                                <th style={{ padding: '16px' }}>समर्थन / पिछला मतदान</th>
                                                <th className="no-print" style={{ padding: '16px' }}>एक्शन</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {voters.map((v) => {
                                                const isContacted = Boolean(
                                                    (v.supportStatus && v.supportStatus !== 'Neutral') ||
                                                    v.updatedByName ||
                                                    (v.notes && v.notes.trim().length > 0)
                                                );

                                                return (
                                                    <tr key={v.id} style={{ borderBottom: '1px solid #334155', transition: 'background 0.2s', background: '#1E293B' }}
                                                        onMouseEnter={(e) => e.currentTarget.style.background = '#2C3E50'}
                                                        onMouseLeave={(e) => e.currentTarget.style.background = '#1E293B'}>

                                                        <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                            <div
                                                                onClick={() => openVoterEditModal(v)}
                                                                style={{ fontSize: '15px', fontWeight: '700', color: '#F8FAFC', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', cursor: 'pointer' }}
                                                                title="एडिट करने के लिए क्लिक करें"
                                                            >
                                                                <span>{lang === 'hi' ? (v.nameHi || v.name) : (v.nameEn || v.name)} {v.age ? ` (${v.age})` : ''}</span>
                                                                {isContacted ? (
                                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#059669', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', boxShadow: '0 2px 4px rgba(5,150,105,0.3)' }}>
                                                                        <CheckCircle size={12} fill="white" color="#059669" /> संपर्कित
                                                                    </span>
                                                                ) : (
                                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#334155', color: '#CBD5E1', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '700' }}>
                                                                        ⏳ संपर्क बाकी
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div style={{ fontSize: '13px', color: '#CBD5E1', marginBottom: '2px' }}>
                                                                ({(v.relationType === 'Mother' || v.relationshipType === 'Mother') ? 'माता' : ((v.relationType === 'Husband' || v.relationshipType === 'Husband') ? 'पति' : 'पिता')}) - {lang === 'hi' ? (v.relativeNameHi || v.relativeName) : (v.relativeNameEn || v.relativeName)}
                                                            </div>
                                                            {v.updatedByName && (
                                                                <div style={{ fontSize: '11px', color: '#10B981', fontWeight: '700', marginBottom: '2px' }}>
                                                                    संपर्ककर्ता: {v.updatedByName}
                                                                </div>
                                                            )}
                                                        {(v.area || v.address || v.village) && (
                                                            <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '2px', display: 'flex', alignItems: 'flex-start', gap: '4px' }}>
                                                                <MapPin size={10} style={{ marginTop: '2px', flexShrink: 0 }} />
                                                                <div>
                                                                    <div style={{ color: '#F8FAFC' }}>
                                                                        {v.houseNumber ? `मकान संख्या- ${v.houseNumber}, ` : ''}{lang === 'hi' ? (v.villageHi || v.village) : (v.villageEn || v.village)}
                                                                    </div>
                                                                    <div style={{ fontSize: '11px', marginTop: '1px' }}>
                                                                        {v.area && v.village && v.area.startsWith(v.village)
                                                                            ? v.area.substring(v.village.length).replace(/^[\s,]+/, '')
                                                                            : (v.area || v.address || '').replace(/(?:Makan Number|मकान संख्या|मकान नं०|मकान नंबर)-\s*.*?,/, '').trim()}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                        <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                                                            <span>परिवार- {v.familySize || 1} सदस्य</span>
                                                            {v.isHead && <span style={badgeStyle('#F59E0B')}>👑 मुखिया</span>}
                                                            {v.isOutstation && <span style={badgeStyle('#0284C7')}>✈️ {v.outstationCity ? `प्रवासी (${v.outstationCity})` : 'प्रवासी'}</span>}
                                                            {v.isInfluencer && <span style={badgeStyle('#D97706')}>🌟 {v.influencerDesignation || 'इन्फ्लुएंसर'} (+{v.influencerVoteImpact || 0})</span>}
                                                            {v.needsPickup && <span style={badgeStyle('#10B981')}>♿ पिकअप</span>}
                                                            {v.isPwD && <span style={{ ...badgeStyle('#EF4444') }}>PwD</span>}
                                                            {v.caste && <span style={{ ...badgeStyle('#3B82F6') }}>{v.caste}</span>}
                                                            {v.religion && <span style={{ ...badgeStyle('#8B5CF6') }}>{v.religion}</span>}
                                                        </div>
                                                    </td>

                                                    <td style={{ padding: '16px', verticalAlign: 'top', fontSize: '14px', color: '#E2E8F0' }}>{v.village}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', fontSize: '14px', fontWeight: '700', color: '#F8FAFC' }}>{v.boothNumber}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', fontSize: '13px', fontFamily: 'monospace', color: '#CBD5E1' }}>{v.epic}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', fontSize: '13px', color: '#F8FAFC' }}>
                                                        {v.mobile ? (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    window.location.href = `tel:${v.mobile.replace(/\D/g, '')}`;
                                                                    setActiveCallVoter(v);
                                                                }}
                                                                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#059669', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 2px 4px rgba(5,150,105,0.3)', whiteSpace: 'nowrap' }}
                                                                title="कॉल करें व फीडबैक दर्ज करें"
                                                            >
                                                                <PhoneCall size={13} /> {v.mobile}
                                                            </button>
                                                        ) : (
                                                            <span style={{ color: '#64748B', fontSize: '13px' }}>-</span>
                                                        )}
                                                    </td>

                                                    {/* 🗳️ समर्थन / पिछला मतदान Single Interactive Column */}
                                                    <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                        {(() => {
                                                            const hasLiveOverride = (v.supportStatus && v.supportStatus !== 'Neutral') || v.votedPartyId;
                                                            const badge = hasLiveOverride ? getSupportBadgeInfo(v, options.parties) : (v.defaultSupport ? {
                                                                text: v.defaultSupport.badgeText,
                                                                bg: v.defaultSupport.badgeBg,
                                                                color: v.defaultSupport.badgeColor
                                                            } : {
                                                                text: '⚪ न्यूट्रल',
                                                                bg: '#F1F5F9',
                                                                color: '#64748B'
                                                            });

                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setStatusModalVoter(v);
                                                                    }}
                                                                    style={{
                                                                        padding: '8px 12px',
                                                                        borderRadius: '10px',
                                                                        fontSize: '12px',
                                                                        fontWeight: '800',
                                                                        border: 'none',
                                                                        outline: 'none',
                                                                        cursor: 'pointer',
                                                                        background: badge.bg,
                                                                        color: badge.color,
                                                                        width: '100%',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'space-between',
                                                                        gap: '6px'
                                                                    }}
                                                                >
                                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                                        <span>{badge.text}</span>
                                                                        {!hasLiveOverride && <span style={{ fontSize: '9px', opacity: 0.75, background: 'rgba(0,0,0,0.06)', padding: '1px 5px', borderRadius: '4px' }}>अनुमानित</span>}
                                                                    </span>
                                                                    <span style={{ fontSize: '11px', opacity: 0.75 }}>✎</span>
                                                                </button>
                                                            );
                                                        })()}
                                                    </td>

                                                    <td className="no-print" style={{ padding: '16px', verticalAlign: 'top' }}>
                                                        <button
                                                            onClick={() => openVoterEditModal(v)}
                                                            style={{
                                                                padding: '7px 14px', borderRadius: '10px', border: '1.5px solid #6366F1',
                                                                background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)', color: '#4338CA', fontSize: '12px', fontWeight: '800', cursor: 'pointer',
                                                                display: 'flex', alignItems: 'center', gap: '5px',
                                                                boxShadow: '0 2px 6px rgba(99, 102, 241, 0.15)'
                                                            }}>
                                                            <Edit2 size={13} /> एडिट (Edit)
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                     {voters.length === 0 && !loading && (
                                         <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748B' }}>
                                             <div style={{ fontSize: '42px', marginBottom: '12px' }}>🔍</div>
                                             <div style={{ fontSize: '16px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                                 {filters.search ? `"${filters.search}" के लिए कोई मतदाता नहीं मिला` : 'कोई मतदाता नहीं मिला'}
                                             </div>
                                             <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '440px', margin: '0 auto 16px', lineHeight: 1.6 }}>
                                                 {filters.search 
                                                     ? (filters.booth !== 'सभी बूथ' || filters.village !== 'सभी गांव / वार्ड'
                                                         ? 'कृपया चेक करें कि क्या कोई फ़िल्टर (जैसे विशिष्ट बूथ या गाँव) लगा हुआ है। पूरे विधानसभा में खोजने के लिए नीचे दिए गए बटन से फ़िल्टर साफ़ करें।'
                                                         : 'नाम, EPIC कार्ड नंबर या स्पेलिंग की जांच करें।')
                                                     : 'दिए गए फ़िल्टर के अनुसार कोई मतदाता रिकॉर्ड उपलब्ध नहीं है।'}
                                             </p>
                                             {(filters.search || filters.booth !== 'सभी बूथ' || filters.village !== 'सभी गांव / वार्ड' || filters.caste !== 'सभी जाति') && (
                                                 <button
                                                     type="button"
                                                     onClick={() => setFilters(prev => ({
                                                         ...prev,
                                                         search: '',
                                                         booth: 'सभी बूथ',
                                                         boothName: 'सभी बूथ नाम',
                                                         village: 'सभी गांव / वार्ड',
                                                         caste: 'सभी जाति',
                                                         casteCategory: 'सभी वर्ग',
                                                         page: 1
                                                     }))}
                                                     style={{
                                                         padding: '8px 18px',
                                                         borderRadius: '10px',
                                                         background: '#EFF6FF',
                                                         color: '#2563EB',
                                                         border: '1px solid #BFDBFE',
                                                         fontWeight: '700',
                                                         fontSize: '13px',
                                                         cursor: 'pointer'
                                                     }}
                                                 >
                                                     फ़िल्टर साफ़ करें (Show All)
                                                 </button>
                                             )}
                                         </div>
                                     )}
                                </div>
                            </div>
                        )}

                        {/* Pagination */}
                        <div className="no-print" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '32px', marginBottom: '40px', flexWrap: 'wrap' }}>
                            <button
                                onClick={() => {
                                    setFilters(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }));
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                disabled={pagination.currentPage <= 1}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '12px',
                                    background: 'white',
                                    border: '1px solid #E2E8F0',
                                    fontWeight: '700',
                                    color: '#334155',
                                    cursor: pagination.currentPage <= 1 ? 'not-allowed' : 'pointer',
                                    opacity: pagination.currentPage <= 1 ? 0.5 : 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                ← {lang === 'hi' ? 'पिछला' : 'Previous'}
                            </button>
                            <div style={{ fontSize: '14px', fontWeight: '800', color: '#1E293B', background: '#F8FAFC', padding: '8px 16px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                                {lang === 'hi' ? 'पेज' : 'Page'} {pagination.currentPage} / {pagination.totalPages || 1}
                            </div>
                            <button
                                onClick={() => {
                                    setFilters(prev => ({ ...prev, page: (pagination.totalPages ? Math.min(pagination.totalPages, prev.page + 1) : prev.page + 1) }));
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                disabled={Boolean(pagination.totalPages && pagination.currentPage >= pagination.totalPages)}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '12px',
                                    background: '#2563EB',
                                    color: 'white',
                                    border: 'none',
                                    fontWeight: '700',
                                    cursor: (pagination.totalPages && pagination.currentPage >= pagination.totalPages) ? 'not-allowed' : 'pointer',
                                    opacity: (pagination.totalPages && pagination.currentPage >= pagination.totalPages) ? 0.5 : 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                {lang === 'hi' ? 'अगला' : 'Next'} →
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ADD VOTER MODAL */}
            {
                isAddModalOpen && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s' }}>
                        <div style={{ background: 'white', width: '90%', maxWidth: '600px', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', maxHeight: '90vh', overflowY: 'auto' }}>
                            <div style={{ padding: '24px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0F172A' }}>{lang === 'hi' ? 'नया वोटर जोड़ें' : 'Add New Voter'}</h2>
                                <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} color="#64748B" /></button>
                            </div>
                            <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

                                {/* Top Toggle: Has Card vs Make Card (3D Tactile Clay Style) */}
                                <div style={{
                                    display: 'flex',
                                    background: '#F1F5F9',
                                    padding: '6px',
                                    borderRadius: '16px',
                                    gap: '8px',
                                    border: '1px solid #E2E8F0',
                                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)'
                                }}>
                                    <button
                                        type="button"
                                        onClick={() => setAddVoterCardType('HAS_CARD')}
                                        style={{
                                            flex: 1,
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: addVoterCardType === 'HAS_CARD' ? '1.5px solid #0D9488' : '1px solid transparent',
                                            fontWeight: '900',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            background: addVoterCardType === 'HAS_CARD'
                                                ? 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)'
                                                : '#FFFFFF',
                                            color: addVoterCardType === 'HAS_CARD' ? '#FFFFFF' : '#475569',
                                            transition: 'all 0.15s ease',
                                            boxShadow: addVoterCardType === 'HAS_CARD'
                                                ? '0 6px 16px rgba(13, 148, 136, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.25)'
                                                : '0 1px 3px rgba(0,0,0,0.04)'
                                        }}
                                    >
                                        🪪 मतदाता कार्ड है
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAddVoterCardType('MAKE_CARD')}
                                        style={{
                                            flex: 1,
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: addVoterCardType === 'MAKE_CARD' ? '1.5px solid #2563EB' : '1px solid transparent',
                                            fontWeight: '900',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            background: addVoterCardType === 'MAKE_CARD'
                                                ? 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)'
                                                : '#FFFFFF',
                                            color: addVoterCardType === 'MAKE_CARD' ? '#FFFFFF' : '#475569',
                                            transition: 'all 0.15s ease',
                                            boxShadow: addVoterCardType === 'MAKE_CARD'
                                                ? '0 6px 16px rgba(37, 99, 235, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.25)'
                                                : '0 1px 3px rgba(0,0,0,0.04)'
                                        }}
                                    >
                                        ➕ मतदाता कार्ड बनवाना है
                                    </button>
                                </div>

                                {addVoterCardType === 'MAKE_CARD' && (
                                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '12px', padding: '10px 14px', fontSize: '12px', color: '#1E40AF', fontWeight: '700', lineHeight: '1.4' }}>
                                        ℹ️ यह रिकॉर्ड <b>निर्वाचन आयोग अपडेट (ECI में जुड़वाएं)</b> में भेजा जाएगा। जब वोटर आईडी कार्ड बन जाएगा, तो EPIC नंबर दर्ज करते ही यह सक्रिय मतदाता सूची में आ जाएगा।
                                    </div>
                                )}

                                <div>
                                    <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'मतदाता का नाम' : 'Voter Name'} <span style={{ color: '#DC2626' }}>*</span></label>
                                    <input style={inputStyle} placeholder={lang === 'hi' ? 'नाम लिखें...' : 'Type name...'} value={newVoter.name} onChange={(e) => setNewVoter({ ...newVoter, name: e.target.value })} />
                                </div>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'उम्र' : 'Age'}</label>
                                        <input style={inputStyle} placeholder="Eg. 25" type="number" value={newVoter.age} onChange={(e) => setNewVoter({ ...newVoter, age: e.target.value })} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'लिंग' : 'Gender'}</label>
                                        <select style={inputStyle} value={newVoter.gender} onChange={(e) => setNewVoter({ ...newVoter, gender: e.target.value })}>
                                            <option value="M">{lang === 'hi' ? 'पुरुष (Male)' : 'Male'}</option>
                                            <option value="F">{lang === 'hi' ? 'महिला (Female)' : 'Female'}</option>
                                        </select>
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                    <div>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'रिश्ता' : 'Relation'} <span style={{ color: '#DC2626' }}>*</span></label>
                                        <select style={inputStyle} value={newVoter.relationshipType} onChange={(e) => setNewVoter({ ...newVoter, relationshipType: e.target.value })}>
                                            <option value="">{lang === 'hi' ? '--चुनें--' : '--Select--'}</option>
                                            <option value="Father">{lang === 'hi' ? 'पिता (Father)' : 'Father'}</option>
                                            <option value="Husband">{lang === 'hi' ? 'पति (Husband)' : 'Husband'}</option>
                                            <option value="Mother">{lang === 'hi' ? 'माता (Mother)' : 'Mother'}</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'रिश्तेदार का नाम' : 'Relative Name'}</label>
                                        <input style={inputStyle} placeholder={lang === 'hi' ? 'नाम लिखें...' : 'Type relative name...'} value={newVoter.relativeName} onChange={(e) => setNewVoter({ ...newVoter, relativeName: e.target.value })} />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'मोबाइल नंबर' : 'Mobile Number'}</label>
                                        <input style={inputStyle} placeholder="9911..." value={newVoter.mobile} onChange={(e) => setNewVoter({ ...newVoter, mobile: e.target.value })} />
                                    </div>
                                    {addVoterCardType === 'HAS_CARD' ? (
                                        <div style={{ flex: 1 }}>
                                            <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'EPIC (वोटर आईडी)' : 'EPIC (Voter ID)'}</label>
                                            <input style={inputStyle} placeholder="XYZ123..." value={newVoter.epic} onChange={(e) => setNewVoter({ ...newVoter, epic: e.target.value })} />
                                        </div>
                                    ) : (
                                        <div style={{ flex: 1 }}>
                                            <label style={{ fontSize: '13px', fontWeight: '700', color: '#94A3B8', marginBottom: '8px', display: 'block' }}>EPIC (वोटर आईडी)</label>
                                            <div style={{ padding: '10px 14px', background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '12px', fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                                कार्ड बनने के बाद ECI द्वारा जारी होगा
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'गांव / वार्ड' : 'Village / Ward'}</label>
                                        <input style={inputStyle} placeholder={lang === 'hi' ? 'गांव / वार्ड का नाम' : 'Village / Ward name'} value={newVoter.village} onChange={(e) => setNewVoter({ ...newVoter, village: e.target.value })} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'बूथ संख्या' : 'Booth Number'}</label>
                                        <input style={inputStyle} disabled={isBoothManager} placeholder="Eg. 45" type="number" value={newVoter.boothNumber} onChange={(e) => setNewVoter({ ...newVoter, boothNumber: e.target.value })} />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'मकान नंबर' : 'House Number'}</label>
                                        <input style={inputStyle} placeholder="Eg. 12/B" value={newVoter.houseNumber} onChange={(e) => setNewVoter({ ...newVoter, houseNumber: e.target.value })} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'पता (Address)' : 'Address'}</label>
                                        <input style={inputStyle} placeholder={lang === 'hi' ? 'गली/मोहल्ला' : 'Full address'} value={newVoter.address} onChange={(e) => setNewVoter({ ...newVoter, address: e.target.value })} />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>वर्ग (Category)</label>
                                        <select
                                            style={inputStyle}
                                            value={newVoter.casteCategoryKey || ''}
                                            onChange={(e) => {
                                                const selectedKey = e.target.value;
                                                const dbCat = selectedKey.includes('OBC') ? 'OBC' : selectedKey.includes('SC') ? 'SC' : selectedKey.includes('ST') ? 'ST' : selectedKey.includes('Muslim') ? 'Muslim' : selectedKey.includes('General') ? 'General' : '';
                                                setNewVoter({ ...newVoter, casteCategoryKey: selectedKey, casteCategory: dbCat, caste: '' });
                                            }}
                                        >
                                            <option value="">--चुनें--</option>
                                            {Object.keys(CASTE_OPTIONS).map(k => <option key={k} value={k}>{k}</option>)}
                                        </select>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>जाति (Caste)</label>
                                        <select
                                            style={inputStyle}
                                            value={newVoter.caste || ''}
                                            disabled={!newVoter.casteCategoryKey}
                                            onChange={(e) => setNewVoter({ ...newVoter, caste: e.target.value })}
                                        >
                                            <option value="">--चुनें--</option>
                                            {newVoter.casteCategoryKey && CASTE_OPTIONS[newVoter.casteCategoryKey]?.map((c: string) => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '12px', display: 'block' }}>{lang === 'hi' ? 'वोटर का मूड (नजरिया)' : 'Voter Mood (Feedback)'}</label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        {['Support', 'Neutral', 'Oppose'].map((status) => (
                                            <button
                                                key={status}
                                                onClick={() => setNewVoter({ ...newVoter, supportStatus: status })}
                                                style={{
                                                    flex: 1,
                                                    padding: '12px',
                                                    borderRadius: '12px',
                                                    border: '2px solid',
                                                    borderColor: newVoter.supportStatus === status
                                                        ? (status === 'Support' ? '#22C55E' : status === 'Oppose' ? '#EF4444' : '#64748B')
                                                        : '#E2E8F0',
                                                    background: newVoter.supportStatus === status
                                                        ? (status === 'Support' ? '#DCFCE7' : status === 'Oppose' ? '#FEE2E2' : '#F1F5F9')
                                                        : 'white',
                                                    color: newVoter.supportStatus === status
                                                        ? (status === 'Support' ? '#166534' : status === 'Oppose' ? '#991B1B' : '#334155')
                                                        : '#64748B',
                                                    fontWeight: '700',
                                                    fontSize: '13px',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s'
                                                }}
                                            >
                                                {status === 'Support' ? (lang === 'hi' ? '✅ पक्ष (Favor)' : '✅ Favor') :
                                                    status === 'Oppose' ? (lang === 'hi' ? '❌ विपक्ष (Anti)' : '❌ Anti') :
                                                        (lang === 'hi' ? '⚪ न्यूट्रल' : '⚪ Neutral')}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <button
                                    disabled={isSaving}
                                    onClick={async () => {
                                        if (!newVoter.name || !newVoter.relationshipType) {
                                            alert(lang === 'hi' ? 'कृपया नाम और रिश्ता चुनें' : 'Please fill name and select relation');
                                            return;
                                        }
                                        setIsSaving(true);
                                        try {
                                            const eciStatusToUse = addVoterCardType === 'MAKE_CARD' ? 'NEW_REQUEST' : 'IN_LIST';
                                            await createVoter({ ...newVoter, eciStatus: eciStatusToUse, assemblyId });
                                            if (addVoterCardType === 'MAKE_CARD') {
                                                alert('मतदाता कार्ड बनवाने का अनुरोध दर्ज हो गया और निर्वाचन आयोग अपडेट (ECI में जुड़वाएं) में भेज दिया गया!');
                                            } else {
                                                alert(lang === 'hi' ? 'वोटर सफलतापूर्वक जोड़ा गया!' : 'Voter added successfully!');
                                            }
                                            setIsAddModalOpen(false);
                                            fetchVoters();
                                            setNewVoter({
                                                name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
                                                mobile: '', epic: '', village: '', boothNumber: isBoothManager ? newVoter.boothNumber : '', houseNumber: '', address: '',
                                                supportStatus: 'Neutral', caste: '', subCaste: ''
                                            });
                                        } catch (error: any) {
                                            console.error(error);
                                            alert(lang === 'hi' ? `वोटर बनाने में त्रुटि: ${error.message}` : `Error creating voter: ${error.message}`);
                                        } finally {
                                            setIsSaving(false);
                                        }
                                    }}
                                    style={{ background: addVoterCardType === 'MAKE_CARD' ? '#2563EB' : '#0D9488', color: 'white', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: '800', cursor: 'pointer', marginTop: '12px' }}>
                                    {isSaving ? (lang === 'hi' ? 'प्रक्रिया जारी है...' : 'Processing...') : (addVoterCardType === 'MAKE_CARD' ? '➕ ECI जुड़वाने हेतु अनुरोध भेजें' : (lang === 'hi' ? 'वोटर सुरक्षित करें' : 'Save Voter'))}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* ECI DELETION MODAL */}
            {
                deleteEciModalVoter && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                        <div style={{ background: 'white', width: '100%', maxWidth: '480px', borderRadius: '24px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Trash2 size={20} /> ECI से नाम हटवाएं
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                        {deleteEciModalVoter.name} (EPIC: {deleteEciModalVoter.epic || '-'})
                                    </p>
                                </div>
                                <button onClick={() => setDeleteEciModalVoter(null)} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}><X size={18} /></button>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                    विलोपन का कारण चुनें <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <select
                                    value={deleteReason}
                                    onChange={e => setDeleteReason(e.target.value)}
                                    style={{ ...inputStyle, width: '100%', padding: '12px', fontWeight: '700' }}
                                >
                                    <option value="मृत्यु (Deceased)">💀 मृत्यु (Deceased)</option>
                                    <option value="स्थान परिवर्तन (Shifted / Moved)">🚚 स्थान परिवर्तन (Shifted / Moved)</option>
                                    <option value="दोहरा या फर्जी मतदाता (Duplicate / Fake)">👥 दोहरा या फर्जी मतदाता (Duplicate / Fake)</option>
                                    <option value="वास्तविक मतदाता नहीं (Not Real Voter)">❓ वास्तविक मतदाता नहीं (Not Real Voter)</option>
                                    <option value="अन्य (Other)">📝 अन्य (Other)</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                    विवरण / टिप्पणी (वैकल्पिक)
                                </label>
                                <textarea
                                    placeholder="उदा. 2 वर्ष पूर्व निधन हो चुका है..."
                                    value={deleteNotes}
                                    onChange={e => setDeleteNotes(e.target.value)}
                                    style={{ ...inputStyle, width: '100%', padding: '12px', height: '70px', resize: 'none' }}
                                />
                            </div>

                            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', padding: '12px', borderRadius: '12px', marginBottom: '20px', fontSize: '12px', color: '#991B1B' }}>
                                ⚠️ यह अनुरोध सीधे <b>निर्वाचन आयोग अपडेट (ECI से हटवाएं)</b> सेक्शन में भेज दिया जाएगा।
                            </div>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setDeleteEciModalVoter(null)}
                                    style={{ flex: 1, padding: '12px', border: '1px solid #CBD5E1', background: 'white', borderRadius: '12px', fontWeight: '700', color: '#64748B', cursor: 'pointer' }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="button"
                                    disabled={isSubmittingEciDelete}
                                    onClick={async () => {
                                        setIsSubmittingEciDelete(true);
                                        try {
                                            const voterToDelete = deleteEciModalVoter;
                                            const res = await requestEciDeletion(voterToDelete.id, deleteReason, deleteNotes);
                                            alert(res.message || 'सफलतापूर्वक ECI से हटवाने हेतु दर्ज किया गया!');
                                            setDeleteEciModalVoter(null);
                                            setDeleteNotes('');
                                            // Immediately remove from current UI state
                                            setVoters(prev => prev.filter(v => v.id !== voterToDelete.id));
                                            setPagination(prev => ({ ...prev, totalCount: Math.max(0, (prev?.totalCount || 1) - 1) }));
                                            // Remove from local IndexedDB storage
                                            try {
                                                await deleteLocalVoter(voterToDelete.id);
                                            } catch (err) {
                                                console.warn('[IndexedDB] delete error:', err);
                                            }
                                            fetchVoters();
                                        } catch (e: any) {
                                            alert(e.message || 'त्रुटि हुई।');
                                        } finally {
                                            setIsSubmittingEciDelete(false);
                                        }
                                    }}
                                    style={{ flex: 2, padding: '12px', background: '#DC2626', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                >
                                    {isSubmittingEciDelete ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />} ECI से हटाने का अनुरोध भेजें
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* SEPARATE FROM FAMILY MODAL */}
            {
                separateModalVoter && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                        <div style={{ background: 'white', width: '100%', maxWidth: '480px', borderRadius: '24px', padding: '28px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#B45309', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Home size={20} /> परिवार से अलग करें (नया परिवार बनाएं)
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                        {separateModalVoter.name} (EPIC: {separateModalVoter.epic || '-'})
                                    </p>
                                </div>
                                <button onClick={() => setSeparateModalVoter(null)} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}><X size={18} /></button>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                    अलग करने का कारण चुनें <span style={{ color: '#DC2626' }}>*</span>
                                </label>
                                <select
                                    value={separateReason}
                                    onChange={e => setSeparateReason(e.target.value)}
                                    style={{ ...inputStyle, width: '100%', padding: '12px', fontWeight: '700' }}
                                >
                                    <option value="पारिवारिक बंटवारा / अलग मकान (Family Division)">🏠 पारिवारिक बंटवारा / अलग मकान</option>
                                    <option value="विवाह / ससुराल गमन (Married / Moved to In-laws)">💍 विवाह / ससुराल गमन</option>
                                    <option value="रोजगार / अन्यत्र प्रवास (Job / Migration)">💼 रोजगार / अन्यत्र प्रवास</option>
                                    <option value="गलत मैपिंग सुधार (Incorrect Mapping Correction)">✏️ गलत मैपिंग सुधार</option>
                                    <option value="अन्य (Other)">📝 अन्य (Other)</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                    नया मकान नंबर (New House Number)
                                </label>
                                <input
                                    placeholder="उदा. 1/A या 12..."
                                    value={separateNewHouse}
                                    onChange={e => setSeparateNewHouse(e.target.value)}
                                    style={{ ...inputStyle, width: '100%', padding: '12px' }}
                                />
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                    विवरण / टिप्पणी (वैकल्पिक)
                                </label>
                                <textarea
                                    placeholder="उदा. भाई से अलग मकान में रहने लगे हैं..."
                                    value={separateNotes}
                                    onChange={e => setSeparateNotes(e.target.value)}
                                    style={{ ...inputStyle, width: '100%', padding: '12px', height: '60px', resize: 'none' }}
                                />
                            </div>

                            <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', padding: '12px', borderRadius: '12px', marginBottom: '20px', fontSize: '12px', color: '#92400E' }}>
                                ℹ️ अलग करने पर यह सदस्य अपने <b>नए परिवार का मुखिया (Head)</b> बन जाएगा, और पुराने परिवार का मुखिया यथावत रहेगा।
                            </div>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setSeparateModalVoter(null)}
                                    style={{ flex: 1, padding: '12px', border: '1px solid #CBD5E1', background: 'white', borderRadius: '12px', fontWeight: '700', color: '#64748B', cursor: 'pointer' }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="button"
                                    disabled={isSeparating}
                                    onClick={handleConfirmSeparate}
                                    style={{ flex: 2, padding: '12px', background: '#D97706', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                >
                                    {isSeparating ? <Loader2 className="animate-spin" size={16} /> : <Home size={16} />} अलग करें और नया परिवार बनाएं
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* 🌟 3-PAGE DIRECT EDIT VOTER MODAL */}
            {
                viewVoter && (
                    <div 
                        onClick={(e) => e.stopPropagation()}
                        style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s', padding: isMobile ? '8px' : '16px' }}
                    >
                        <div 
                            onClick={(e) => e.stopPropagation()}
                            style={{ position: 'relative', background: '#0F172A', color: '#F8FAFC', width: '100%', maxWidth: '860px', borderRadius: isMobile ? '16px' : '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.08)', maxHeight: isMobile ? '96vh' : '92vh', border: '1px solid #334155' }}
                        >
                            {/* Top-Right Absolute Close Button */}
                            <button 
                                onClick={() => { setViewVoter(null); setIsEditing(false); }} 
                                title={lang === 'hi' ? 'बंद करें' : 'Close'} 
                                style={{ position: 'absolute', top: '14px', right: '14px', zIndex: 50, background: '#1E293B', border: '1px solid #334155', width: '34px', height: '34px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.3)', transition: 'all 0.2s' }}
                            >
                                <X size={18} color="#94A3B8" />
                            </button>

                            {/* Header: Voter Name & Actions */}
                            <div style={{ padding: isMobile ? '14px 44px 12px 14px' : '18px 56px 14px 20px', borderBottom: '1px solid #1E293B', background: '#0F172A' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                            <h2 style={{ fontSize: isMobile ? '17px' : '20px', fontWeight: '950', color: '#F8FAFC', margin: 0 }}>
                                                {lang === 'hi' ? (viewVoter.nameHi || viewVoter.name) : (viewVoter.nameEn || viewVoter.name)}
                                            </h2>
                                            {viewVoter.age && (
                                                <span style={{ fontSize: '11px', background: '#1E293B', color: '#94A3B8', border: '1px solid #334155', padding: '2px 8px', borderRadius: '8px', fontWeight: '800' }}>
                                                    {viewVoter.age} {lang === 'hi' ? 'वर्ष' : 'yrs'} {viewVoter.gender ? `(${viewVoter.gender})` : ''}
                                                </span>
                                            )}
                                            {viewVoter.isHead && (
                                                <span style={{ fontSize: '11px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '2px 8px', borderRadius: '8px', fontWeight: '900' }}>
                                                    👑 {lang === 'hi' ? 'मुखिया' : 'Head'}
                                                </span>
                                            )}
                                        </div>
                                        <div style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '600', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span>EPIC: <b style={{ fontFamily: 'monospace', color: '#818CF8' }}>{viewVoter.epic || (lang === 'hi' ? 'उपलब्ध नहीं' : 'N/A')}</b></span>
                                            <span>•</span>
                                            <span>{lang === 'hi' ? `बूथ #${viewVoter.boothNumber}` : `Booth #${viewVoter.boothNumber}`}</span>
                                        </div>
                                    </div>

                                    {/* Action Buttons: Slip & ECI */}
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                        <button
                                            type="button"
                                            onClick={() => setSlipModalVoter(viewVoter)}
                                            style={{ ...glassButtonStyle, background: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '6px 10px', fontSize: '11.5px', borderRadius: '10px' }}
                                        >
                                            <Printer size={13} /> {lang === 'hi' ? '🖨️ पर्ची' : '🖨️ Slip'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDeleteEciModalVoter(viewVoter);
                                                setViewVoter(null);
                                            }}
                                            style={{ ...glassButtonStyle, background: 'rgba(239, 68, 68, 0.15)', color: '#F87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '6px 10px', fontSize: '11.5px', borderRadius: '10px' }}
                                        >
                                            <Trash2 size={13} /> {lang === 'hi' ? 'ECI से हटाएं' : 'Delete ECI'}
                                        </button>
                                    </div>
                                </div>

                                {/* 🌟 3 TABS SWITCHER - NO NUMBERS */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(3, 1fr)',
                                    gap: '6px',
                                    background: '#1E293B',
                                    padding: '4px',
                                    borderRadius: '12px',
                                    marginTop: '12px',
                                    border: '1px solid #334155'
                                }}>
                                    {[
                                        { key: 'personal', label: lang === 'hi' ? 'व्यक्तिगत व इतिहास' : 'Personal & History', icon: <User size={14} /> },
                                        { key: 'family', label: lang === 'hi' ? `परिवार (${viewVoter.family?.length || 0})` : `Family (${viewVoter.family?.length || 0})`, icon: <Users size={14} /> },
                                        { key: 'tags_ops', label: lang === 'hi' ? 'चुनावी स्थिति व टैग' : 'Election & Tags', icon: <Tag size={14} /> },
                                    ].map(t => {
                                        const isActive = activeVoterModalTab === t.key;
                                        return (
                                            <button
                                                key={t.key}
                                                type="button"
                                                onClick={() => setActiveVoterModalTab(t.key as any)}
                                                style={{
                                                    padding: '8px 6px',
                                                    borderRadius: '8px',
                                                    border: isActive ? '1px solid #6366F1' : '1px solid transparent',
                                                    background: isActive
                                                        ? 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)'
                                                        : 'transparent',
                                                    color: isActive ? '#FFFFFF' : '#94A3B8',
                                                    fontWeight: '800',
                                                    fontSize: isMobile ? '11px' : '12.5px',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '5px',
                                                    boxShadow: isActive
                                                        ? '0 4px 12px rgba(79, 70, 229, 0.35)'
                                                        : 'none',
                                                    transition: 'all 0.15s ease'
                                                }}
                                            >
                                                {t.icon}
                                                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Modal Body: Tab Contents */}
                            <div style={{ padding: isMobile ? '12px' : '20px', overflowY: 'auto', flex: 1, minHeight: '360px', background: '#0B1120' }}>
                                {/* PAGE 1: PERSONAL INFORMATION & AUDIT HISTORY */}
                                {activeVoterModalTab === 'personal' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                        {/* Personal Inputs Grid */}
                                        <div style={{ background: '#1E293B', borderRadius: '14px', border: '1px solid #334155', padding: isMobile ? '14px' : '18px' }}>
                                            <h4 style={{ fontWeight: '900', margin: '0 0 14px 0', color: '#F1F5F9', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <User size={15} color="#818CF8" /> {lang === 'hi' ? 'मतदाता व्यक्तिगत जानकारी' : 'Voter Personal Information'}
                                            </h4>
                                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                                                <div style={{ gridColumn: isMobile ? 'span 1' : 'span 2' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'पूरा नाम' : 'FULL NAME'}</label>
                                                        {!editData.name && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.name)} placeholder={lang === 'hi' ? "पूरा नाम दर्ज करें..." : "Enter full name..."} value={editData.name || ''} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'सम्बन्धी का नाम' : 'RELATIVE NAME'}</label>
                                                        {!editData.relativeName && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.relativeName)} placeholder={lang === 'hi' ? "सम्बन्धी का नाम..." : "Relative's name..."} value={editData.relativeName || ''} onChange={(e) => setEditData({ ...editData, relativeName: e.target.value })} />
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'मतदाता पहचान पत्र (EPIC)' : 'EPIC NUMBER'}</label>
                                                        {!editData.epic && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.epic)} placeholder={lang === 'hi' ? "मतदाता पहचान पत्र संख्या..." : "EPIC Number..."} value={editData.epic || ''} onChange={(e) => setEditData({ ...editData, epic: e.target.value })} />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8', display: 'block', marginBottom: '4px' }}>{lang === 'hi' ? 'सम्बन्ध' : 'RELATION'}</label>
                                                    <select style={getEditFieldStyle(editData.relationType)} value={editData.relationType || 'Father'} onChange={(e) => setEditData({ ...editData, relationType: e.target.value })}>
                                                        <option value="Father">{lang === 'hi' ? 'पिता' : 'Father'}</option>
                                                        <option value="Husband">{lang === 'hi' ? 'पति' : 'Husband'}</option>
                                                        <option value="Mother">{lang === 'hi' ? 'माता' : 'Mother'}</option>
                                                        <option value="Other">{lang === 'hi' ? 'अन्य' : 'Other'}</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'उम्र' : 'AGE'}</label>
                                                        {!editData.age && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.age)} type="number" placeholder={lang === 'hi' ? "उम्र..." : "Age..."} value={editData.age || ''} onChange={(e) => setEditData({ ...editData, age: e.target.value })} />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8', display: 'block', marginBottom: '4px' }}>{lang === 'hi' ? 'लिंग' : 'GENDER'}</label>
                                                    <select style={getEditFieldStyle(editData.gender)} value={editData.gender || 'M'} onChange={(e) => setEditData({ ...editData, gender: e.target.value })}>
                                                        <option value="M">{lang === 'hi' ? 'पुरुष' : 'Male'}</option>
                                                        <option value="F">{lang === 'hi' ? 'महिला' : 'Female'}</option>
                                                        <option value="O">{lang === 'hi' ? 'अन्य' : 'Other'}</option>
                                                    </select>
                                                </div>
                                                <div style={{ gridColumn: isMobile ? 'span 1' : 'span 2' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'मोबाइल नंबर' : 'MOBILE NUMBER'}</label>
                                                        {!editData.mobile && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त (जरूरी)' : 'Blank (Req)'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.mobile)} placeholder={lang === 'hi' ? "मोबाइल नंबर दर्ज करें (उदा. 9876543210)..." : "Enter mobile number..."} value={editData.mobile || ''} onChange={(e) => setEditData({ ...editData, mobile: e.target.value })} />
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'मकान संख्या' : 'HOUSE NO'}</label>
                                                        {!editData.houseNumber && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.houseNumber)} placeholder={lang === 'hi' ? "मकान संख्या..." : "House number..."} value={editData.houseNumber || ''} onChange={(e) => setEditData({ ...editData, houseNumber: e.target.value })} />
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'गांव / वार्ड' : 'VILLAGE / WARD'}</label>
                                                        {!editData.village && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <input style={getEditFieldStyle(editData.village)} placeholder={lang === 'hi' ? "गांव या वार्ड..." : "Village or ward..."} value={editData.village || ''} onChange={(e) => setEditData({ ...editData, village: e.target.value })} />
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'वर्ग' : 'CATEGORY'}</label>
                                                        {!editData.casteCategoryKey && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <select
                                                        style={getEditFieldStyle(editData.casteCategoryKey)}
                                                        value={editData.casteCategoryKey || ''}
                                                        onChange={(e) => {
                                                            const selectedKey = e.target.value;
                                                            const dbCat = selectedKey.includes('OBC') ? 'OBC' : selectedKey.includes('SC') ? 'SC' : selectedKey.includes('ST') ? 'ST' : selectedKey.includes('Muslim') ? 'Muslim' : selectedKey.includes('General') ? 'General' : '';
                                                            setEditData({ ...editData, casteCategoryKey: selectedKey, casteCategory: dbCat, caste: '' });
                                                        }}
                                                    >
                                                        <option value="">{lang === 'hi' ? '--वर्ग चुनें--' : '--Select Category--'}</option>
                                                        {Object.keys(CASTE_OPTIONS).map(k => <option key={k} value={k}>{k}</option>)}
                                                    </select>
                                                </div>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'जाति' : 'CASTE'}</label>
                                                        {!editData.caste && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                    </div>
                                                    <select
                                                        style={getEditFieldStyle(editData.caste)}
                                                        value={isCustomCaste ? 'अन्य' : (editData.caste || '')}
                                                        disabled={!editData.casteCategoryKey}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            if (val === 'अन्य') {
                                                                setIsCustomCaste(true);
                                                                setEditData({ ...editData, caste: 'अन्य' });
                                                            } else {
                                                                setIsCustomCaste(false);
                                                                setCustomCasteInput('');
                                                                setEditData({ ...editData, caste: val });
                                                            }
                                                        }}
                                                    >
                                                        <option value="">{lang === 'hi' ? '--जाति चुनें--' : '--Select Caste--'}</option>
                                                        {editData.casteCategoryKey && (dynamicCasteOptions[editData.casteCategoryKey] || CASTE_OPTIONS[editData.casteCategoryKey])?.map((c: string) => (
                                                            <option key={c} value={c}>{c}</option>
                                                        ))}
                                                        {editData.caste && editData.caste !== 'अन्य' && editData.casteCategoryKey && !(dynamicCasteOptions[editData.casteCategoryKey] || CASTE_OPTIONS[editData.casteCategoryKey])?.includes(editData.caste) && (
                                                            <option value={editData.caste}>{editData.caste}</option>
                                                        )}
                                                    </select>
                                                    {(isCustomCaste || editData.caste === 'अन्य') && (
                                                        <div style={{ marginTop: '8px' }}>
                                                            <input
                                                                type="text"
                                                                style={{
                                                                    ...getEditFieldStyle(customCasteInput),
                                                                    width: '100%',
                                                                    borderColor: '#3B82F6',
                                                                    background: 'rgba(59, 130, 246, 0.1)',
                                                                    fontWeight: '700'
                                                                }}
                                                                placeholder={lang === 'hi' ? "✍️ नई जाति का नाम टाइप करें..." : "✍️ Enter new caste name..."}
                                                                value={customCasteInput}
                                                                onChange={(e) => setCustomCasteInput(e.target.value)}
                                                                autoFocus
                                                            />
                                                            <div style={{ fontSize: '11px', color: '#60A5FA', marginTop: '4px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                ✨ {lang === 'hi' ? 'यह जाति सिस्टम में सुरक्षित हो जाएगी ताकि आगे भी दिखे।' : 'This caste will be saved for future use.'}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Worker Change History / Audit Trail */}
                                        <div style={{ background: '#1E293B', padding: isMobile ? '14px' : '18px', borderRadius: '14px', border: '1px solid #334155' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                                <h4 style={{ fontWeight: '900', margin: 0, color: '#F1F5F9', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                                                    <History size={16} color="#818CF8" /> {lang === 'hi' ? 'बदलाव इतिहास' : 'Change History'}
                                                </h4>
                                                <span style={{ fontSize: '11px', fontWeight: '800', background: voterHistoryLogs.length > 0 ? 'rgba(59, 130, 246, 0.15)' : '#0F172A', color: voterHistoryLogs.length > 0 ? '#60A5FA' : '#94A3B8', padding: '3px 10px', borderRadius: '12px', border: '1px solid #334155' }}>
                                                    {voterHistoryLogs.length > 0 ? (lang === 'hi' ? `${voterHistoryLogs.length} बार अपडेट हुआ` : `${voterHistoryLogs.length} updates`) : (lang === 'hi' ? 'कोई बदलाव नहीं' : 'No changes')}
                                                </span>
                                            </div>

                                            {isLoadingHistory ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', color: '#94A3B8', fontSize: '12px' }}>
                                                    <Loader2 className="animate-spin" size={14} /> {lang === 'hi' ? 'बदलाव इतिहास लोड हो रहा है...' : 'Loading history...'}
                                                </div>
                                            ) : voterHistoryLogs.length === 0 ? (
                                                <div style={{ padding: '14px', background: '#0F172A', borderRadius: '10px', border: '1px solid #334155', color: '#94A3B8', fontSize: '12.5px', textAlign: 'center', fontStyle: 'italic' }}>
                                                    {lang === 'hi' ? 'कार्यकर्ताओं द्वारा अभी तक इस मतदाता के रिकॉर्ड में कोई बदलाव नहीं किया गया है।' : 'No modifications recorded for this voter yet.'}
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                                                    {voterHistoryLogs.map((log: any) => (
                                                        <div key={log.id} style={{ background: '#0F172A', padding: '12px 14px', borderRadius: '10px', border: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                    <span style={{ fontWeight: '800', fontSize: '13px', color: '#F1F5F9' }}>
                                                                        👤 {log.userName}
                                                                    </span>
                                                                    <span style={{ fontSize: '10px', fontWeight: '800', background: '#1E293B', color: '#94A3B8', border: '1px solid #334155', padding: '2px 6px', borderRadius: '6px' }}>
                                                                        {log.userRole || (lang === 'hi' ? 'कार्यकर्ता' : 'Worker')}
                                                                    </span>
                                                                    {log.userMobile && (
                                                                        <span style={{ fontSize: '11px', color: '#64748B' }}>
                                                                            ({log.userMobile})
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                                                                    🕒 {log.createdAt ? new Date(log.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                                                </span>
                                                            </div>
                                                            <div style={{ fontSize: '12px', color: '#CBD5E1', fontWeight: '600' }}>
                                                                📝 {log.details}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* PAGE 2: FAMILY DETAILS & HEAD OF FAMILY */}
                                {activeVoterModalTab === 'family' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                        {/* Family Head Status Box */}
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: viewVoter.isHead ? 'rgba(245, 158, 11, 0.1)' : '#1E293B', borderRadius: '14px', border: viewVoter.isHead ? '1.5px solid rgba(245, 158, 11, 0.4)' : '1px solid #334155' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <span style={{ fontSize: '24px' }}>👑</span>
                                                <div>
                                                    <div style={{ fontSize: '14px', fontWeight: '900', color: viewVoter.isHead ? '#FBBF24' : '#F1F5F9' }}>
                                                        {viewVoter.isHead ? (lang === 'hi' ? 'यह मतदाता परिवार का मुखिया है' : 'Head of Family') : (lang === 'hi' ? 'सामान्य सदस्य' : 'Family Member')}
                                                    </div>
                                                    {viewVoter.isHead && (
                                                        <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                                                            {lang === 'hi' ? 'इस परिवार के मुख्य संपर्क व्यक्ति' : 'Main contact person of this family'}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            {!viewVoter.isHead && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSetHeadAction(viewVoter.id)}
                                                    style={{ background: '#F59E0B', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', boxShadow: '0 3px 8px rgba(245, 158, 11, 0.35)' }}
                                                >
                                                    👑 {lang === 'hi' ? 'मुखिया बनाएं' : 'Set as Head'}
                                                </button>
                                            )}
                                        </div>

                                        {/* Family Search to Add Member */}
                                        <div style={{ background: '#1E293B', borderRadius: '14px', border: '1px solid #334155', padding: isMobile ? '14px' : '18px' }}>
                                            <h4 style={{ fontWeight: '900', margin: '0 0 12px 0', color: '#F1F5F9', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <UserPlus size={15} color="#818CF8" /> {lang === 'hi' ? 'परिवार में नया सदस्य जोड़ें' : 'Add Family Member'}
                                            </h4>
                                            <div style={{ position: 'relative' }}>
                                                <Search size={15} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
                                                <input
                                                    placeholder={lang === 'hi' ? "नाम या EPIC नंबर लिखकर खोजें..." : "Search by name or EPIC..."}
                                                    value={familySearch}
                                                    onChange={(e) => handleFamilySearch(e.target.value)}
                                                    style={{ ...getEditFieldStyle(familySearch), padding: '10px 10px 10px 36px', fontSize: '12.5px' }}
                                                />
                                                {familyResults.length > 0 && (
                                                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#1E293B', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', borderRadius: '12px', zIndex: 30, marginTop: '4px', border: '1px solid #334155', maxHeight: '200px', overflowY: 'auto' }}>
                                                        {familyResults.map(r => (
                                                            <div key={r.id} onClick={() => handleAddToFamilyAction(r.id)} style={{ padding: '10px 14px', borderBottom: '1px solid #334155', cursor: 'pointer', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                <div>
                                                                    <div style={{ fontWeight: '800', color: '#F8FAFC' }}>{r.name}</div>
                                                                    <div style={{ fontSize: '11px', color: '#94A3B8' }}>{r.relativeName} | {lang === 'hi' ? `बूथ ${r.boothNumber}` : `Booth ${r.boothNumber}`} | {r.epic}</div>
                                                                </div>
                                                                <span style={{ fontSize: '11px', color: '#818CF8', fontWeight: '800', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)', padding: '3px 8px', borderRadius: '6px' }}>+ {lang === 'hi' ? 'जोड़ें' : 'Add'}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Family Members List */}
                                        <div style={{ background: '#1E293B', borderRadius: '14px', border: '1px solid #334155', padding: isMobile ? '14px' : '18px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                                                <h4 style={{ fontWeight: '900', margin: 0, color: '#F1F5F9', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <Users size={15} color="#818CF8" /> {lang === 'hi' ? `परिवार के सदस्य (${viewVoter.family?.length || 0})` : `Family Members (${viewVoter.family?.length || 0})`}
                                                </h4>
                                            </div>

                                            {isLoadingFamily ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '20px', color: '#94A3B8', justifyContent: 'center' }}>
                                                    <Loader2 className="animate-spin" size={16} /> {lang === 'hi' ? 'परिवार डेटा लोड हो रहा है...' : 'Loading family...'}
                                                </div>
                                            ) : (!viewVoter.family || viewVoter.family.length === 0) ? (
                                                <div style={{ padding: '20px', textAlign: 'center', color: '#94A3B8', fontSize: '13px', fontStyle: 'italic' }}>
                                                    {lang === 'hi' ? 'इस मकान/परिवार में कोई अन्य सदस्य लिंक नहीं है। ऊपर सर्च से सदस्य जोड़ सकते हैं।' : 'No other family members linked yet.'}
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    {viewVoter.family.map((f: any) => {
                                                        const isCurrentHead = Boolean(f.isHead);
                                                        return (
                                                            <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0F172A', padding: '12px 14px', borderRadius: '12px', border: isCurrentHead ? '1.5px solid rgba(245, 158, 11, 0.4)' : '1px solid #334155', opacity: f.id === viewVoter.id ? 1 : 0.95 }}>
                                                                <div>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                        <span style={{ fontWeight: '800', fontSize: '14px', color: '#F8FAFC' }}>{f.name}</span>
                                                                        {isCurrentHead && (
                                                                            <span style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                                                                👑 {lang === 'hi' ? 'मुखिया' : 'Head'}
                                                                            </span>
                                                                        )}
                                                                        {f.id === viewVoter.id && (
                                                                            <span style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA', fontSize: '10.5px', fontWeight: '800', padding: '1px 6px', borderRadius: '6px', border: '1px solid rgba(59, 130, 246, 0.3)' }}>{lang === 'hi' ? 'वर्तमान' : 'Current'}</span>
                                                                        )}
                                                                    </div>
                                                                    <span style={{ fontSize: '11.5px', color: '#94A3B8', display: 'block', marginTop: '2px' }}>
                                                                        {f.age} {lang === 'hi' ? 'वर्ष' : 'yrs'}, {f.relationType || (lang === 'hi' ? 'सदस्य' : 'Member')} {f.mobile ? `| 📞 ${f.mobile}` : ''} {f.epic ? `| ${f.epic}` : ''}
                                                                    </span>
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                    {!isCurrentHead ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleSetHeadAction(f.id)}
                                                                            title={lang === 'hi' ? "इस सदस्य को परिवार का मुखिया बनाएं" : "Set as family head"}
                                                                            style={{ background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#FBBF24', cursor: 'pointer', padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                        >
                                                                            👑 {lang === 'hi' ? 'मुखिया बनाएं' : 'Make Head'}
                                                                        </button>
                                                                    ) : (
                                                                        <span style={{ color: '#F59E0B', fontSize: '16px' }}>👑</span>
                                                                    )}
                                                                    <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: f.supportStatus === 'Support' ? '#22C55E' : f.supportStatus === 'Oppose' ? '#EF4444' : '#64748B' }}></div>
                                                                    {f.id !== viewVoter.id && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleRemoveFromFamilyAction(f)}
                                                                            title={lang === 'hi' ? "परिवार से अलग करें" : "Remove from family"}
                                                                            style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#F87171', cursor: 'pointer', padding: '5px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center' }}
                                                                        >
                                                                            <UserMinus size={13} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* PAGE 3: TAGS, OPERATIONAL DATA & SUPPORT STATUS */}
                                {activeVoterModalTab === 'tags_ops' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                        {/* SECTION A: SPECIAL TAGS */}
                                        <div style={{ background: '#1E293B', borderRadius: '14px', border: '1px solid #334155', padding: isMobile ? '14px' : '18px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                                <h4 style={{ fontWeight: '900', margin: 0, color: '#F1F5F9', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <Tag size={15} color="#818CF8" /> {lang === 'hi' ? 'विशेष मतदाता पहचान' : 'Special Identification Tags'}
                                                </h4>
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                                                {/* Outstation */}
                                                <div style={{ background: editData.isOutstation ? 'rgba(59, 130, 246, 0.12)' : '#0F172A', padding: '12px', borderRadius: '12px', border: editData.isOutstation ? '1.5px solid #3B82F6' : '1px solid #334155' }}>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '13px', color: editData.isOutstation ? '#60A5FA' : '#CBD5E1' }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(editData.isOutstation)}
                                                            onChange={(e) => setEditData({ ...editData, isOutstation: e.target.checked })}
                                                            style={{ width: '16px', height: '16px', accentColor: '#3B82F6' }}
                                                        />
                                                        <span>✈️ {lang === 'hi' ? 'प्रवासी मतदाता' : 'Outstation Voter'}</span>
                                                    </label>
                                                    {editData.isOutstation && (
                                                        <input
                                                            placeholder={lang === 'hi' ? "शहर / देश का नाम..." : "City / country name..."}
                                                            value={editData.outstationCity || ''}
                                                            onChange={(e) => setEditData({ ...editData, outstationCity: e.target.value })}
                                                            style={{ ...getEditFieldStyle(editData.outstationCity), marginTop: '8px', padding: '6px 10px', fontSize: '12px' }}
                                                        />
                                                    )}
                                                </div>

                                                {/* Influencer */}
                                                <div style={{ background: editData.isInfluencer ? 'rgba(245, 158, 11, 0.12)' : '#0F172A', padding: '12px', borderRadius: '12px', border: editData.isInfluencer ? '1.5px solid #F59E0B' : '1px solid #334155' }}>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '13px', color: editData.isInfluencer ? '#FBBF24' : '#CBD5E1' }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(editData.isInfluencer)}
                                                            onChange={(e) => setEditData({ ...editData, isInfluencer: e.target.checked })}
                                                            style={{ width: '16px', height: '16px', accentColor: '#F59E0B' }}
                                                        />
                                                        <span>🌟 {lang === 'hi' ? 'प्रभावकारी व्यक्ति (इन्फ्लुएंसर)' : 'Influencer'}</span>
                                                    </label>
                                                    {editData.isInfluencer && (
                                                        <input
                                                            placeholder={lang === 'hi' ? "पद / प्रभाव (उदा. प्रधान, शिक्षक)..." : "Designation / influence..."}
                                                            value={editData.influencerDesignation || ''}
                                                            onChange={(e) => setEditData({ ...editData, influencerDesignation: e.target.value })}
                                                            style={{ ...getEditFieldStyle(editData.influencerDesignation), marginTop: '8px', padding: '6px 10px', fontSize: '12px' }}
                                                        />
                                                    )}
                                                </div>

                                                {/* Pickup */}
                                                <div style={{ background: editData.needsPickup ? 'rgba(16, 185, 129, 0.12)' : '#0F172A', padding: '12px', borderRadius: '12px', border: editData.needsPickup ? '1.5px solid #10B981' : '1px solid #334155' }}>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '13px', color: editData.needsPickup ? '#34D399' : '#CBD5E1' }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(editData.needsPickup)}
                                                            onChange={(e) => setEditData({ ...editData, needsPickup: e.target.checked })}
                                                            style={{ width: '16px', height: '16px', accentColor: '#10B981' }}
                                                        />
                                                        <span>🚐 {lang === 'hi' ? 'मतदान दिन पिकअप चाहिए' : 'Needs Pickup on Poll Day'}</span>
                                                    </label>
                                                </div>

                                                {/* PwD */}
                                                <div style={{ background: editData.isPwD ? 'rgba(239, 68, 68, 0.12)' : '#0F172A', padding: '12px', borderRadius: '12px', border: editData.isPwD ? '1.5px solid #EF4444' : '1px solid #334155' }}>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '13px', color: editData.isPwD ? '#F87171' : '#CBD5E1' }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(editData.isPwD)}
                                                            onChange={(e) => setEditData({ ...editData, isPwD: e.target.checked })}
                                                            style={{ width: '16px', height: '16px', accentColor: '#EF4444' }}
                                                        />
                                                        <span>♿ {lang === 'hi' ? 'दिव्यांग मतदाता' : 'PwD Voter'}</span>
                                                    </label>
                                                </div>
                                            </div>
                                        </div>

                                        {/* SECTION B: DOOR-TO-DOOR & GPS VERIFICATION */}
                                        <div style={{
                                            background: 'rgba(16, 185, 129, 0.08)',
                                            border: '1px solid rgba(16, 185, 129, 0.25)',
                                            borderRadius: '14px',
                                            padding: isMobile ? '14px' : '16px'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                                <div>
                                                    <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#34D399', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <MapPin size={16} color="#34D399" /> {lang === 'hi' ? 'डोर-टू-डोर विजिट व GPS लोकेशन' : 'Door-to-Door Visit & GPS'}
                                                    </div>
                                                    <div style={{ fontSize: '12px', color: '#86EFAC', marginTop: '3px', fontWeight: '700' }}>
                                                        {(() => {
                                                            const isLocVerified = viewVoter.household?.locationStatus === 'Field_Verified';
                                                            const lastVisit = viewVoter.household?.visits?.[0];
                                                            if (isLocVerified) {
                                                                return lang === 'hi' ? `✅ फील्ड GPS सत्यापित (${Number(viewVoter.household?.latitude).toFixed(4)}, ${Number(viewVoter.household?.longitude).toFixed(4)})` : `✅ Field GPS Verified (${Number(viewVoter.household?.latitude).toFixed(4)}, ${Number(viewVoter.household?.longitude).toFixed(4)})`;
                                                            }
                                                            if (lastVisit) {
                                                                return lang === 'hi' ? `✅ संपर्कित घर (विजिट दर्ज)` : `✅ Contacted (Visit recorded)`;
                                                            }
                                                            if (viewVoter.household?.latitude && viewVoter.household?.longitude) {
                                                                return lang === 'hi' ? `📍 अनुमानित लोकेशन (${Number(viewVoter.household?.latitude).toFixed(4)}, ${Number(viewVoter.household?.longitude).toFixed(4)})` : `📍 Estimated Location (${Number(viewVoter.household?.latitude).toFixed(4)}, ${Number(viewVoter.household?.longitude).toFixed(4)})`;
                                                            }
                                                            return lang === 'hi' ? `⏳ संपर्क बाकी (फील्ड सत्यापन लंबित)` : `⏳ Contact pending`;
                                                        })()}
                                                    </div>
                                                </div>

                                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                                    {(viewVoter.household?.locationStatus === 'Field_Verified' || (viewVoter.household?.latitude && viewVoter.household?.longitude) || (viewVoter.household?.visits && viewVoter.household?.visits?.length > 0)) && (
                                                        <button
                                                            type="button"
                                                            disabled={isRecordingVisit}
                                                            onClick={() => handleDirectVisitReset(viewVoter)}
                                                            title={lang === 'hi' ? "फील्ड GPS लोकेशन व विजिट हटाएं" : "Remove GPS and visit"}
                                                            style={{
                                                                background: 'rgba(239, 68, 68, 0.15)',
                                                                color: '#F87171',
                                                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                                                padding: '6px 12px',
                                                                borderRadius: '10px',
                                                                fontSize: '12px',
                                                                fontWeight: '800',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '5px'
                                                            }}
                                                        >
                                                            <Trash2 size={13} /> {lang === 'hi' ? 'हटाएं' : 'Remove'}
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        disabled={isRecordingVisit}
                                                        onClick={() => handleDirectVisitRecord(viewVoter)}
                                                        style={{
                                                            background: '#16A34A',
                                                            color: 'white',
                                                            border: 'none',
                                                            padding: '7px 14px',
                                                            borderRadius: '10px',
                                                            fontSize: '12px',
                                                            fontWeight: '900',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            boxShadow: '0 4px 10px rgba(22, 163, 74, 0.3)'
                                                        }}
                                                    >
                                                        {isRecordingVisit ? <Loader2 className="animate-spin" size={14} /> : <MapPin size={14} />}
                                                        <span>{viewVoter.household?.locationStatus === 'Field_Verified' ? (lang === 'hi' ? 'पुनः GPS लें' : 'Re-take GPS') : (lang === 'hi' ? '📍 विजिट व GPS लें' : '📍 Record Visit & GPS')}</span>
                                                    </button>
                                                </div>
                                            </div>

                                            {visitSuccessMsg && (
                                                <div style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34D399', padding: '8px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', border: '1px solid rgba(16, 185, 129, 0.4)', marginTop: '10px' }}>
                                                    {visitSuccessMsg}
                                                </div>
                                            )}
                                        </div>

                                        {/* SECTION C: POLL DAY & SUPPORT MOOD */}
                                        <div style={{ background: '#1E293B', borderRadius: '14px', border: '1px solid #334155', padding: isMobile ? '14px' : '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                            {/* Poll Day Status */}
                                            <div>
                                                <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8', display: 'block', marginBottom: '6px' }}>{lang === 'hi' ? 'मतदान स्थिति' : 'Poll Day Status'}</label>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditData({ ...editData, isVoted: !editData.isVoted })}
                                                    style={{
                                                        width: '100%',
                                                        padding: '10px 14px',
                                                        borderRadius: '10px',
                                                        border: editData.isVoted ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)',
                                                        fontWeight: '900',
                                                        fontSize: '13px',
                                                        background: editData.isVoted ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                                        color: editData.isVoted ? '#34D399' : '#F87171',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '8px'
                                                    }}
                                                >
                                                    {editData.isVoted ? (lang === 'hi' ? '✅ मतदान किया' : '✅ Voted') : (lang === 'hi' ? '❌ मतदान नहीं किया' : '❌ Not Voted')}
                                                </button>
                                            </div>

                                            {/* Support Mood */}
                                            <div>
                                                <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8', display: 'block', marginBottom: '6px' }}>
                                                    {lang === 'hi' ? 'समर्थन मूड' : 'Support Mood'}
                                                </label>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const cur = editData.supportStatus || 'Neutral';
                                                            const sub = cur === 'Support_Party' ? 'Support_Party' : cur === 'Support_Candidate' ? 'Support_Candidate' : 'Support';
                                                            setEditData({ ...editData, supportStatus: sub, votedPartyId: null });
                                                        }}
                                                        style={{
                                                            padding: '10px 6px', borderRadius: '10px', fontSize: '13px', fontWeight: '900', cursor: 'pointer',
                                                            border: editData.supportStatus?.startsWith('Support') ? '1.5px solid #10B981' : '1px solid #334155',
                                                            background: editData.supportStatus?.startsWith('Support') ? 'rgba(16, 185, 129, 0.2)' : '#0F172A',
                                                            color: editData.supportStatus?.startsWith('Support') ? '#34D399' : '#94A3B8'
                                                        }}
                                                    >
                                                        ✅ {lang === 'hi' ? 'पक्ष' : 'Support'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditData({ ...editData, supportStatus: 'Neutral', votedPartyId: null })}
                                                        style={{
                                                            padding: '10px 6px', borderRadius: '10px', fontSize: '13px', fontWeight: '900', cursor: 'pointer',
                                                            border: (!editData.supportStatus || editData.supportStatus === 'Neutral' || editData.supportStatus === 'तटस्थ') ? '1.5px solid #818CF8' : '1px solid #334155',
                                                            background: (!editData.supportStatus || editData.supportStatus === 'Neutral' || editData.supportStatus === 'तटस्थ') ? 'rgba(99, 102, 241, 0.2)' : '#0F172A',
                                                            color: (!editData.supportStatus || editData.supportStatus === 'Neutral' || editData.supportStatus === 'तटस्थ') ? '#A5B4FC' : '#94A3B8'
                                                        }}
                                                    >
                                                        ⚪ {lang === 'hi' ? 'तटस्थ' : 'Neutral'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const cur = editData.supportStatus || 'Neutral';
                                                            const sub = cur === 'Oppose_Party' ? 'Oppose_Party' : cur === 'Oppose_Candidate' ? 'Oppose_Candidate' : 'Oppose';
                                                            setEditData({ ...editData, supportStatus: sub });
                                                        }}
                                                        style={{
                                                            padding: '10px 6px', borderRadius: '10px', fontSize: '13px', fontWeight: '900', cursor: 'pointer',
                                                            border: editData.supportStatus?.startsWith('Oppose') ? '1.5px solid #EF4444' : '1px solid #334155',
                                                            background: editData.supportStatus?.startsWith('Oppose') ? 'rgba(239, 68, 68, 0.2)' : '#0F172A',
                                                            color: editData.supportStatus?.startsWith('Oppose') ? '#F87171' : '#94A3B8'
                                                        }}
                                                    >
                                                        ❌ {lang === 'hi' ? 'विपक्ष' : 'Oppose'}
                                                    </button>
                                                </div>

                                                {/* Sub-layers: If Support */}
                                                {editData.supportStatus?.startsWith('Support') && (
                                                    <div style={{ marginBottom: '10px' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#34D399', display: 'block', marginBottom: '4px' }}>
                                                            {lang === 'hi' ? 'किसके पक्ष में हैं?' : 'In support of whom?'}
                                                        </label>
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                                                            {[
                                                                { label: lang === 'hi' ? '👥 दोनों' : '👥 Both', val: 'Support' },
                                                                { label: lang === 'hi' ? '🚩 केवल पार्टी' : '🚩 Party Only', val: 'Support_Party' },
                                                                { label: lang === 'hi' ? '👤 केवल प्रत्याशी' : '👤 Candidate Only', val: 'Support_Candidate' }
                                                            ].map(opt => (
                                                                <button
                                                                    key={opt.val}
                                                                    type="button"
                                                                    onClick={() => setEditData({ ...editData, supportStatus: opt.val })}
                                                                    style={{
                                                                        padding: '7px 4px', borderRadius: '8px', fontSize: '11.5px', fontWeight: '800', cursor: 'pointer',
                                                                        border: editData.supportStatus === opt.val ? '1.5px solid #10B981' : '1px solid #334155',
                                                                        background: editData.supportStatus === opt.val ? 'rgba(16, 185, 129, 0.15)' : '#0F172A',
                                                                        color: editData.supportStatus === opt.val ? '#34D399' : '#94A3B8'
                                                                    }}
                                                                >
                                                                    {opt.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Sub-layers: If Oppose */}
                                                {editData.supportStatus?.startsWith('Oppose') && (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                                                        <div>
                                                            <label style={{ fontSize: '11px', fontWeight: '800', color: '#F87171', display: 'block', marginBottom: '4px' }}>
                                                                {lang === 'hi' ? 'किसके विपक्ष में हैं?' : 'In opposition to whom?'}
                                                            </label>
                                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                                                                {[
                                                                    { label: lang === 'hi' ? '👥 दोनों विरोधी' : '👥 Oppose Both', val: 'Oppose' },
                                                                    { label: lang === 'hi' ? '🚩 केवल पार्टी' : '🚩 Oppose Party', val: 'Oppose_Party' },
                                                                    { label: lang === 'hi' ? '👤 केवल प्रत्याशी' : '👤 Oppose Candidate', val: 'Oppose_Candidate' }
                                                                ].map(opt => (
                                                                    <button
                                                                        key={opt.val}
                                                                        type="button"
                                                                        onClick={() => setEditData({ ...editData, supportStatus: opt.val })}
                                                                        style={{
                                                                            padding: '7px 4px', borderRadius: '8px', fontSize: '11.5px', fontWeight: '800', cursor: 'pointer',
                                                                            border: editData.supportStatus === opt.val ? '1.5px solid #EF4444' : '1px solid #334155',
                                                                            background: editData.supportStatus === opt.val ? 'rgba(239, 68, 68, 0.15)' : '#0F172A',
                                                                            color: editData.supportStatus === opt.val ? '#F87171' : '#94A3B8'
                                                                        }}
                                                                    >
                                                                        {opt.label}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <label style={{ fontSize: '11px', fontWeight: '800', color: '#F87171', display: 'block', marginBottom: '4px' }}>
                                                                {lang === 'hi' ? 'किस विपक्षी पार्टी का समर्थक है?' : 'Which opposition party supporter?'}
                                                            </label>
                                                            <select
                                                                value={editData.votedPartyId || ''}
                                                                onChange={(e) => setEditData({ ...editData, votedPartyId: e.target.value ? Number(e.target.value) : null })}
                                                                style={{
                                                                    ...getEditFieldStyle(editData.votedPartyId),
                                                                    padding: '8px 12px',
                                                                    background: 'rgba(239, 68, 68, 0.1)',
                                                                    border: '1.5px solid rgba(239, 68, 68, 0.4)',
                                                                    fontSize: '12px',
                                                                    fontWeight: '800',
                                                                    color: '#F87171'
                                                                }}
                                                            >
                                                                <option value="" style={{ background: '#0F172A', color: '#F8FAFC' }}>{lang === 'hi' ? '-- पार्टी सेलेक्ट करें --' : '-- Select Party --'}</option>
                                                                {(options.parties && options.parties.length > 0 ? options.parties : DEFAULT_OPPOSITION_PARTIES).map((p: any) => (
                                                                    <option key={p.id} value={p.id} style={{ background: '#0F172A', color: '#F8FAFC' }}>{p.name}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Notes Field */}
                                            <div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                    <label style={{ fontSize: '11px', fontWeight: '800', color: '#94A3B8' }}>{lang === 'hi' ? 'महत्वपूर्ण टिप्पणी' : 'Notes'}</label>
                                                    {!editData.notes && <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '1px 6px', borderRadius: '4px', fontWeight: '800' }}>⚠️ {lang === 'hi' ? 'रिक्त' : 'Blank'}</span>}
                                                </div>
                                                <textarea style={getEditFieldStyle(editData.notes)} placeholder={lang === 'hi' ? "मतदाता से जुड़ी कोई खास बात या निर्देश लिखें..." : "Write any special notes..."} value={editData.notes || ''} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} rows={3} />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer: Save & Cancel Buttons (STICKY BOTTOM BAR) */}
                            <div style={{
                                position: 'sticky',
                                bottom: 0,
                                zIndex: 30,
                                padding: isMobile ? '12px 14px' : '14px 20px',
                                borderTop: '1px solid #334155',
                                background: '#0F172A',
                                display: 'flex',
                                gap: '10px',
                                justifyContent: 'flex-end',
                                alignItems: 'center'
                            }}>
                                <button
                                    type="button"
                                    onClick={() => { setViewVoter(null); setIsEditing(false); }}
                                    style={{
                                        padding: '9px 16px',
                                        borderRadius: '10px',
                                        border: '1px solid #334155',
                                        background: '#1E293B',
                                        color: '#94A3B8',
                                        fontSize: '12.5px',
                                        fontWeight: '850',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveEdit}
                                    disabled={isSaving}
                                    style={{
                                        padding: '9px 20px',
                                        borderRadius: '10px',
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                                        color: 'white',
                                        fontSize: '13px',
                                        fontWeight: '900',
                                        cursor: isSaving ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)'
                                    }}
                                >
                                    {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                                    {lang === 'hi' ? 'सुरक्षित करें' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* APPROVALS MODAL */}
            {
                isApprovalsModalOpen && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s' }}>
                        <div style={{ background: '#F8FAFC', width: '90%', maxWidth: '900px', height: '85vh', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
                            <div style={{ padding: '24px', background: 'white', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <Clock color="#F59E0B" /> Pending Approvals
                                    </h2>
                                    <p style={{ fontSize: '13px', color: '#64748B' }}>ECI और सिस्टम कन्फर्मेशन के लिए पेंडिंग रिक्वेस्ट</p>
                                </div>
                                <button onClick={() => setIsApprovalsModalOpen(false)} style={{ background: '#F1F5F9', border: 'none', padding: '8px', borderRadius: '50%', cursor: 'pointer' }}><X size={20} color="#64748B" /></button>
                            </div>

                            {/* Tabs */}
                            <div style={{ display: 'flex', borderBottom: '1px solid #E2E8F0', background: 'white' }}>
                                <button onClick={() => setApprovalTab('NEW')} style={{ flex: 1, padding: '16px', border: 'none', background: approvalTab === 'NEW' ? '#F0FDF4' : 'white', color: approvalTab === 'NEW' ? '#166534' : '#64748B', fontWeight: '700', borderBottom: approvalTab === 'NEW' ? '2px solid #166534' : 'none', cursor: 'pointer' }}>
                                    New Voters ({pendingNewVoters.length})
                                </button>
                                <button onClick={() => setApprovalTab('EDIT')} style={{ flex: 1, padding: '16px', border: 'none', background: approvalTab === 'EDIT' ? '#FFFBEB' : 'white', color: approvalTab === 'EDIT' ? '#B45309' : '#64748B', fontWeight: '700', borderBottom: approvalTab === 'EDIT' ? '2px solid #B45309' : 'none', cursor: 'pointer' }}>
                                    Edit Requests ({editRequests.length})
                                </button>
                            </div>

                            <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
                                {isLoadingApprovals ? <div style={{ textAlign: 'center', padding: '40px' }}><Loader2 className="animate-spin" /> Loading...</div> : (
                                    <>
                                        {approvalTab === 'NEW' && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                {pendingNewVoters.length === 0 ? <div style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No pending new voters</div> :
                                                    pendingNewVoters.map(v => (
                                                        <div key={v.id} style={{ background: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <div>
                                                                <div style={{ fontWeight: '700', fontSize: '15px' }}>{v.name} ({v.age}, {v.gender})</div>
                                                                <div style={{ fontSize: '13px', color: '#64748B' }}>{v.village}, Booth: {v.boothNumber}</div>
                                                                <div style={{ fontSize: '12px', color: '#94A3B8' }}>By: {v.updatedByName || 'Unknown'}</div>
                                                            </div>
                                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                                <button onClick={() => handleVerifyNewVoter(v.id)} style={{ padding: '8px 16px', background: '#22C55E', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={16} /> Confirm</button>
                                                                <button onClick={() => handleRejectNewVoter(v.id)} style={{ padding: '8px 16px', background: '#EF4444', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><X size={16} /> Reject</button>
                                                            </div>
                                                        </div>
                                                    ))}
                                            </div>
                                        )}

                                        {approvalTab === 'EDIT' && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                {editRequests.length === 0 ? <div style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>No pending edit requests</div> :
                                                    editRequests.map(req => {
                                                        const changes = JSON.parse(req.changes);
                                                        return (
                                                            <div key={req.id} style={{ background: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', alignItems: 'flex-start' }}>
                                                                    <div>
                                                                        <div style={{ fontWeight: '700', fontSize: '15px' }}>Voter: {req.voter?.name} (ID: {req.voterId})</div>
                                                                        <div style={{ fontSize: '12px', color: '#94A3B8' }}>Requested by: {req.worker?.name}</div>
                                                                    </div>
                                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                                        <button onClick={() => handleApproveEdit(req.id)} style={{ padding: '8px 16px', background: '#22C55E', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={16} /> Approve</button>
                                                                        <button onClick={() => handleRejectEdit(req.id)} style={{ padding: '8px 16px', background: '#EF4444', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><X size={16} /> Reject</button>
                                                                    </div>
                                                                </div>
                                                                <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                                                                    <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#64748B', marginBottom: '8px' }}>Proposed Changes</div>
                                                                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#334155' }}>
                                                                        {Object.entries(changes).map(([key, val]) => (
                                                                            <li key={key}>
                                                                                <span style={{ fontWeight: '600' }}>{key}:</span> {String(val)}
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Support Status Cascading Modal */}
            <SupportStatusModal
                isOpen={Boolean(statusModalVoter)}
                voter={statusModalVoter}
                parties={options.parties}
                onClose={() => setStatusModalVoter(null)}
                onSave={async (voterId, data) => {
                    await updateLocalVoter(voterId, data);
                    setVoters(prev => prev.map(p => p.id === voterId ? { ...p, ...data } : p));
                    await updateVoterFeedback(voterId, data);
                }}
            />

            {/* Voter Slip Modal */}
            <VoterSlipModal
                isOpen={Boolean(slipModalVoter)}
                onClose={() => setSlipModalVoter(null)}
                voter={slipModalVoter}
                familyMembers={slipModalVoter?.familyMembers || []}
                assemblyName={options?.assemblyName || (session?.user as any)?.assemblyName || assignedBooth?.assembly?.name || ""}
                candidateName={options?.assembly?.candidateName || (session?.user as any)?.candidateName || (session?.user as any)?.name || "प्रत्याशी"}
                candidatePhoto={options?.assembly?.candidateImageUrl || (session?.user as any)?.candidateImageUrl || (session?.user as any)?.image || ""}
                partyName={options?.assembly?.party || (session?.user as any)?.party || "निर्दलीय"}
                partyLogo={options?.assembly?.symbolImageUrl || options?.assembly?.logoUrl || (session?.user as any)?.symbolImageUrl || ""}
            />

            {/* 📞 Native Call Feedback Modal */}
            <CallFeedbackModal
                isOpen={Boolean(activeCallVoter)}
                voter={activeCallVoter}
                onClose={() => setActiveCallVoter(null)}
                onSuccess={(updated) => {
                    setVoters(prev => prev.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                    updateLocalVoter(updated.id, updated);
                }}
            />

            {/* 🏷️ Voter Special Tagging Modal (Outstation / Influencer / Pickup) */}
            <VoterTaggingModal
                isOpen={Boolean(taggingVoter)}
                voter={taggingVoter}
                onClose={() => setTaggingVoter(null)}
                onSuccess={(updated) => {
                    setVoters(prev => prev.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                    updateLocalVoter(updated.id, updated);
                }}
            />

            {/* 👑 Family Head Support Confirmation Modal */}
            <FamilySupportConfirmModal
                isOpen={Boolean(familyPromptModal)}
                onClose={() => setFamilyPromptModal(null)}
                voter={familyPromptModal?.voter}
                targetStatus={familyPromptModal?.status || 'Support'}
                onConfirmFamily={handleApplyToFamily}
                onConfirmHeadOnly={handleApplyToHeadOnly}
            />
        </div>
    );
}
