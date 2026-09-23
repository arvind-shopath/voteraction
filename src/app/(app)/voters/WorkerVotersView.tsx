/**
 * 👷 WORKER VIEW - VOTER LIST
 * Matching Candidate/Booth Manager dark table design
 */
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useSearchParams } from 'next/navigation';
import { Search, Filter, Users, MapPin, Phone, Edit2, Eye, User, Home, ChevronDown, ChevronUp, X, Loader2, Share2, Crown, Activity, Star, Printer, UserPlus, ShieldCheck, UserMinus, AlertTriangle, RefreshCw, CloudDownload, Database, WifiOff, CheckCircle, SlidersHorizontal, Building2, Sparkles, Layers, Network, Calendar, Vote, Cake, Heart } from 'lucide-react';
import { getVoters, getFilterOptions, updateVoterFeedback, updateVoter, getVoterWithFamily, updateEciStatus, createVoter, addToFamily, removeFromFamily, searchVotersForFamily, requestEciDeletion, setHeadOfFamily } from '@/app/actions/voters';
import { useView } from '@/context/ViewContext';
import { getWorkerBooth } from '@/app/actions/worker';
import { saveVotersLocally, getLocalVoters, updateLocalVoter, deleteLocalVoter, searchLocalVoters, queryLocalVoters } from '@/lib/voter-store';
import { Save, Trash2 } from 'lucide-react';
import { ClayFilterCard } from '@/components/voters/ClayFilterCard';
import HouseholdsTabView from '@/components/voters/HouseholdsTabView';
import MapTabView from '@/components/voters/MapTabView';
import { SupportStatusModal, getSupportBadgeInfo, DEFAULT_OPPOSITION_PARTIES } from '@/components/voters/SupportStatusModal';
import { recordVoterDirectVisit, resetVoterVisit } from '@/app/actions/households';
import VoterSlipModal from '@/components/voters/VoterSlipModal';
import CallFeedbackModal from '@/components/voters/CallFeedbackModal';
import VoterTaggingModal from '@/components/voters/VoterTaggingModal';
import { PhoneCall, Tag, Plane, Award, Accessibility, MessageCircle, Car } from 'lucide-react';
import { generateWhatsAppVoterSlipText, getWhatsAppShareUrl } from '@/lib/whatsapp-slip';
import { isFeatureEnabled } from '@/lib/features';

// --- STYLES & SUB-COMPONENTS (HOISTED) ---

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

const CASTE_OPTIONS: any = {
    'सामान्य (General)': ['ब्राह्मण', 'ठाकुर (राजपूत)', 'बनिया', 'लाला (कायस्थ)', 'त्यागी', 'भूमिहार', 'अन्य'],
    'ओबीसी (OBC)': ['यादव', 'कुर्मी', 'कुशवाहा', 'मौर्य', 'लोध', 'जाट', 'गुज्जर', 'सैनी', 'विश्वकर्मा', 'प्रजापति', 'प्रजापति/कुम्हार', 'अन्य'],
    'ईबीसी (EBC)': ['बिंद', 'निषाद', 'मल्लाह', 'कश्यप', 'नाई', 'तेली', 'पाल/गड़ेरिया', 'अन्य'],
    'एससी (SC)': ['जाटव', 'पासी', 'धोबी', 'कोरी', 'वाल्मीकि', 'अन्य'],
    'एसटी (ST)': ['गोंद', 'खरवार', 'सहारिया', 'अन्य'],
    'अल्पसंख्यक (Minority)': ['मुस्लिम', 'ईसाई', 'सिख', 'बौद्ध', 'जैन', 'पारसी', 'अन्य']
};

const getCategoryKey = (cat?: string | null, casteVal?: string | null) => {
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

const formatVoterForEdit = (v: any) => {
    const catKey = getCategoryKey(v.casteCategory, v.caste);
    const dbCat = catKey.includes('OBC') ? 'OBC' : catKey.includes('EBC') ? 'EBC' : catKey.includes('SC') ? 'SC' : catKey.includes('ST') ? 'ST' : catKey.includes('Minority') ? 'Minority' : catKey.includes('General') ? 'General' : (v.casteCategory || '');
    return {
        ...v,
        casteCategoryKey: catKey,
        casteCategory: dbCat,
        caste: v.caste || '',
        subCaste: v.subCaste || ''
    };
};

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

const InfoBox = ({ label, value }: any) => (
    <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>{label}</div>
        <div style={{ fontSize: '14px', fontWeight: '700', color: '#0F172A' }}>{value || 'N/A'}</div>
    </div>
);

/**
 * 👷 WORKER VIEW - VOTER LIST (Dark Table Design)
 */
export default function WorkerVotersView() {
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

    const searchParams = useSearchParams();
    const filterParam = searchParams.get('filter');
    const { effectiveRole, effectiveWorkerType } = useView();
    const role = effectiveRole || (session?.user as any)?.role;
    const workerType = effectiveWorkerType || (session?.user as any)?.workerType;
    const isPannaPramukh = workerType === 'PANNA_PRAMUKH';
    const isPannaView = filterParam === 'my-panna';

    const [lang, setLang] = useState('hi');

    useEffect(() => {
        const savedLang = localStorage.getItem('app_lang');
        if (savedLang) setLang(savedLang);
    }, []);

    const t = {
        title: lang === 'hi' ? 'मतदाता सूची' : 'Voter List',
        totalVoters: lang === 'hi' ? 'कुल मतदाता' : 'Total Voters',
        searchPlaceholder: lang === 'hi' ? 'खोजें (नाम, फोन, EPIC)...' : 'Search (Name, Phone, EPIC)...',
        filters: lang === 'hi' ? 'फिल्टर' : 'Filters',
        print: lang === 'hi' ? 'प्रिंट' : 'Print',
        addVoter: lang === 'hi' ? '+ नया नाम' : '+ New Name',
        syncing: lang === 'hi' ? 'सिंक हो रहा है...' : 'Syncing...',
        male: lang === 'hi' ? 'पुरुष' : 'Male',
        female: lang === 'hi' ? 'महिला' : 'Female',
        favor: lang === 'hi' ? 'पक्ष' : 'Favor',
        neutral: lang === 'hi' ? 'न्यूट्रल' : 'Neutral',
        anti: lang === 'hi' ? 'विपक्ष' : 'Against',
        head: lang === 'hi' ? 'मुखिया' : 'Head',
        pwd: lang === 'hi' ? 'दिव्यांग' : 'PwD',
        vip: lang === 'hi' ? 'वीआईपी' : 'VIP',
        voted: lang === 'hi' ? 'वोट दिया' : 'Voted',
        results: lang === 'hi' ? 'परिणाम' : 'Results',
        next: lang === 'hi' ? 'अगला' : 'Next',
        prev: lang === 'hi' ? 'पिछला' : 'Prev',
        allBooths: lang === 'hi' ? 'सभी बूथ' : 'All Booths',
        myBooth: lang === 'hi' ? 'मेरा बूथ' : 'My Booth'
    };

    const rawFeatures = (session?.user as any)?.enabledFeatures;
    const canDirectCall = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'direct_calling');
    const canWhatsAppSlip = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'whatsapp_slip');
    const canHouseholds = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'households');
    const canMapView = isFeatureEnabled({ enabledFeatures: rawFeatures }, 'map_view');

    const [voters, setVoters] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'voters' | 'households' | 'map'>('voters');
    const [householdTotalCount, setHouseholdTotalCount] = useState<number>(0);
    const [mapPointsCount, setMapPointsCount] = useState<number>(0);
    const [isFilterExpanded, setIsFilterExpanded] = useState(true);
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    const [viewVoter, setViewVoter] = useState<any | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState<any>({});
    const [familySearch, setFamilySearch] = useState('');
    const [familyResults, setFamilyResults] = useState<any[]>([]);
    const [isLoadingFamily, setIsLoadingFamily] = useState(false);
    const [slipModalVoter, setSlipModalVoter] = useState<any>(null);
    const [assignedBooth, setAssignedBooth] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isOfflineMode, setIsOfflineMode] = useState(false);

    // Add Voter State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [addVoterCardType, setAddVoterCardType] = useState<'HAS_CARD' | 'MAKE_CARD'>('MAKE_CARD');
    const [newVoter, setNewVoter] = useState<any>({
        name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
        mobile: '', epic: '', village: '', boothNumber: '', houseNumber: '', address: '',
        supportStatus: 'Neutral', caste: '', subCaste: ''
    });

    // ECI Deletion Modal State
    const [deleteEciModalVoter, setDeleteEciModalVoter] = useState<any | null>(null);
    const [deleteReason, setDeleteReason] = useState('मृत्यु (Deceased)');
    const [deleteNotes, setDeleteNotes] = useState('');
    const [isSubmittingEciDelete, setIsSubmittingEciDelete] = useState(false);

    const handleUpdateEciStatus = async (voterId: number, status: string) => {
        setIsSaving(true);
        try {
            await updateEciStatus(voterId, status);
            alert('अनुरोध भेज दिया गया है। (Request sent)');
            setViewVoter(null);
            fetchVoters();
        } catch (error) {
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveEdit = async () => {
        if (!viewVoter) return;
        setIsSaving(true);
        try {
            await updateVoter(viewVoter.id, editData);
            const userRole = (session?.user as any)?.role;
            const isWorker = userRole === 'WORKER' || effectiveRole === 'WORKER';

            // For workers, some fields trigger requests
            alert('जानकारी अपडेट कर दी गई है। मूल जानकारी में बदलाव के लिए अनुमति (Request Approval) की आवश्यकता हो सकती है।');
            setIsEditing(false);
            if (!isWorker) {
                setViewVoter({ ...viewVoter, ...editData });
                fetchVoters();
            }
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
            const fullData = await getVoterWithFamily(viewVoter.id);
            if (fullData) setViewVoter(fullData);
        } catch (error) {
            alert('Error adding to family');
        }
    };

    const handleRemoveFromFamilyAction = async (voterId: number) => {
        if (!confirm('क्या आप इस सदस्य को परिवार से हटाना चाहते हैं?')) return;
        try {
            await removeFromFamily(voterId);
            alert('सदस्य को परिवार से हटा दिया गया है।');
            const fullData = await getVoterWithFamily(viewVoter.id);
            if (fullData) setViewVoter(fullData);
            fetchVoters();
        } catch (error) {
            alert('Error removing from family');
        }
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

    const handleAddVoterSubmit = async () => {
        setIsSaving(true);
        try {
            const eciStatusToUse = addVoterCardType === 'MAKE_CARD' ? 'NEW_REQUEST' : 'IN_LIST';
            await createVoter({
                ...newVoter,
                assemblyId,
                eciStatus: eciStatusToUse,
                boothNumber: newVoter.boothNumber || assignedBooth?.number || session?.user?.boothNumber
            });
            setIsAddModalOpen(false);
            setNewVoter({
                name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
                mobile: '', epic: '', village: '', boothNumber: '', houseNumber: '', address: '',
                supportStatus: 'Neutral', caste: '', subCaste: ''
            });
            if (addVoterCardType === 'MAKE_CARD') {
                alert('मतदाता कार्ड बनवाने का अनुरोध दर्ज हो गया और ECI में जुड़वाएं सेक्शन में भेज दिया गया!');
            } else {
                alert('वोटर सफलतापूर्वक सूची में जोड़ दिया गया!');
            }
            fetchVoters();
        } catch (error: any) {
            console.error(error);
            alert(error.message || 'त्रुटि हुई');
        } finally {
            setIsSaving(false);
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
        castes: [], subCastes: [], surnames: [], villages: [], booths: [], parties: []
    });

    const [statusModalVoter, setStatusModalVoter] = useState<any | null>(null);
    const [activeCallVoter, setActiveCallVoter] = useState<any | null>(null);
    const [taggingVoter, setTaggingVoter] = useState<any | null>(null);
    const [filters, setFilters] = useState({
        search: '', booth: 'सभी बूथ', boothName: 'सभी बूथ नाम', status: 'सभी स्थिति', supportSubLayer: 'ALL', contactStatus: 'सभी', predictedPastVote: 'सभी', gender: 'सभी', village: 'सभी गांव / वार्ड',
        religion: 'सभी धर्म', casteCategory: 'सभी वर्ग', caste: 'सभी जाति', subCaste: 'सभी उपजाति', surname: 'सभी उपनाम',
        familySize: 'सभी परिवार', ageFilter: 'सभी आयु',
        specialTag: 'ALL',
        isHead: false, isPwD: false, isOutstation: false, isInfluencer: false, needsPickup: false,
        isVoted: 'All', votedPartyId: '',
        page: 1, pageSize: 50
    });

    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Fetch assigned booth for Worker and auto-cache booth voters for offline use
    useEffect(() => {
        const isWorker = role === 'WORKER';
        if (isWorker && session?.user?.id && assemblyId) {
            getWorkerBooth(parseInt(session.user.id), assemblyId).then(booth => {
                if (booth) {
                    setAssignedBooth(booth);
                    // Automatically pre-cache booth voters for 100% offline usage
                    getVoters({
                        assemblyId,
                        booth: booth.number,
                        pageSize: 5000,
                        page: 1
                    }).then(res => {
                        if (res?.voters?.length) saveVotersLocally(res.voters);
                    }).catch(() => {});
                }
            });
        }
    }, [role, session?.user?.id, assemblyId]);

    useEffect(() => {
        if (assemblyId) {
            getFilterOptions(assemblyId).then((res) => {
                setOptions(res);
            });
        }
    }, [assemblyId]);

    // Fetch Voters
    const fetchVoters = async () => {
        if (!assemblyId) return;
        setLoading(true);
        const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        setIsOfflineMode(!isOnline);

        const boothNumber = assignedBooth?.number || session?.user?.boothNumber || '';
        const payload = {
            ...filters,
            booth: boothNumber,
            pannaOnly: isPannaView,
            isHead: filters.isHead ? 'true' : undefined,
            isOutstation: filters.isOutstation ? 'true' : (filters.specialTag === 'OUTSTATION' ? 'true' : undefined),
            isInfluencer: filters.isInfluencer ? 'true' : (filters.specialTag === 'INFLUENCER' ? 'true' : undefined),
            needsPickup: filters.needsPickup ? 'true' : (filters.specialTag === 'PICKUP' ? 'true' : undefined),
            isPwD: filters.isPwD ? 'true' : (filters.specialTag === 'PWD' ? 'true' : undefined),
            assemblyId
        };

        try {
            if (isOnline) {
                // ONLINE: Fetch from server
                const result = await getVoters(payload);
                setVoters(result.voters);
                setPagination({
                    totalCount: result.totalCount,
                    totalPages: result.totalPages,
                    currentPage: result.page,
                    pageSize: filters.pageSize
                });

                // Background Sync: Save these to local store for offline use
                if (result.voters.length > 0) {
                    saveVotersLocally(result.voters);
                }
            } else {
                // OFFLINE: Read from IndexedDB with complete search & filtering
                const localRes = await queryLocalVoters(payload);
                setVoters(localRes.voters);
                setPagination({
                    totalCount: localRes.totalCount,
                    totalPages: localRes.totalPages,
                    currentPage: localRes.page,
                    pageSize: localRes.pageSize
                });
            }
        } catch (error) {
            console.warn("[OFFLINE FALLBACK] Server error, falling back to local IndexedDB:", error);
            // Fallback to local IndexedDB if server fails
            const localRes = await queryLocalVoters(payload);
            setVoters(localRes.voters);
            setPagination({
                totalCount: localRes.totalCount,
                totalPages: localRes.totalPages,
                currentPage: localRes.page,
                pageSize: localRes.pageSize
            });
            setIsOfflineMode(true);
        } finally {
            setLoading(false);
        }
    };

    const handleFullBoothDownload = async () => {
        if (!assemblyId || isDownloading) return;
        const boothNumber = assignedBooth?.number || session?.user?.boothNumber || '';
        if (!boothNumber) return;

        setIsDownloading(true);
        try {
            // Fetch all voters for this booth (large page size)
            const result = await getVoters({
                assemblyId,
                booth: boothNumber,
                pageSize: 5000, // Large enough to cover most booths
                page: 1
            });

            if (result.voters.length > 0) {
                await saveVotersLocally(result.voters);
            }
        } catch (error) {
            console.error("Auto-sync failed:", error);
        } finally {
            setIsDownloading(false);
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
            }, 250);
            return () => clearTimeout(timeoutId);
        }
    }, [
        assemblyId, filters.page, filters.search, filters.status, filters.supportSubLayer, filters.predictedPastVote, filters.gender, filters.village,
        filters.religion, filters.caste, filters.familySize, filters.ageFilter,
        filters.isHead, filters.isVoted, filters.votedPartyId, isPannaView
    ]);

    const handleFilterChange = (e: any) => {
        const { name, value, type, checked } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
            page: 1
        }));
    };

    const selectedBoothNum = filters.booth !== 'सभी बूथ' ? parseInt(filters.booth) : (assignedBooth?.number || null);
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
        let bList = (Array.isArray(options.booths) && options.booths.length > 0)
            ? options.booths
            : (assignedBooth ? [assignedBooth] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ({ number: n, name: `बूथ ${n}` })));
        return bList;
    }, [options.booths, assignedBooth]);

    const filteredCastes = useMemo(() => {
        if (!options.castes) return [];
        return options.castes.map((c: any) => typeof c === 'object' ? c.caste : c).filter(Boolean);
    }, [options.castes]);

    const availableSubCastes = useMemo(() => {
        if (!options.subCastes) return [];
        return options.subCastes.map((s: any) => typeof s === 'object' ? s.name || s.subCaste : s).filter(Boolean);
    }, [options.subCastes]);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.search && filters.search.trim() !== '') count++;
        if (filters.booth && filters.booth !== 'सभी बूथ') count++;
        if (filters.boothName && filters.boothName !== 'सभी बूथ नाम') count++;
        if (filters.status && filters.status !== 'सभी स्थिति') count++;
        if (filters.contactStatus && filters.contactStatus !== 'सभी') count++;
        if (filters.predictedPastVote && filters.predictedPastVote !== 'सभी') count++;
        if (filters.gender && filters.gender !== 'सभी') count++;
        if (filters.village && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड') count++;
        if (filters.religion && filters.religion !== 'सभी धर्म') count++;
        if (filters.casteCategory && filters.casteCategory !== 'सभी वर्ग') count++;
        if (filters.caste && filters.caste !== 'सभी जाति') count++;
        if (filters.subCaste && filters.subCaste !== 'सभी उपजाति') count++;
        if (filters.surname && filters.surname !== 'सभी उपनाम') count++;
        if (filters.familySize && filters.familySize !== 'सभी परिवार') count++;
        if (filters.ageFilter && filters.ageFilter !== 'सभी आयु') count++;
        if (filters.isHead) count++;
        if (filters.isPwD) count++;
        if (filters.isOutstation) count++;
        if (filters.isInfluencer) count++;
        if (filters.needsPickup) count++;
        if (filters.isVoted && filters.isVoted !== 'All') count++;
        if (filters.votedPartyId && filters.votedPartyId !== '') count++;
        return count;
    }, [filters]);

    const handleClearFilters = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setFilters(prev => ({
            ...prev,
            search: '',
            booth: 'सभी बूथ',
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
            specialTag: 'ALL',
            isHead: false,
            isPwD: false,
            isOutstation: false,
            isInfluencer: false,
            needsPickup: false,
            isVoted: 'All',
            votedPartyId: '',
            page: 1
        }));
    };

    return (
        <div style={{ paddingBottom: '100px', fontFamily: 'var(--font-geist-sans)', background: '#F1F5F9', minHeight: '100vh' }}>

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
                            {isPannaView ? 'मेरे पन्ने (MY PANNA)' : 'मेरे मतदाता (MY VOTERS)'}
                        </div>
                        <div style={{
                            fontSize: isMobile ? '15px' : '18px',
                            fontWeight: '800',
                            color: 'rgba(255,255,255,0.95)',
                            whiteSpace: 'nowrap'
                        }}>
                            {options?.assemblyName ? `${options.assemblyName} विधानसभा` : ((session?.user as any)?.assemblyName ? `${(session?.user as any)?.assemblyName} विधानसभा` : (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_name') ? `${localStorage.getItem('va_active_assembly_name')} विधानसभा` : 'भगवंतनगर विधानसभा'))} • बूथ #{assignedBooth?.number || session?.user?.boothNumber || ''}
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
                                        : (loading ? <Loader2 className="animate-spin" size={16} /> : pagination.totalCount.toLocaleString())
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
                        <button style={{ ...glassButtonStyle, background: '#F59E0B', color: 'white', border: 'none', padding: isMobile ? '6px 14px' : '8px 16px', fontSize: '12px', fontWeight: '800' }} onClick={() => setIsAddModalOpen(true)}>
                            <UserPlus size={15} /> <span>+ नया नाम</span>
                        </button>
                    </div>
                </div>

                {/* 🌟 3 CORE TABS (No numbers in tabs, 3 equal tabs on mobile) */}
                <div className="no-print" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: isMobile ? '6px' : '10px',
                    background: 'rgba(0, 0, 0, 0.22)',
                    padding: isMobile ? '4px' : '6px',
                    borderRadius: isMobile ? '14px' : '16px',
                    backdropFilter: 'blur(10px)',
                    marginTop: isMobile ? '14px' : '18px'
                }}>
                    <button
                        onClick={() => setActiveTab('voters')}
                        style={{
                            padding: isMobile ? '8px 4px' : '10px 16px',
                            borderRadius: isMobile ? '10px' : '12px',
                            border: activeTab === 'voters' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                            background: activeTab === 'voters' ? 'white' : 'rgba(255,255,255,0.08)',
                            color: activeTab === 'voters' ? 'var(--primary-bg, #0F766E)' : 'white',
                            fontWeight: '800',
                            fontSize: isMobile ? '12px' : '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: activeTab === 'voters' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <Users size={isMobile ? 14 : 16} />
                        <span>मतदाता</span>
                    </button>

                    {canHouseholds && (
                        <button
                            onClick={() => setActiveTab('households')}
                            style={{
                                padding: isMobile ? '8px 4px' : '10px 16px',
                                borderRadius: isMobile ? '10px' : '12px',
                                border: activeTab === 'households' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                                background: activeTab === 'households' ? 'white' : 'rgba(255,255,255,0.08)',
                                color: activeTab === 'households' ? 'var(--primary-bg, #0F766E)' : 'white',
                                fontWeight: '800',
                                fontSize: isMobile ? '12px' : '14px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                boxShadow: activeTab === 'households' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <Home size={isMobile ? 14 : 16} />
                            <span>हाउसहोल्ड</span>
                        </button>
                    )}

                    {canMapView && (
                        <button
                            onClick={() => setActiveTab('map')}
                            style={{
                                padding: isMobile ? '8px 4px' : '10px 16px',
                                borderRadius: isMobile ? '10px' : '12px',
                                border: activeTab === 'map' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                                background: activeTab === 'map' ? 'white' : 'rgba(255,255,255,0.08)',
                                color: activeTab === 'map' ? 'var(--primary-bg, #0F766E)' : 'white',
                                fontWeight: '800',
                                fontSize: isMobile ? '12px' : '14px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                boxShadow: activeTab === 'map' ? '0 4px 12px rgba(0,0,0,0.2)' : 'none',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <MapPin size={isMobile ? 14 : 16} />
                            <span>लाइव नक्शा</span>
                        </button>
                    )}
                </div>
            </div>

            <div style={{ padding: isMobile ? '0 12px' : '0 24px' }}>

                {/* 2. OVERLAPPING SEARCH & FILTERS */}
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
                            placeholder="मतदाता खोजें (नाम, EPIC, फोन, मकान नं, गाँव/मोहल्ला)..."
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
                                {isOfflineMode && (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#FEF2F2', color: '#B91C1C', padding: '2px 7px', borderRadius: '12px', fontSize: '10px', fontWeight: '800' }}>
                                        <WifiOff size={10} /> Offline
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
                                    isActive={Boolean(filters.booth && filters.booth !== 'सभी बूथ')}
                                    activeLabel={filters.booth && filters.booth !== 'सभी बूथ' ? `बूथ ${filters.booth}` : ''}
                                    options={[
                                        { label: 'सभी बूथ', value: 'सभी बूथ' },
                                        ...availableBooths.map((b: any) => {
                                            const num = typeof b === 'object' ? b.number : b;
                                            return { label: `बूथ ${num}`, value: String(num) };
                                        })
                                    ]}
                                    selectedValue={filters.booth}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, booth: val, page: 1 }))}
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
                                        { label: 'सभी बूथ नाम', value: 'सभी बूथ नाम' },
                                        ...availableBooths.map((b: any) => {
                                            const rawName = typeof b === 'object' ? b.name : b;
                                            const nameClean = (rawName || '').replace(/^(?:भाग|बूथ|Booth)\s*\d+\s*[\-\:]\s*/i, '').trim();
                                            return nameClean ? { label: nameClean, value: nameClean } : null;
                                        }).filter(Boolean)
                                    ]}
                                    selectedValue={filters.boothName}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, boothName: val, page: 1 }))}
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
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, village: val, page: 1 }))}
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
                                        ...filteredCastes.map((c: string) => ({ label: c, value: c }))
                                    ]}
                                    selectedValue={filters.caste}
                                    onSelect={(val: any) => setFilters(prev => ({ ...prev, caste: val, page: 1 }))}
                                    searchPlaceholder="जाति खोजें..."
                                    openDropdownId={openDropdownId}
                                    setOpenDropdownId={setOpenDropdownId}
                                    alignRight={!isMobile}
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
                                    alignRight={true}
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
                        onOpenVoterDetails={(v) => {
                            setViewVoter({ ...v, family: [] });
                            setIsEditing(false);
                            setEditData(formatVoterForEdit(v));
                            setIsLoadingFamily(true);
                            getVoterWithFamily(v.id).then(fullData => {
                                if (fullData) {
                                    setViewVoter(fullData);
                                    setEditData(formatVoterForEdit(fullData));
                                }
                                setIsLoadingFamily(false);
                            });
                        }}
                    />
                ) : activeTab === 'map' ? (
                    <MapTabView
                        assemblyId={assemblyId}
                        filters={filters}
                        isMobile={isMobile}
                        onTotalCountChange={setMapPointsCount}
                        onOpenVoterDetails={(v) => {
                            setViewVoter({ ...v, family: [] });
                            setIsEditing(false);
                            setEditData(formatVoterForEdit(v));
                            setIsLoadingFamily(true);
                            getVoterWithFamily(v.id).then(fullData => {
                                if (fullData) {
                                    setViewVoter(fullData);
                                    setEditData(formatVoterForEdit(fullData));
                                }
                                setIsLoadingFamily(false);
                            });
                        }}
                    />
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
                                {voters.map((v) => {
                                    const isContacted = Boolean(
                                        (v.supportStatus && v.supportStatus !== 'Neutral') ||
                                        v.updatedByName ||
                                        v.notes ||
                                        v.verificationStatus === 'VERIFIED'
                                    );

                                    return (
                                        <div key={v.id} style={{ background: '#1E293B', borderRadius: '16px', padding: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', border: '1px solid #334155' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                                <div>
                                                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                        <span>{lang === 'hi' ? (v.nameHi || v.name) : (v.nameEn || v.name)} {v.age && <span style={{ fontSize: '13px', fontWeight: '400', color: '#94A3B8' }}>({v.age})</span>}</span>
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
                                                    {v.boothName && <div style={{ fontSize: '10px', color: '#94A3B8' }}>{v.boothName}</div>}
                                                    <div style={{ fontSize: '10px', color: '#64748B', fontFamily: 'monospace' }}>{v.epic}</div>
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', fontSize: '12px', color: '#38BDF8', flexWrap: 'wrap' }}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <MapPin size={12} /> {v.fullAddressHi || v.fullAddressEn || (v.houseNumber ? `मकान नं: ${v.houseNumber}, ${v.village || v.area || ''}` : (v.village || v.area || 'N/A'))}
                                                </span>
                                            </div>

                                            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', fontSize: '12px', color: '#94A3B8', flexWrap: 'wrap', alignItems: 'center' }}>
                                                {v.mobile ? (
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
                                                    <span style={{ fontSize: '11px', color: '#64748B' }}>फोन नहीं</span>
                                                )}

                                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={10} /> परिवार: {v.familySize || 1}</span>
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
                                                    onClick={() => {
                                                        setViewVoter({ ...v, family: [] });
                                                        setIsEditing(false);
                                                        setEditData(formatVoterForEdit(v));
                                                        setIsLoadingFamily(true);
                                                        getVoterWithFamily(v.id).then(fullData => {
                                                            if (fullData) {
                                                                setViewVoter(fullData);
                                                                setEditData(formatVoterForEdit(fullData));
                                                            }
                                                            setIsLoadingFamily(false);
                                                        });
                                                    }}
                                                    style={{ width: '44px', height: '44px', borderRadius: '12px', border: '1px solid #334155', background: '#0F172A', color: '#94A3B8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                                >
                                                    <Eye size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                                {voters.length === 0 && (
                                    <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
                                        कोई डेटा नहीं मिला
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* DESKTOP TABLE VIEW */
                            <div className="voter-table-container" style={{ background: '#1E293B', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                                <div style={{ overflowX: 'auto' }}>
                                    <table className="voter-table" style={{ width: '100%', borderCollapse: 'collapse', color: 'white' }}>
                                        <thead>
                                            <tr style={{ background: '#0F172A', borderBottom: '1px solid #334155' }}>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>नाम (NAME)</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>गांव/वार्ड</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>बूथ</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>EPIC</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>मोबाइल</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>समर्थन / पिछला मतदान</th>
                                                <th className="no-print" style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>एक्शन</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {voters.map((v) => {
                                                const isContacted = Boolean(
                                                    (v.supportStatus && v.supportStatus !== 'Neutral') ||
                                                    v.updatedByName ||
                                                    v.notes ||
                                                    v.verificationStatus === 'VERIFIED'
                                                );

                                                return (
                                                    <tr
                                                        key={v.id}
                                                        onClick={() => {
                                                            setViewVoter({ ...v, family: [] });
                                                            setIsEditing(false);
                                                            setEditData(formatVoterForEdit(v));
                                                            setIsLoadingFamily(true);
                                                            getVoterWithFamily(v.id).then(fullData => {
                                                                if (fullData) {
                                                                    setViewVoter(fullData);
                                                                    setEditData(formatVoterForEdit(fullData));
                                                                }
                                                                setIsLoadingFamily(false);
                                                            });
                                                        }}
                                                        style={{ borderBottom: '1px solid #334155', cursor: 'pointer', transition: 'background 0.2s' }}
                                                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                                                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                                    >
                                                        <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <span style={{ fontWeight: '800', fontSize: '15px', color: '#F8FAFC' }}>
                                                                    {lang === 'hi' ? (v.nameHi || v.name) : (v.nameEn || v.name)} {v.age && `(${v.age})`}
                                                                </span>
                                                                {isContacted ? (
                                                                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '6px', background: 'rgba(34, 197, 94, 0.2)', color: '#4ADE80' }}>
                                                                        ✅ संपर्कित
                                                                    </span>
                                                                ) : (
                                                                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '6px', background: 'rgba(148, 163, 184, 0.2)', color: '#94A3B8' }}>
                                                                        ⏳ संपर्क बाकी
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '2px' }}>
                                                                ({v.relationType === 'Husband' ? 'पति' : 'पिता'}) - {v.relativeName}
                                                            </div>
                                                            <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '2px' }}>
                                                                📍 {v.houseNumber ? `मकान संख्या- ${v.houseNumber}, ` : ''}{v.village || ''}
                                                            </div>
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
                                                                canDirectCall ? (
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
                                                                    <span style={{ color: '#CBD5E1', fontSize: '13px', fontWeight: '700' }}>📞 {v.mobile}</span>
                                                                )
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
                                                                onClick={() => {
                                                                    setViewVoter({ ...v, family: [] });
                                                                    setIsEditing(false);
                                                                    setEditData(formatVoterForEdit(v));
                                                                    setIsLoadingFamily(true);
                                                                    getVoterWithFamily(v.id).then(fullData => {
                                                                        if (fullData) {
                                                                            setViewVoter(fullData);
                                                                            setEditData(formatVoterForEdit(fullData));
                                                                        }
                                                                        setIsLoadingFamily(false);
                                                                    });
                                                                }}
                                                                style={{
                                                                    padding: '6px 12px', borderRadius: '8px', border: '1px solid #334155',
                                                                    background: 'transparent', color: '#94A3B8', fontSize: '12px', cursor: 'pointer',
                                                                    display: 'flex', alignItems: 'center', gap: '4px'
                                                                }}>
                                                                <Eye size={14} /> ऑप्शन और एडिट
                                                            </button>
                                                        </td>
                                                    </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                    {voters.length === 0 && (
                                        <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
                                            कोई डेटा नहीं मिला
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

            {/* Modal (View Details) */}
            {
                viewVoter && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s' }}>
                        <div style={{ background: 'white', width: '90%', maxWidth: '900px', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', maxHeight: '90vh' }}>
                            <div style={{ padding: '24px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(to right, #F8FAFC, white)' }}>
                                <div>
                                    <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A' }}>{viewVoter.name}</h2>
                                    <div style={{ color: '#64748B', fontSize: '14px', fontWeight: '500' }}>EPIC: <span style={{ fontFamily: 'monospace', color: '#4338CA' }}>{viewVoter.epic}</span></div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <button
                                        type="button"
                                        onClick={() => setTaggingVoter(viewVoter)}
                                        style={{ ...glassButtonStyle, background: '#FEF3C7', color: '#B45309', border: '1.5px solid #FDE68A', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '900' }}
                                    >
                                        <Tag size={16} /> 🏷️ टैग व पहचान (Tags)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSlipModalVoter(viewVoter)}
                                        style={{ ...glassButtonStyle, background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    >
                                        <Printer size={16} /> 🖨️ मतदाता पर्ची
                                    </button>
                                    <button
                                        onClick={() => {
                                            setDeleteEciModalVoter(viewVoter);
                                            setViewVoter(null);
                                        }}
                                        style={{ ...glassButtonStyle, background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    >
                                        <Trash2 size={16} /> ECI से हटाएं
                                    </button>
                                    {!isEditing ? (
                                        <button onClick={() => setIsEditing(true)} style={{ ...glassButtonStyle, background: '#4338CA', color: 'white', border: 'none' }}>
                                            <Edit2 size={16} /> एडिट (Edit)
                                        </button>
                                    ) : (
                                        <button onClick={handleSaveEdit} disabled={isSaving} style={{ ...glassButtonStyle, background: '#059669', color: 'white', border: 'none' }}>
                                            {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} सुरक्षित करें (Save)
                                        </button>
                                    )}
                                    <button onClick={() => { setViewVoter(null); setIsEditing(false); }} style={{ background: '#F1F5F9', border: 'none', padding: '8px', borderRadius: '50%', cursor: 'pointer' }}><X size={20} color="#64748B" /></button>
                                </div>
                            </div>
                            <div style={{ padding: '32px', overflowY: 'auto' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
                                    {/* Column 1: Personal Info */}
                                    <div>
                                        <h4 style={{ fontWeight: '800', marginBottom: '16px', color: '#334155', textTransform: 'uppercase', fontSize: '12px', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <User size={14} /> Personal Information
                                            {isEditing && <span style={{ color: '#4338CA', fontSize: '10px' }}>(Editing Mode)</span>}
                                        </h4>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                                            {!isEditing ? (
                                                <>
                                                    <InfoBox label="Father/Husband" value={viewVoter.relativeName} />
                                                    <InfoBox label="Age / Gender" value={`${viewVoter.age} Yrs, ${viewVoter.gender}`} />
                                                    <InfoBox label="Mobile" value={viewVoter.mobile || '---'} />
                                                    <InfoBox label="वर्ग / जाति (Category / Caste)" value={`${viewVoter.casteCategory || ''} ${viewVoter.caste ? `(${viewVoter.caste})` : ''}`.trim() || 'N/A'} />
                                                    <InfoBox label="Village" value={viewVoter.village} />
                                                    <InfoBox label="Booth Number" value={viewVoter.boothNumber} />

                                                    {/* Family Head Status Box */}
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: viewVoter.isHead ? '#FEF3C7' : '#F8FAFC', borderRadius: '14px', border: viewVoter.isHead ? '1.5px solid #F59E0B' : '1px solid #E2E8F0', marginTop: '6px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                            <span style={{ fontSize: '20px' }}>👑</span>
                                                            <div>
                                                                <div style={{ fontSize: '13px', fontWeight: '800', color: viewVoter.isHead ? '#92400E' : '#334155' }}>
                                                                    {viewVoter.isHead ? 'परिवार का मुखिया (Head of Family)' : 'सामान्य सदस्य (Not Head)'}
                                                                </div>
                                                                <div style={{ fontSize: '11px', color: '#64748B' }}>
                                                                    {viewVoter.isHead ? 'इस परिवार के मुख्य संपर्क व्यक्ति' : 'इस सदस्य को मुखिया बनाने के लिए क्लिक करें'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {!viewVoter.isHead && (
                                                            <button
                                                                onClick={() => handleSetHeadAction(viewVoter.id)}
                                                                style={{ background: '#F59E0B', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)' }}
                                                            >
                                                                👑 मुखिया बनाएं
                                                            </button>
                                                        )}
                                                    </div>
                                                </>
                                            ) : (
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                                    <div style={{ gridColumn: 'span 2' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>FULL NAME</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} value={editData.name || ''} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>RELATIVE NAME</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} value={editData.relativeName || ''} onChange={(e) => setEditData({ ...editData, relativeName: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>EPIC NUMBER</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} value={editData.epic || ''} onChange={(e) => setEditData({ ...editData, epic: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>RELATION</label>
                                                        <select style={{ ...inputStyle, padding: '10px' }} value={editData.relationType || 'Father'} onChange={(e) => setEditData({ ...editData, relationType: e.target.value })}>
                                                            <option value="Father">Father</option>
                                                            <option value="Husband">Husband</option>
                                                            <option value="Mother">Mother</option>
                                                            <option value="Other">Other</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>AGE</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} type="number" value={editData.age || ''} onChange={(e) => setEditData({ ...editData, age: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>GENDER</label>
                                                        <select style={{ ...inputStyle, padding: '10px' }} value={editData.gender || 'M'} onChange={(e) => setEditData({ ...editData, gender: e.target.value })}>
                                                            <option value="M">Male</option>
                                                            <option value="F">Female</option>
                                                            <option value="O">Other</option>
                                                        </select>
                                                    </div>
                                                    <div style={{ gridColumn: 'span 2' }}>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>MOBILE NUMBER</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} value={editData.mobile || ''} onChange={(e) => setEditData({ ...editData, mobile: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>HOUSE NO</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} value={editData.houseNumber || ''} onChange={(e) => setEditData({ ...editData, houseNumber: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>VILLAGE/WARD</label>
                                                        <input style={{ ...inputStyle, padding: '10px' }} value={editData.village || ''} onChange={(e) => setEditData({ ...editData, village: e.target.value })} />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>वर्ग (CATEGORY)</label>
                                                        <select
                                                            style={{ ...inputStyle, padding: '10px' }}
                                                            value={editData.casteCategoryKey || ''}
                                                            onChange={(e) => {
                                                                const selectedKey = e.target.value;
                                                                const dbCat = selectedKey.includes('OBC') ? 'OBC' : selectedKey.includes('EBC') ? 'EBC' : selectedKey.includes('SC') ? 'SC' : selectedKey.includes('ST') ? 'ST' : selectedKey.includes('Minority') ? 'Minority' : selectedKey.includes('General') ? 'General' : '';
                                                                setEditData({ ...editData, casteCategoryKey: selectedKey, casteCategory: dbCat, caste: '' });
                                                            }}
                                                        >
                                                            <option value="">--चुनें--</option>
                                                            {Object.keys(CASTE_OPTIONS).map(k => <option key={k} value={k}>{k}</option>)}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>जाति (CASTE)</label>
                                                        <select
                                                            style={{ ...inputStyle, padding: '10px' }}
                                                            value={editData.caste || ''}
                                                            disabled={!editData.casteCategoryKey}
                                                            onChange={(e) => setEditData({ ...editData, caste: e.target.value })}
                                                        >
                                                            <option value="">--चुनें--</option>
                                                            {editData.casteCategoryKey && CASTE_OPTIONS[editData.casteCategoryKey]?.map((c: string) => (
                                                                <option key={c} value={c}>{c}</option>
                                                            ))}
                                                            {editData.caste && editData.casteCategoryKey && !CASTE_OPTIONS[editData.casteCategoryKey]?.includes(editData.caste) && (
                                                                <option value={editData.caste}>{editData.caste}</option>
                                                            )}
                                                        </select>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Column 2: Operational Data & Family */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                                        <div style={{ background: '#F8FAFC', padding: '24px', borderRadius: '24px', border: '1px solid #E2E8F0' }}>
                                            <h4 style={{ fontWeight: '800', marginBottom: '16px', color: '#334155', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Users size={16} /> Family ({viewVoter.family?.length || 0})
                                            </h4>

                                            {/* Family Add Search */}
                                            <div style={{ position: 'relative', marginBottom: '16px' }}>
                                                <Search size={14} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
                                                <input
                                                    placeholder="परिवार में सदस्य जोड़ें (नाम/EPIC)..."
                                                    value={familySearch}
                                                    onChange={(e) => handleFamilySearch(e.target.value)}
                                                    style={{ ...inputStyle, padding: '10px 10px 10px 34px', fontSize: '12px' }}
                                                />
                                                {familyResults.length > 0 && (
                                                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', borderRadius: '12px', zIndex: 10, marginTop: '4px', border: '1px solid #E2E8F0', maxHeight: '200px', overflowY: 'auto' }}>
                                                        {familyResults.map(r => (
                                                            <div key={r.id} onClick={() => handleAddToFamilyAction(r.id)} style={{ padding: '10px', borderBottom: '1px solid #F1F5F9', cursor: 'pointer', fontSize: '13px' }}>
                                                                <div style={{ fontWeight: '700' }}>{r.name}</div>
                                                                <div style={{ fontSize: '11px', color: '#64748B' }}>{r.relativeName} | Booth {r.boothNumber}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {isLoadingFamily ? <Loader2 className="animate-spin" /> : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                    {viewVoter.family?.map((f: any) => {
                                                        const isCurrentHead = Boolean(f.isHead);
                                                        return (
                                                            <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', padding: '12px', borderRadius: '12px', border: isCurrentHead ? '1.5px solid #F59E0B' : '1px solid #E2E8F0', boxShadow: isCurrentHead ? '0 2px 8px rgba(245, 158, 11, 0.15)' : 'none', opacity: f.id === viewVoter.id ? 1 : 0.9 }}>
                                                                <div>
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                        <span style={{ fontWeight: '800', fontSize: '14px', color: '#1E293B' }}>{f.name}</span>
                                                                        {isCurrentHead && (
                                                                            <span style={{ background: '#FEF3C7', color: '#B45309', fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                                👑 मुखिया (Head)
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '2px' }}>{f.age} Yrs, {f.relationType} {f.mobile ? `| 📞 ${f.mobile}` : ''}</span>
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                    {!isCurrentHead ? (
                                                                        <button
                                                                            onClick={() => handleSetHeadAction(f.id)}
                                                                            title="इस सदस्य को परिवार का मुखिया बनाएं"
                                                                            style={{ background: '#FEF3C7', border: '1px solid #FDE68A', color: '#92400E', cursor: 'pointer', padding: '4px 8px', borderRadius: '8px', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                        >
                                                                            👑 मुखिया बनाएं
                                                                        </button>
                                                                    ) : (
                                                                        <span style={{ color: '#F59E0B', fontSize: '16px' }}>👑</span>
                                                                    )}
                                                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: f.supportStatus === 'Support' ? '#22C55E' : f.supportStatus === 'Oppose' ? '#EF4444' : '#CBD5E1' }}></div>
                                                                    {f.id !== viewVoter.id && (
                                                                        <button onClick={() => handleRemoveFromFamilyAction(f.id)} title="परिवार से अलग करें" style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px' }}>
                                                                            <UserMinus size={14} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>

                                        <div style={{ background: '#F8FAFC', padding: '24px', borderRadius: '24px', border: '1px solid #E2E8F0' }}>
                                            <h4 style={{ fontWeight: '800', marginBottom: '16px', color: '#334155' }}>Operational Data</h4>

                                            {/* 📍 DOOR-TO-DOOR VISIT & GPS VERIFICATION BOX */}
                                            <div style={{
                                                background: '#F0FDF4',
                                                border: '1.5px solid #BBF7D0',
                                                borderRadius: '16px',
                                                padding: '14px 16px',
                                                marginBottom: '14px',
                                                boxShadow: '0 2px 8px rgba(34, 197, 94, 0.08)'
                                            }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                                    <div>
                                                        <div style={{ fontSize: '13px', fontWeight: '900', color: '#166534', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <MapPin size={16} color="#16A34A" /> डोर-टू-डोर विजिट व लोकेशन सत्यापन
                                                        </div>
                                                        <div style={{ fontSize: '12px', color: '#15803D', marginTop: '2px', fontWeight: '700' }}>
                                                            {(() => {
                                                                const isLocVerified = viewVoter.household?.locationStatus === 'Field_Verified' || (viewVoter.household?.latitude && viewVoter.household?.longitude);
                                                                const lastVisit = viewVoter.household?.visits?.[0];
                                                                if (isLocVerified) {
                                                                    return `✅ फील्ड GPS सत्यापित (${Number(viewVoter.household?.latitude).toFixed(4)}, ${Number(viewVoter.household?.longitude).toFixed(4)})`;
                                                                }
                                                                if (lastVisit) {
                                                                    return `✅ संपर्कित घर (विजिट दर्ज)`;
                                                                }
                                                                return `⏳ संपर्क बाकी (अनुमानित लोकेशन)`;
                                                            })()}
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                                        {(viewVoter.household?.locationStatus === 'Field_Verified' || (viewVoter.household?.latitude && viewVoter.household?.longitude) || (viewVoter.household?.visits && viewVoter.household?.visits?.length > 0)) && (
                                                            <button
                                                                type="button"
                                                                disabled={isRecordingVisit}
                                                                onClick={() => handleDirectVisitReset(viewVoter)}
                                                                title="फील्ड GPS लोकेशन व विजिट हटाएं"
                                                                style={{
                                                                    background: '#FEF2F2',
                                                                    color: '#DC2626',
                                                                    border: '1.5px solid #FCA5A5',
                                                                    padding: '8px 12px',
                                                                    borderRadius: '10px',
                                                                    fontSize: '12px',
                                                                    fontWeight: '800',
                                                                    cursor: 'pointer',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '5px',
                                                                    transition: 'all 0.2s'
                                                                }}
                                                            >
                                                                <Trash2 size={14} /> लोकेशन हटाएं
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
                                                                padding: '8px 16px',
                                                                borderRadius: '10px',
                                                                fontSize: '12px',
                                                                fontWeight: '900',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '6px',
                                                                boxShadow: '0 4px 10px rgba(22, 163, 74, 0.3)',
                                                                transition: 'all 0.2s'
                                                            }}
                                                        >
                                                            {isRecordingVisit ? <Loader2 className="animate-spin" size={14} /> : <MapPin size={14} />}
                                                            <span>{viewVoter.household?.locationStatus === 'Field_Verified' ? 'पुनः GPS लोकेशन लें' : '📍 विजिट दर्ज करें व GPS लें'}</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {visitSuccessMsg && (
                                                    <div style={{ background: '#DCFCE7', color: '#14532D', padding: '8px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', border: '1px solid #86EFAC', marginTop: '10px' }}>
                                                        {visitSuccessMsg}
                                                    </div>
                                                )}
                                            </div>

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                <div>
                                                    <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>POLL DAY STATUS</label>
                                                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                                                        <button
                                                            onClick={async () => {
                                                                const newVal = !editData.isVoted;
                                                                setEditData({ ...editData, isVoted: newVal });
                                                                if (!isEditing) {
                                                                    try {
                                                                        await updateVoter(viewVoter.id, { isVoted: newVal });
                                                                    } catch (e: any) {
                                                                        alert(e.message);
                                                                    }
                                                                }
                                                            }}
                                                            style={{
                                                                flex: 1, padding: '10px', borderRadius: '12px', border: 'none', fontWeight: '700', fontSize: '13px',
                                                                background: editData.isVoted ? '#DCFCE7' : '#F1F5F9',
                                                                color: editData.isVoted ? '#166534' : '#64748B',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            {editData.isVoted ? '✅ VOTED' : '❌ NOT VOTED'}
                                                        </button>
                                                    </div>
                                                </div>

                                                {!isEditing ? (
                                                    <>
                                                        <InfoBox 
                                                            label="Support Status (मतदाता का मूड)" 
                                                            value={getSupportBadgeInfo(viewVoter, options.parties).text} 
                                                        />
                                                        <InfoBox label="Verification" value={viewVoter.verificationStatus} />

                                                        {/* ⭐ SPECIAL TAGS BOX - ONLY SHOW IF AT LEAST ONE TAG IS MARKED */}
                                                        {(viewVoter.isOutstation || viewVoter.isInfluencer || viewVoter.needsPickup || viewVoter.isPwD) && (
                                                            <div style={{ background: '#FFFBEB', border: '1.5px solid #FDE68A', borderRadius: '14px', padding: '14px 16px' }}>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                                                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#92400E', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                                        🏷️ मतदाता टैग (Tags)
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setTaggingVoter(viewVoter)}
                                                                        style={{ padding: '4px 10px', background: '#F59E0B', color: 'white', border: 'none', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer' }}
                                                                    >
                                                                        बदलें / एडिट
                                                                    </button>
                                                                </div>
                                                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                                                    {viewVoter.isOutstation && <span style={{ background: '#E0F2FE', color: '#0369A1', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>✈️ प्रवासी ({viewVoter.outstationCity || 'बाहर'})</span>}
                                                                    {viewVoter.isInfluencer && <span style={{ background: '#FEF3C7', color: '#B45309', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>🌟 इन्फ्लुएंसर ({viewVoter.influencerDesignation || 'लीडर'})</span>}
                                                                    {viewVoter.needsPickup && <span style={{ background: '#DCFCE7', color: '#166534', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>🚐 पिकअप ({viewVoter.pickupStatus || 'बाकी'})</span>}
                                                                    {viewVoter.isPwD && <span style={{ background: '#FEE2E2', color: '#991B1B', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>♿ दिव्यांग (PwD)</span>}
                                                                </div>
                                                            </div>
                                                        )}

                                                        <InfoBox label="Notes" value={viewVoter.notes} />
                                                    </>
                                                ) : (
                                                    <>
                                                        <div>
                                                            <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', display: 'block', marginBottom: '6px' }}>
                                                                1. समर्थन मूड (PRIMARY MOOD)
                                                            </label>
                                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const cur = editData.supportStatus || 'Neutral';
                                                                        const sub = cur === 'Support_Party' ? 'Support_Party' : cur === 'Support_Candidate' ? 'Support_Candidate' : 'Support';
                                                                        setEditData({ ...editData, supportStatus: sub, votedPartyId: null });
                                                                    }}
                                                                    style={{
                                                                        padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer',
                                                                        border: editData.supportStatus?.startsWith('Support') ? '2px solid #16A34A' : '1px solid #CBD5E1',
                                                                        background: editData.supportStatus?.startsWith('Support') ? '#DCFCE7' : 'white',
                                                                        color: editData.supportStatus?.startsWith('Support') ? '#166534' : '#475569'
                                                                    }}
                                                                >
                                                                    ✅ पक्ष
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditData({ ...editData, supportStatus: 'Neutral', votedPartyId: null })}
                                                                    style={{
                                                                        padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer',
                                                                        border: (!editData.supportStatus || editData.supportStatus === 'Neutral' || editData.supportStatus === 'तटस्थ') ? '2px solid #64748B' : '1px solid #CBD5E1',
                                                                        background: (!editData.supportStatus || editData.supportStatus === 'Neutral' || editData.supportStatus === 'तटस्थ') ? '#F1F5F9' : 'white',
                                                                        color: (!editData.supportStatus || editData.supportStatus === 'Neutral' || editData.supportStatus === 'तटस्थ') ? '#1E293B' : '#64748B'
                                                                    }}
                                                                >
                                                                    ⚪ न्यूट्रल
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const cur = editData.supportStatus || 'Neutral';
                                                                        const sub = cur === 'Oppose_Party' ? 'Oppose_Party' : cur === 'Oppose_Candidate' ? 'Oppose_Candidate' : 'Oppose';
                                                                        setEditData({ ...editData, supportStatus: sub });
                                                                    }}
                                                                    style={{
                                                                        padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer',
                                                                        border: editData.supportStatus?.startsWith('Oppose') ? '2px solid #DC2626' : '1px solid #CBD5E1',
                                                                        background: editData.supportStatus?.startsWith('Oppose') ? '#FEE2E2' : 'white',
                                                                        color: editData.supportStatus?.startsWith('Oppose') ? '#991B1B' : '#475569'
                                                                    }}
                                                                >
                                                                    ❌ विपक्ष
                                                                </button>
                                                            </div>

                                                            {/* Level 2: Sub-layer target */}
                                                            {editData.supportStatus?.startsWith('Support') && (
                                                                <div style={{ marginBottom: '10px' }}>
                                                                    <label style={{ fontSize: '11px', fontWeight: '800', color: '#166534', display: 'block', marginBottom: '4px' }}>
                                                                        2. किसके पक्ष में हैं?
                                                                    </label>
                                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                                                                        {[
                                                                            { label: '👥 दोनों', val: 'Support' },
                                                                            { label: '🚩 केवल पार्टी', val: 'Support_Party' },
                                                                            { label: '👤 केवल प्रत्याशी', val: 'Support_Candidate' }
                                                                        ].map(opt => (
                                                                            <button
                                                                                key={opt.val}
                                                                                type="button"
                                                                                onClick={() => setEditData({ ...editData, supportStatus: opt.val })}
                                                                                style={{
                                                                                    padding: '6px 2px', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer',
                                                                                    border: editData.supportStatus === opt.val ? '2px solid #16A34A' : '1px solid #E2E8F0',
                                                                                    background: editData.supportStatus === opt.val ? '#F0FDF4' : 'white',
                                                                                    color: editData.supportStatus === opt.val ? '#166534' : '#475569'
                                                                                }}
                                                                            >
                                                                                {opt.label}
                                                                            </button>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Level 2 & 3: If Oppose */}
                                                            {editData.supportStatus?.startsWith('Oppose') && (
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                                                                    <div>
                                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#991B1B', display: 'block', marginBottom: '4px' }}>
                                                                            2. किसके विपक्ष में हैं?
                                                                        </label>
                                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                                                                            {[
                                                                                { label: '👥 दोनों विरोधी', val: 'Oppose' },
                                                                                { label: '🚩 केवल पार्टी', val: 'Oppose_Party' },
                                                                                { label: '👤 केवल प्रत्याशी', val: 'Oppose_Candidate' }
                                                                            ].map(opt => (
                                                                                <button
                                                                                    key={opt.val}
                                                                                    type="button"
                                                                                    onClick={() => setEditData({ ...editData, supportStatus: opt.val })}
                                                                                    style={{
                                                                                        padding: '6px 2px', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer',
                                                                                        border: editData.supportStatus === opt.val ? '2px solid #DC2626' : '1px solid #E2E8F0',
                                                                                        background: editData.supportStatus === opt.val ? '#FEF2F2' : 'white',
                                                                                        color: editData.supportStatus === opt.val ? '#991B1B' : '#475569'
                                                                                    }}
                                                                                >
                                                                                    {opt.label}
                                                                                </button>
                                                                            ))}
                                                                        </div>
                                                                    </div>

                                                                    <div>
                                                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#991B1B', display: 'block', marginBottom: '4px' }}>
                                                                            3. किस विपक्षी पार्टी का समर्थक है? (पार्टी चुनें)
                                                                        </label>
                                                                        <select
                                                                            value={editData.votedPartyId || ''}
                                                                            onChange={(e) => setEditData({ ...editData, votedPartyId: e.target.value ? Number(e.target.value) : null })}
                                                                            style={{
                                                                                ...inputStyle,
                                                                                padding: '8px 12px',
                                                                                background: '#FEF2F2',
                                                                                border: '1.5px solid #FCA5A5',
                                                                                fontSize: '12px',
                                                                                fontWeight: '800',
                                                                                color: '#7F1D1D'
                                                                            }}
                                                                        >
                                                                            <option value="">-- पार्टी सेलेक्ट करें --</option>
                                                                            {(options.parties && options.parties.length > 0 ? options.parties : DEFAULT_OPPOSITION_PARTIES).map((p: any) => (
                                                                                <option key={p.id} value={p.id}>{p.name}</option>
                                                                            ))}
                                                                        </select>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>NOTES</label>
                                                            <textarea style={{ ...inputStyle, padding: '10px', height: '80px', resize: 'none' }} value={editData.notes} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} />
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {isEditing && (
                                    <div style={{ marginTop: '32px', display: 'flex', gap: '12px' }}>
                                        <button onClick={handleSaveEdit} disabled={isSaving} style={{ flex: 1, background: '#4338CA', color: 'white', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                            {isSaving && <Loader2 className="animate-spin" size={20} />} सुरक्षित करें (Save Changes)
                                        </button>
                                        <button onClick={() => setIsEditing(false)} style={{ flex: 1, background: '#F1F5F9', color: '#64748B', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: '800', cursor: 'pointer' }}>
                                            कैंसिल (Cancel)
                                        </button>
                                    </div>
                                )}

                                <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid #E2E8F0' }}>
                                    <h4 style={{ fontWeight: '800', marginBottom: '16px', color: '#0F172A', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{ background: '#FEE2E2', padding: '6px', borderRadius: '8px' }}><ShieldCheck size={18} color="#E11D48" /></div>
                                        ECI समन्वय (Voter List Cleanup)
                                    </h4>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <button
                                            disabled={isSaving}
                                            onClick={() => handleUpdateEciStatus(viewVoter.id, 'CORRECTION_REQUIRED')}
                                            style={{ flex: 1, padding: '16px', borderRadius: '16px', border: '1px solid #FFE4E6', background: '#FFF1F2', color: '#E11D48', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                        >
                                            <UserMinus size={18} /> ECI से हटवाएं (Fake / Dead / Moved)
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
            {/* ADD VOTER MODAL (ECI MISSING / NEW VOTER) */}
            {
                isAddModalOpen && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.2s' }}>
                        <div style={{ background: 'white', width: '90%', maxWidth: '600px', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', maxHeight: '90vh', overflowY: 'auto' }}>
                            <div style={{ padding: '24px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0F172A' }}>{lang === 'hi' ? 'नया वोटर / ECI अनुरोध' : 'Add Voter / ECI Request'}</h2>
                                <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={20} color="#64748B" /></button>
                            </div>
                            <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

                                {/* Top Toggle Switch */}
                                <div style={{ display: 'flex', background: '#F1F5F9', padding: '6px', borderRadius: '16px', gap: '6px' }}>
                                    <button
                                        type="button"
                                        onClick={() => setAddVoterCardType('HAS_CARD')}
                                        style={{
                                            flex: 1,
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: 'none',
                                            fontWeight: '800',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            background: addVoterCardType === 'HAS_CARD' ? '#0D9488' : 'transparent',
                                            color: addVoterCardType === 'HAS_CARD' ? 'white' : '#64748B',
                                            transition: 'all 0.2s ease',
                                            boxShadow: addVoterCardType === 'HAS_CARD' ? '0 4px 12px rgba(13, 148, 136, 0.25)' : 'none'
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
                                            border: 'none',
                                            fontWeight: '800',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            background: addVoterCardType === 'MAKE_CARD' ? '#2563EB' : 'transparent',
                                            color: addVoterCardType === 'MAKE_CARD' ? 'white' : '#64748B',
                                            transition: 'all 0.2s ease',
                                            boxShadow: addVoterCardType === 'MAKE_CARD' ? '0 4px 12px rgba(37, 99, 235, 0.25)' : 'none'
                                        }}
                                    >
                                        ➕ मतदाता कार्ड बनवाना है
                                    </button>
                                </div>

                                {addVoterCardType === 'MAKE_CARD' && (
                                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '12px', padding: '10px 14px', fontSize: '12px', color: '#1E40AF', fontWeight: '700', lineHeight: '1.4' }}>
                                        ℹ️ यह रिकॉर्ड सीधे <b>निर्वाचन आयोग अपडेट (ECI में जुड़वाएं)</b> में भेजा जाएगा।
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
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'गांव/वार्ड' : 'Village/Ward'}</label>
                                        <input style={inputStyle} placeholder={lang === 'hi' ? 'गांव का नाम' : 'Village name'} value={newVoter.village} onChange={(e) => setNewVoter({ ...newVoter, village: e.target.value })} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={{ fontSize: '13px', fontWeight: '700', color: '#64748B', marginBottom: '8px', display: 'block' }}>{lang === 'hi' ? 'बूथ संख्या' : 'Booth Number'}</label>
                                        <input style={inputStyle} disabled={effectiveWorkerType === 'BOOTH_MANAGER'} placeholder="Eg. 45" type="number" value={newVoter.boothNumber} onChange={(e) => setNewVoter({ ...newVoter, boothNumber: e.target.value })} />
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
                                                const dbCat = selectedKey.includes('OBC') ? 'OBC' : selectedKey.includes('EBC') ? 'EBC' : selectedKey.includes('SC') ? 'SC' : selectedKey.includes('ST') ? 'ST' : selectedKey.includes('Minority') ? 'Minority' : selectedKey.includes('General') ? 'General' : '';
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
                                    onClick={handleAddVoterSubmit}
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
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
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

            {/* Cascading Support Status Modal */}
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
                assemblyName={options?.assemblyName || (assignedBooth?.assembly?.name ? `${assignedBooth.assembly.number} - ${assignedBooth.assembly.name}` : "")}
                candidateName={options?.assembly?.candidateName || "प्रत्याशी"}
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
        </div>
    );
}
