'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import {
    Search, Filter, Users, MapPin, Phone, Edit2, Eye, User, Home,
    ChevronDown, ChevronUp, X, Loader2, Crown, Printer, UserPlus,
    RefreshCw, CheckCircle
} from 'lucide-react';
import {
    getVoters, getFilterOptions, updateVoterFeedback, getVoterWithFamily,
    createVoter, verifyVoter, deleteVoter, getVoterEditRequests,
    approveVoterEditRequest, rejectVoterEditRequest, updateVoter, getAllVotersForExport
} from '@/app/actions/voters';
import { getAssemblies } from '@/app/actions/admin';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import { SearchableSelect } from '@/components/SearchableSelect';
import HouseholdsTabView from '@/components/voters/HouseholdsTabView';
import MapTabView from '@/components/voters/MapTabView';
import { SupportStatusModal, getSupportBadgeInfo, DEFAULT_OPPOSITION_PARTIES } from '@/components/voters/SupportStatusModal';

// --- STYLES & SUB-COMPONENTS (From CandidateView) ---

const glassButtonStyle = {
    padding: '10px 20px',
    background: 'rgba(255,255,255,0.15)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '12px',
    fontWeight: '700' as const,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    backdropFilter: 'blur(4px)',
    color: 'white'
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
    fontWeight: '700' as const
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
        border: '1px solid rgba(255,255,255,0.1)',
        color: 'white'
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

const CATEGORY_DEFAULT_CASTES: Record<string, string[]> = {
    'सामान्य': ['ब्राह्मण', 'क्षत्रिय/राजपूत', 'कायस्थ/लाला', 'वैश्य/बनिया', 'त्यागी', 'भूमिहार', 'अन्य'],
    'ओबीसी': ['यादव', 'कुर्मी/पटेल', 'मौर्य/कुशवाहा', 'प्रजापति/कुम्हार', 'विश्वकर्मा', 'पाल/बघेल', 'राजभर', 'गुर्जर', 'जाट', 'लोधी', 'अन्य ओबीसी'],
    'ईबीसी': ['बिंद', 'कश्यप/निषाद', 'मल्लाह', 'नाई/सेन', 'तेली/साहू', 'चौहान/लोनिया', 'पाल/गड़ेरिया', 'अन्य ईबीसी'],
    'एससी': ['जाटव/रविदास', 'पासी', 'धोबी/कनौजिया', 'कोरी', 'बाल्मीकि', 'सोनकर/खटीक', 'गोंड', 'धानुक', 'अन्य एससी'],
    'एसटी': ['गोंड', 'खरवार', 'थारू', 'सहरिया', 'कोल', 'अन्य एसटी'],
    'अल्पसंख्यक': ['मुस्लिम', 'ईसाई', 'सिख', 'बौद्ध', 'जैन', 'पारसी', 'अन्य अल्पसंख्यक'],
    'अज्ञात': ['अज्ञात / अन्य']
};

const MASTER_ALL_CASTES = Array.from(new Set(Object.values(CATEGORY_DEFAULT_CASTES).flat()));

export default function AdminVotersPage() {
    const [assemblies, setAssemblies] = useState<any[]>([]);
    const [selectedState, setSelectedState] = useState<string | null>(null);
    const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
    const [selectedAssembly, setSelectedAssembly] = useState<number | null>(null);
    const [lang, setLang] = useState('hi');

    useEffect(() => {
        const saved = typeof window !== 'undefined' ? localStorage.getItem('app_lang') : null;
        if (saved) setLang(saved);
    }, []);

    const [voters, setVoters] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'voters' | 'households' | 'map'>('voters');
    const [householdTotalCount, setHouseholdTotalCount] = useState<number | null>(null);
    const [mapPointsCount, setMapPointsCount] = useState<number | null>(null);
    const [isFilterExpanded, setIsFilterExpanded] = useState(false);
    const [viewVoter, setViewVoter] = useState<any | null>(null);
    const [isLoadingFamily, setIsLoadingFamily] = useState(false);

    // Add Voter State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newVoter, setNewVoter] = useState({
        name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
        mobile: '', epic: '', village: '', boothNumber: '', houseNumber: '', address: '',
        supportStatus: 'Neutral'
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);
    const [printAllVoters, setPrintAllVoters] = useState(false);
    const [printVoters, setPrintVoters] = useState<any[]>([]);
    const [isPrintLoading, setIsPrintLoading] = useState(false);

    const handleOpenPrintDialog = () => {
        setPrintAllVoters(false);
        setIsPrintDialogOpen(true);
    };

    const handlePrint = async () => {
        setIsPrintLoading(true);
        try {
            let votersToPrint: any[] = [];
            if (printAllVoters) {
                const result = await getAllVotersForExport(selectedAssembly!);
                votersToPrint = result;
            } else {
                const payload = { ...filters, assemblyId: selectedAssembly!, page: 1, pageSize: 99999 };
                const result = await getVoters(payload);
                votersToPrint = result.voters;
            }
            setPrintVoters(votersToPrint);
            setIsPrintDialogOpen(false);
            setTimeout(() => { window.print(); }, 300);
        } finally {
            setIsPrintLoading(false);
        }
    };

    const [pagination, setPagination] = useState({
        totalCount: 0,
        totalPages: 0,
        currentPage: 1,
        pageSize: 50
    });

    const [options, setOptions] = useState<any>({
        casteCategories: [], castes: [], subCastes: [], surnames: [], villages: [], booths: [], religions: [], parties: []
    });

    const [statusModalVoter, setStatusModalVoter] = useState<any | null>(null);
    const [filters, setFilters] = useState({
        search: '', booth: 'सभी बूथ', boothName: 'सभी बूथ नाम', status: 'सभी स्थिति', supportSubLayer: 'ALL', contactStatus: 'सभी', gender: 'सभी', village: 'सभी गांव',
        religion: 'सभी धर्म', casteCategory: 'सभी वर्ग', caste: 'सभी जाति', subCaste: 'सभी उपजाति', surname: 'सभी उपनाम',
        familySize: 'सभी परिवार', ageFilter: 'सभी आयु', pannaId: 'सभी पन्ना प्रमुख',
        isHead: false, isVoted: 'All', votedPartyId: '',
        page: 1, pageSize: 50
    });

    useEffect(() => {
        getAssemblies().then((data) => {
            setAssemblies(data);
            if (data && data.length > 0) {
                const savedAssemblyId = typeof window !== 'undefined' ? localStorage.getItem('admin_selected_assembly') : null;
                const foundSaved = savedAssemblyId ? data.find((a: any) => a.id === parseInt(savedAssemblyId)) : null;
                const targetAssembly = foundSaved || data[0];
                setSelectedAssembly(targetAssembly.id);
                setSelectedState(targetAssembly.state || null);
                setSelectedDistrict(targetAssembly.district || null);
            }
        });
    }, []);

    useEffect(() => {
        if (selectedAssembly) {
            getFilterOptions(selectedAssembly).then(setOptions);
        }
    }, [selectedAssembly]);

    const fetchVoters = async () => {
        if (!selectedAssembly) return;
        setLoading(true);
        try {
            const payload = {
                ...filters,
                isHead: filters.isHead ? 'true' : undefined,
                assemblyId: selectedAssembly
            };

            const result = await getVoters(payload);
            setVoters(result.voters);
            setPagination({
                totalCount: result.totalCount,
                totalPages: result.totalPages,
                currentPage: result.page,
                pageSize: filters.pageSize
            });
        } catch (error) {
            console.error("Admin fetch failed:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedAssembly) {
            const timeoutId = setTimeout(() => {
                fetchVoters();
            }, 300);
            return () => clearTimeout(timeoutId);
        }
    }, [
        selectedAssembly, filters.page, filters.search, filters.booth, filters.boothName, filters.status, filters.contactStatus, filters.gender, filters.village,
        filters.religion, filters.casteCategory, filters.caste, filters.subCaste, filters.familySize, filters.ageFilter,
        filters.isHead, filters.isVoted, filters.votedPartyId
    ]);

    const selectedBoothNum = filters.booth !== 'सभी बूथ' ? parseInt(filters.booth) : null;
    const selectedVillageName = filters.village !== 'सभी गांव' ? filters.village : null;

    const availableVillages = useMemo(() => {
        let vList = options.villages || [];
        if (selectedBoothNum && Array.isArray(options.villageBooths) && options.villageBooths.length > 0) {
            const matches = options.villageBooths
                .filter((vb: any) => vb.boothNumber === selectedBoothNum)
                .map((vb: any) => vb.village);
            if (matches.length > 0) {
                const filtered = vList.filter((vName: string) => matches.includes(vName));
                if (filtered.length > 0) return filtered;
            }
        }
        return vList;
    }, [options.villages, options.villageBooths, selectedBoothNum]);

    const availableBooths = useMemo(() => {
        let bList = options.booths || [];
        if (selectedVillageName && Array.isArray(options.villageBooths) && options.villageBooths.length > 0) {
            const matchedBoothNums = options.villageBooths
                .filter((vb: any) => vb.village === selectedVillageName)
                .map((vb: any) => vb.boothNumber);
            if (matchedBoothNums.length > 0) {
                const filtered = bList.filter((b: any) => typeof b === 'object' ? matchedBoothNums.includes(b.number) : matchedBoothNums.includes(parseInt(b)));
                if (filtered.length > 0) return filtered;
            }
        }
        return bList;
    }, [options.booths, options.villageBooths, selectedVillageName]);

    const filteredCastes = useMemo(() => {
        const dbCastes = Array.isArray(options.castes)
            ? options.castes.map((c: any) => typeof c === 'object' ? c.caste : c).filter(Boolean)
            : [];

        if (!filters.casteCategory || filters.casteCategory === 'सभी वर्ग') {
            return Array.from(new Set([...dbCastes, ...MASTER_ALL_CASTES])).filter(Boolean);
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

    const handleFilterChange = (e: any) => {
        const { name, value, type, checked } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
            page: 1
        }));
    };

    const handleAddVoterSubmit = async () => {
        if (!selectedAssembly) return;
        setIsSaving(true);
        try {
            await createVoter({ ...newVoter, assemblyId: selectedAssembly });
            setIsAddModalOpen(false);
            setNewVoter({
                name: '', age: '', gender: 'M', relativeName: '', relationshipType: '',
                mobile: '', epic: '', village: '', boothNumber: '', houseNumber: '', address: '',
                supportStatus: 'Neutral'
            });
            fetchVoters();
        } catch (error) {
            console.error(error);
            alert('Error creating voter');
        } finally {
            setIsSaving(false);
        }
    };

    const handleFullUpdate = async (id: number, data: any) => {
        try {
            await updateVoter(id, data);
            alert('Details Updated Successfully');
            const fullData = await getVoterWithFamily(id);
            setViewVoter(fullData);
            fetchVoters();
        } catch (e) {
            alert('Failed to update');
        }
    };

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.search && filters.search.trim() !== '') count++;
        if (filters.booth && filters.booth !== 'सभी बूथ') count++;
        if (filters.boothName && filters.boothName !== 'सभी बूथ नाम') count++;
        if (filters.village && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड') count++;
        if (filters.religion && filters.religion !== 'सभी धर्म') count++;
        if (filters.casteCategory && filters.casteCategory !== 'सभी वर्ग') count++;
        if (filters.caste && filters.caste !== 'सभी जाति') count++;
        if (filters.subCaste && filters.subCaste !== 'सभी उपजाति') count++;
        if (filters.familySize && filters.familySize !== 'सभी परिवार') count++;
        if (filters.ageFilter && filters.ageFilter !== 'सभी आयु') count++;
        if (filters.gender && filters.gender !== 'सभी') count++;
        if (filters.contactStatus && filters.contactStatus !== 'सभी') count++;
        if (filters.status && filters.status !== 'सभी स्थिति') count++;
        if (Boolean(filters.isHead)) count++;
        return count;
    }, [filters]);

    const handleExportToExcel = async () => {
        if (!selectedAssembly) return;
        setLoading(true);
        try {
            const allVoters = await getAllVotersForExport(selectedAssembly);

            const dataToExport = allVoters.map((v: any) => ({
                'Name (नाम)': v.name,
                'Age (आयु)': v.age,
                'Gender (लिंग)': v.gender === 'M' ? 'पुरुष' : 'महिला',
                'EPIC (पहचान पत्र)': v.epic,
                'Mobile (मोबाइल)': v.mobile,
                'Relative Name (रिश्तेदार)': v.relativeName,
                'Relation (रिश्ता)': v.relationshipType,
                'Village (गांव)': v.village,
                'Booth # (बूथ)': v.boothNumber,
                'House # (मकान)': v.houseNumber,
                'Support Status (समर्थन)': v.supportStatus,
                'Notes (नोट्स)': v.notes
            }));

            const worksheet = XLSX.utils.json_to_sheet(dataToExport);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Voters");

            const fileName = `Voter_List_${assembly?.name || 'Assembly'}_${new Date().toISOString().split('T')[0]}.xlsx`;
            XLSX.writeFile(workbook, fileName);

        } catch (error) {
            console.error("Export failed:", error);
            alert("डेटा डाउनलोड करने में समस्या आई।");
        } finally {
            setLoading(false);
        }
    };

    const handleClearFilters = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setFilters({
            search: '',
            booth: 'सभी बूथ',
            boothName: 'सभी बूथ नाम',
            status: 'सभी स्थिति',
            supportSubLayer: 'ALL',
            contactStatus: 'सभी',
            gender: 'सभी',
            village: 'सभी गांव',
            religion: 'सभी धर्म',
            casteCategory: 'सभी वर्ग',
            caste: 'सभी जाति',
            subCaste: 'सभी उपजाति',
            surname: 'सभी उपनाम',
            familySize: 'सभी परिवार',
            ageFilter: 'सभी आयु',
            pannaId: 'सभी पन्ना प्रमुख',
            isHead: false,
            isVoted: 'All',
            votedPartyId: '',
            page: 1,
            pageSize: 50
        });
    };

    const uniqueStates = Array.from(new Set(assemblies.map(a => a.state).filter(Boolean)));
    const uniqueDistricts = Array.from(new Set(assemblies.filter(a => !selectedState || a.state === selectedState).map(a => a.district).filter(Boolean)));
    const filteredAssemblies = assemblies.filter(a => (!selectedState || a.state === selectedState) && (!selectedDistrict || a.district === selectedDistrict));

    if (assemblies.length === 0 && !selectedAssembly) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
                <Loader2 className="animate-spin" size={40} color="#0D9488" />
            </div>
        );
    }

    const assembly = assemblies.find(a => a.id === selectedAssembly);

    return (
        <div style={{ paddingBottom: '100px', background: 'transparent', minHeight: '100vh', width: '100%', overflowX: 'hidden' }}>
            {/* Header section (Party Theme Gradient) */}
            <div style={{
                background: 'linear-gradient(135deg, var(--primary-bg, #0D9488) 0%, rgba(0,0,0,0.2) 100%), var(--primary-bg, #0D9488)',
                color: 'white',
                borderRadius: '0 0 32px 32px',
                padding: '28px 24px 24px 24px',
                marginBottom: '20px',
                position: 'relative',
                boxShadow: '0 10px 30px -5px rgba(0,0,0,0.2)'
            }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                        <div>
                            {/* Top Breadcrumb & Selectors */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                                <div style={{ padding: '4px 10px', background: 'rgba(255,255,255,0.2)', borderRadius: '20px', fontSize: '11px', fontWeight: '800', letterSpacing: '0.5px', backdropFilter: 'blur(5px)' }}>
                                    एडमिन: मेरे मतदाता
                                </div>

                                {/* State Selector Dropdown */}
                                <select
                                    value={selectedState || ''}
                                    onChange={(e) => {
                                        const newState = e.target.value || null;
                                        setSelectedState(newState);
                                        setSelectedDistrict(null);
                                        const stateAsms = newState ? assemblies.filter(a => a.state === newState) : assemblies;
                                        if (stateAsms.length > 0) {
                                            setSelectedAssembly(stateAsms[0].id);
                                            localStorage.setItem('admin_selected_assembly', String(stateAsms[0].id));
                                            if (stateAsms[0].district) setSelectedDistrict(stateAsms[0].district);
                                        }
                                    }}
                                    style={{
                                        background: 'rgba(255,255,255,0.18)',
                                        color: 'white',
                                        border: '1px solid rgba(255,255,255,0.3)',
                                        borderRadius: '10px',
                                        padding: '5px 12px',
                                        fontSize: '12px',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        outline: 'none'
                                    }}
                                >
                                    <option value="" style={{ color: '#1E293B' }}>-- सभी राज्य (All States) --</option>
                                    {uniqueStates.map(st => (
                                        <option key={st} value={st} style={{ color: '#1E293B' }}>{st}</option>
                                    ))}
                                </select>

                                {/* District Selector Dropdown */}
                                <select
                                    value={selectedDistrict || ''}
                                    onChange={(e) => {
                                        const newDistrict = e.target.value || null;
                                        setSelectedDistrict(newDistrict);
                                        const distAsms = assemblies.filter(a => (!selectedState || a.state === selectedState) && (!newDistrict || a.district === newDistrict));
                                        if (distAsms.length > 0) {
                                            setSelectedAssembly(distAsms[0].id);
                                            localStorage.setItem('admin_selected_assembly', String(distAsms[0].id));
                                            if (distAsms[0].state) setSelectedState(distAsms[0].state);
                                        }
                                    }}
                                    style={{
                                        background: 'rgba(255,255,255,0.18)',
                                        color: 'white',
                                        border: '1px solid rgba(255,255,255,0.3)',
                                        borderRadius: '10px',
                                        padding: '5px 12px',
                                        fontSize: '12px',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        outline: 'none'
                                    }}
                                >
                                    <option value="" style={{ color: '#1E293B' }}>-- सभी जिले (All Districts) --</option>
                                    {uniqueDistricts.map(d => (
                                        <option key={d} value={d} style={{ color: '#1E293B' }}>{d}</option>
                                    ))}
                                </select>

                                {/* Assembly Selector Dropdown */}
                                <select
                                    value={selectedAssembly || ''}
                                    onChange={(e) => {
                                        const newId = parseInt(e.target.value);
                                        setSelectedAssembly(newId);
                                        localStorage.setItem('admin_selected_assembly', String(newId));
                                        const found = assemblies.find(a => a.id === newId);
                                        if (found?.state) setSelectedState(found.state);
                                        if (found?.district) setSelectedDistrict(found.district);
                                    }}
                                    style={{
                                        background: 'white',
                                        color: 'var(--primary-bg, #0F766E)',
                                        border: '2px solid rgba(255,255,255,0.8)',
                                        borderRadius: '10px',
                                        padding: '4px 10px',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                        outline: 'none'
                                    }}
                                >
                                    {filteredAssemblies.map(a => (
                                        <option key={a.id} value={a.id} style={{ color: '#1E293B' }}>
                                            {a.number} - {a.nameHindi || a.name} {a.nameEnglish ? `(${a.nameEnglish})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Dynamic Count according to Active Tab */}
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
                                <span style={{ fontSize: '20px', fontWeight: '900', color: '#FEF08A' }}>
                                    {activeTab === 'households'
                                        ? (householdTotalCount !== null ? householdTotalCount.toLocaleString() : (loading ? '...' : pagination.totalCount.toLocaleString()))
                                        : activeTab === 'map'
                                            ? (mapPointsCount !== null ? mapPointsCount.toLocaleString() : (loading ? '...' : pagination.totalCount.toLocaleString()))
                                            : (loading ? <Loader2 className="animate-spin" size={16} /> : pagination.totalCount.toLocaleString())
                                    }
                                </span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button style={{ ...glassButtonStyle, padding: '6px 14px', fontSize: '12px' }} onClick={handleExportToExcel} disabled={loading}>
                                {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                                डाउनलोड
                            </button>
                            <button style={{ ...glassButtonStyle, padding: '6px 14px', fontSize: '12px' }} onClick={handleOpenPrintDialog}>
                                <Printer size={14} /> प्रिंट
                            </button>
                            <button style={{ ...glassButtonStyle, background: 'white', color: 'var(--primary-bg, #0F766E)', fontWeight: '800', padding: '6px 14px', fontSize: '12px' }} onClick={() => setIsAddModalOpen(true)}>
                                <UserPlus size={14} /> + वोटर
                            </button>
                        </div>
                    </div>
                </div>

                {/* 🌟 3 CORE TABS (No numbers in tabs, 3 equal tabs) */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '8px',
                    marginTop: '16px',
                    background: 'rgba(0, 0, 0, 0.22)',
                    padding: '4px',
                    borderRadius: '14px',
                    backdropFilter: 'blur(10px)'
                }}>
                    <button
                        onClick={() => setActiveTab('voters')}
                        style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: activeTab === 'voters' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                            background: activeTab === 'voters' ? 'white' : 'rgba(255,255,255,0.08)',
                            color: activeTab === 'voters' ? 'var(--primary-bg, #0F766E)' : 'white',
                            fontWeight: '800',
                            fontSize: '13px',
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
                        <span>👥 मतदाता</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('households')}
                        style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: activeTab === 'households' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                            background: activeTab === 'households' ? 'white' : 'rgba(255,255,255,0.08)',
                            color: activeTab === 'households' ? 'var(--primary-bg, #0F766E)' : 'white',
                            fontWeight: '800',
                            fontSize: '13px',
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
                        <span>🏡 हाउसहोल्ड</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('map')}
                        style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: activeTab === 'map' ? 'none' : '1px solid rgba(255,255,255,0.12)',
                            background: activeTab === 'map' ? 'white' : 'rgba(255,255,255,0.08)',
                            color: activeTab === 'map' ? 'var(--primary-bg, #0F766E)' : 'white',
                            fontWeight: '800',
                            fontSize: '13px',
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
                        <span>🗺️ लाइव नक्शा</span>
                    </button>
                </div>
            </div>

            <div style={{ padding: '0 12px' }}>

                {/* 2. OVERLAPPING FILTERS */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '24px',
                    padding: '20px 24px',
                    boxShadow: '0 12px 35px -5px rgba(0,0,0,0.06)',
                    marginTop: '-26px',
                    marginBottom: '20px',
                    position: 'relative',
                    zIndex: 20,
                    border: '1.5px solid rgba(255, 255, 255, 0.9)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isFilterExpanded ? '16px' : 0 }}>
                        <div onClick={() => setIsFilterExpanded(!isFilterExpanded)} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                            <div style={{ background: '#F0FDFA', padding: '6px', borderRadius: '10px' }}><Filter size={18} color="#0D9488" /></div>
                            <h3 style={{ fontSize: '18px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A', margin: 0 }}>
                                स्मार्ट फ़िल्टर और परिवार सर्च
                                {activeFilterCount > 0 && <span style={{ background: '#0D9488', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px' }}>{activeFilterCount}</span>}
                            </h3>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {activeFilterCount > 0 && (
                                <button
                                    onClick={handleClearFilters}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '6px 12px',
                                        borderRadius: '12px',
                                        border: '1px solid #FECACA',
                                        background: '#FEF2F2',
                                        color: '#DC2626',
                                        fontSize: '12px',
                                        fontWeight: '700',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <X size={14} /> फ़िल्टर साफ़ करें (Clear)
                                </button>
                            )}
                            <div onClick={() => setIsFilterExpanded(!isFilterExpanded)} style={{ padding: '6px', background: '#F8FAFC', borderRadius: '50%', cursor: 'pointer' }}>
                                {isFilterExpanded ? <ChevronUp size={16} color="#64748B" /> : <ChevronDown size={16} color="#64748B" />}
                            </div>
                        </div>
                    </div>

                    {isFilterExpanded && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                            <div style={{ gridColumn: 'span 2' }}>
                                <div style={{ position: 'relative' }}>
                                    <Search style={{ position: 'absolute', left: '16px', top: '14px', color: '#94A3B8' }} size={16} />
                                    <input name="search" placeholder="खोजें (नाम, फोन, EPIC, मकान नं, गाँव/मोहल्ला, पता)..." value={filters.search} onChange={handleFilterChange}
                                        style={{ width: '100%', padding: '12px 12px 12px 42px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC', fontSize: '14px', outline: 'none' }}
                                    />
                                </div>
                            </div>
                            <SearchableSelect
                                options={['सभी बूथ', ...availableBooths.map((b: any) => {
                                    const num = typeof b === 'object' ? b.number : b;
                                    return {
                                        label: `बूथ ${num}`,
                                        value: String(num)
                                    };
                                })]}
                                value={filters.booth}
                                onChange={(val) => {
                                    const selectedNum = parseInt(val);
                                    let matchedName = 'सभी बूथ नाम';
                                    let validVillage = filters.village;
                                    if (!isNaN(selectedNum)) {
                                        const bObj = options.booths.find((b: any) => typeof b === 'object' && b.number === selectedNum);
                                        if (bObj && bObj.name) matchedName = bObj.name.replace(/^(?:भाग|बूथ|Booth)\s*\d+\s*[\-\:]\s*/i, '').trim();

                                        if (Array.isArray(options.villageBooths)) {
                                            const matches = options.villageBooths.filter((vb: any) => vb.boothNumber === selectedNum).map((vb: any) => vb.village);
                                            if (matches.length > 0 && !matches.includes(filters.village)) {
                                                validVillage = 'सभी गांव';
                                            }
                                        }
                                    }
                                    setFilters(prev => ({ ...prev, booth: val, boothName: matchedName, village: validVillage, page: 1 }));
                                }}
                                placeholder="बूथ संख्या"
                                searchPlaceholder="बूथ संख्या खोजें..."
                            />

                            <SearchableSelect
                                options={['सभी बूथ नाम', ...availableBooths.map((b: any) => {
                                    const rawName = typeof b === 'object' ? b.name : b;
                                    return (rawName || '').replace(/^(?:भाग|बूथ|Booth)\s*\d+\s*[\-\:]\s*/i, '').trim();
                                }).filter(Boolean)]}
                                value={filters.boothName}
                                onChange={(val) => {
                                    let matchedNum = 'सभी बूथ';
                                    let validVillage = filters.village;
                                    if (val !== 'सभी बूथ नाम') {
                                        const bObj = options.booths.find((b: any) => typeof b === 'object' && (b.name === val || b.name?.endsWith(val)));
                                        if (bObj && bObj.number) {
                                            matchedNum = String(bObj.number);
                                            const num = bObj.number;
                                            if (Array.isArray(options.villageBooths)) {
                                                const matches = options.villageBooths.filter((vb: any) => vb.boothNumber === num).map((vb: any) => vb.village);
                                                if (matches.length > 0 && !matches.includes(filters.village)) {
                                                    validVillage = 'सभी गांव';
                                                }
                                            }
                                        }
                                    }
                                    setFilters(prev => ({ ...prev, boothName: val, booth: matchedNum, village: validVillage, page: 1 }));
                                }}
                                placeholder="बूथ का नाम"
                                searchPlaceholder="बूथ नाम खोजें..."
                            />

                            <SearchableSelect
                                options={['सभी गांव', ...availableVillages]}
                                value={filters.village}
                                onChange={(val) => {
                                    let validBooth = filters.booth;
                                    let validBoothName = filters.boothName;
                                    if (val !== 'सभी गांव' && Array.isArray(options.villageBooths) && options.villageBooths.length > 0) {
                                        const matchedBoothNums = options.villageBooths.filter((vb: any) => vb.village === val).map((vb: any) => vb.boothNumber);
                                        if (matchedBoothNums.length > 0 && selectedBoothNum && !matchedBoothNums.includes(selectedBoothNum)) {
                                            validBooth = 'सभी बूथ';
                                            validBoothName = 'सभी बूथ नाम';
                                        }
                                    }
                                    setFilters(prev => ({ ...prev, village: val, booth: validBooth, boothName: validBoothName, page: 1 }));
                                }}
                                placeholder="गांव/वार्ड"
                                searchPlaceholder="गांव/वार्ड खोजें..."
                            />

                            <SearchableSelect
                                options={['सभी धर्म', 'हिंदू', 'मुस्लिम', 'सिख', 'ईसाई', 'जैन', 'बौद्ध', 'अन्य']}
                                value={filters.religion}
                                onChange={(val) => setFilters(prev => ({ ...prev, religion: val, page: 1 }))}
                                placeholder="धर्म (Religion)"
                                searchPlaceholder="धर्म खोजें (हिंदू/मुस्लिम/सिख/ईसाई...)..."
                            />

                            <SearchableSelect
                                options={['सभी वर्ग', 'सामान्य', 'ओबीसी', 'ईबीसी', 'एससी', 'एसटी', 'अल्पसंख्यक', 'अज्ञात']}
                                value={filters.casteCategory}
                                onChange={(val) => setFilters(prev => ({ ...prev, casteCategory: val, caste: 'सभी जाति', subCaste: 'सभी उपजाति', page: 1 }))}
                                placeholder="1. वर्ग (Category)"
                                searchPlaceholder="वर्ग खोजें (सामान्य/ओबीसी/ईबीसी/एससी/एसटी/अल्पसंख्यक)..."
                            />

                            <SearchableSelect
                                options={['सभी जाति', ...filteredCastes]}
                                value={filters.caste}
                                onChange={(val) => setFilters(prev => ({ ...prev, caste: val, subCaste: 'सभी उपजाति', page: 1 }))}
                                placeholder="2. जाति (Caste)"
                                searchPlaceholder="जाति का नाम खोजें (ब्राह्मण/कायस्थ/राजपूत/यादव आदि)..."
                            />

                            <SearchableSelect
                                options={[
                                    'सभी उपजाति',
                                    ...(Array.isArray(options.subCastes) ? (Array.from(new Set(options.subCastes
                                        .filter((s: any) => typeof s === 'object' ? (!filters.caste || filters.caste === 'सभी जाति' || s.parent === filters.caste) : true)
                                        .map((s: any) => typeof s === 'object' ? s.value : s)
                                        .filter(Boolean)
                                    )) as string[]) : [])
                                ]}
                                value={filters.subCaste}
                                onChange={(val) => setFilters(prev => ({ ...prev, subCaste: val, page: 1 }))}
                                placeholder="3. उपजाति / उपनाम (Surname)"
                                searchPlaceholder="उपजाति/उपनाम खोजें (शुक्ला/सक्सेना/श्रीवास्तव आदि)..."
                            />

                            <SearchableSelect
                                options={[
                                    { label: 'सभी परिवार', value: 'सभी परिवार' },
                                    { label: 'छोटा (1-3 सदस्य)', value: '1-3' },
                                    { label: 'मध्यम (4-6 सदस्य)', value: '4-6' },
                                    { label: 'बड़ा (7+ सदस्य)', value: '7+' }
                                ]}
                                value={filters.familySize}
                                onChange={(val) => setFilters(prev => ({ ...prev, familySize: val, page: 1 }))}
                                placeholder="परिवार संख्या"
                                searchPlaceholder="परिवार साइज़ खोजें..."
                            />

                            <SearchableSelect
                                options={[
                                    { label: 'सभी आयु', value: 'सभी आयु' },
                                    { label: 'पहली बार (18-24)', value: '18-24' },
                                    { label: 'युवा (25-35)', value: '25-35' },
                                    { label: 'मध्यम (36-60)', value: '36-60' },
                                    { label: 'वरिष्ठ (60+)', value: '60+' }
                                ]}
                                value={filters.ageFilter}
                                onChange={(val) => setFilters(prev => ({ ...prev, ageFilter: val, page: 1 }))}
                                placeholder="आयु वर्ग"
                                searchPlaceholder="आयु खोजें..."
                            />

                            <SearchableSelect
                                options={[
                                    { label: 'लिंग (सभी)', value: 'सभी' },
                                    { label: 'पुरुष (Male)', value: 'M' },
                                    { label: 'महिला (Female)', value: 'F' }
                                ]}
                                value={filters.gender}
                                onChange={(val) => setFilters(prev => ({ ...prev, gender: val, page: 1 }))}
                                placeholder="लिंग"
                                searchPlaceholder="लिंग खोजें..."
                            />

                            <SearchableSelect
                                options={[
                                    { label: 'संपर्क स्थिति (सभी)', value: 'सभी' },
                                    { label: '✅ संपर्कित (Contacted)', value: 'Contacted' },
                                    { label: '⏳ संपर्क बाकी (Pending)', value: 'Pending' }
                                ]}
                                value={filters.contactStatus || 'सभी'}
                                onChange={(val) => setFilters(prev => ({ ...prev, contactStatus: val, page: 1 }))}
                                placeholder="संपर्क स्थिति"
                                searchPlaceholder="संपर्कित या बाकी खोजें..."
                            />

                            <SearchableSelect
                                options={[
                                    { label: 'समर्थन (सभी)', value: 'सभी स्थिति' },
                                    { label: '✅ पक्ष (Favor)', value: 'Support' },
                                    { label: '⚪ न्यूट्रल / तटस्थ (Neutral)', value: 'Neutral' },
                                    { label: '❌ विपक्ष (Anti)', value: 'Oppose' }
                                ]}
                                value={filters.status}
                                onChange={(val) => setFilters(prev => ({
                                    ...prev,
                                    status: val,
                                    supportSubLayer: 'ALL',
                                    votedPartyId: '',
                                    page: 1
                                }))}
                                placeholder="समर्थन स्थिति"
                                searchPlaceholder="समर्थन स्थिति खोजें..."
                            />

                            {/* Dynamic Sub-Filter when Support selected */}
                            {filters.status === 'Support' && (
                                <SearchableSelect
                                    options={[
                                        { label: 'पक्ष लेयर (सभी)', value: 'ALL' },
                                        { label: '👥 दोनों (पार्टी + प्रत्याशी)', value: 'BOTH' },
                                        { label: '🟢 केवल पार्टी समर्थक', value: 'PARTY' },
                                        { label: '🔵 केवल प्रत्याशी समर्थक', value: 'CANDIDATE' }
                                    ]}
                                    value={filters.supportSubLayer || 'ALL'}
                                    onChange={(val) => setFilters(prev => ({ ...prev, supportSubLayer: val, page: 1 }))}
                                    placeholder="पक्ष लेयर"
                                    searchPlaceholder="पक्ष लेयर चुनें..."
                                />
                            )}

                            {/* Dynamic Sub-Filter when Oppose selected */}
                            {filters.status === 'Oppose' && (
                                <>
                                    <SearchableSelect
                                        options={[
                                            { label: 'विपक्ष लेयर (सभी)', value: 'ALL' },
                                            { label: '👥 दोनों विरोधी', value: 'BOTH' },
                                            { label: '🔴 केवल पार्टी विरोधी', value: 'PARTY' },
                                            { label: '🟠 केवल प्रत्याशी विरोधी', value: 'CANDIDATE' }
                                        ]}
                                        value={filters.supportSubLayer || 'ALL'}
                                        onChange={(val) => setFilters(prev => ({ ...prev, supportSubLayer: val, page: 1 }))}
                                        placeholder="विपक्ष लेयर"
                                        searchPlaceholder="विपक्ष लेयर चुनें..."
                                    />

                                    <SearchableSelect
                                        options={[
                                            { label: 'विपक्षी पार्टी समर्थक (सभी)', value: 'सभी पार्टियां' },
                                            ...(options.parties && options.parties.length > 0 ? options.parties : DEFAULT_OPPOSITION_PARTIES).map((p: any) => ({
                                                label: p.name,
                                                value: String(p.id)
                                            }))
                                        ]}
                                        value={filters.votedPartyId || 'सभी पार्टियां'}
                                        onChange={(val) => setFilters(prev => ({ ...prev, votedPartyId: val, page: 1 }))}
                                        placeholder="विपक्षी पार्टी समर्थक"
                                        searchPlaceholder="पार्टी खोजें (भाजपा/सपा/बसपा/कांग्रेस)..."
                                    />
                                </>
                            )}
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', gridColumn: 'span 2' }}>
                                <ToggleCheck name="isHead" checked={filters.isHead} onChange={handleFilterChange} label="मुखिया" icon="👑" />
                            </div>
                        </div>
                    )}
                </div>

                {/* 3. TAB CONTENT VIEWS */}
                {activeTab === 'households' ? (
                    <HouseholdsTabView
                        assemblyId={selectedAssembly || undefined}
                        filters={filters}
                        isMobile={false}
                        onTotalCountChange={setHouseholdTotalCount}
                        onOpenVoterDetails={(v) => {
                            setViewVoter({ ...v, family: [] });
                            setIsLoadingFamily(true);
                            getVoterWithFamily(v.id).then(res => { setViewVoter(res); setIsLoadingFamily(false); });
                        }}
                    />
                ) : activeTab === 'map' ? (
                    <MapTabView
                        assemblyId={selectedAssembly || undefined}
                        filters={filters}
                        isMobile={false}
                        onTotalCountChange={setMapPointsCount}
                        onOpenVoterDetails={(v) => {
                            setViewVoter({ ...v, family: [] });
                            setIsLoadingFamily(true);
                            getVoterWithFamily(v.id).then(res => { setViewVoter(res); setIsLoadingFamily(false); });
                        }}
                    />
                ) : (
                    /* VOTER TABLE & PAGINATION */
                    <div>
                        {/* Voter Table (Dark Mode Table as per Candidate View Request) */}
                        <div style={{ background: '#1E293B', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
                            {loading ? (
                                <div style={{ padding: '60px', textAlign: 'center', color: '#94A3B8' }}>
                                    <Loader2 className="animate-spin" size={40} style={{ margin: '0 auto 16px', display: 'block' }} />
                                    डेटा लोड हो रहा है...
                                </div>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white' }}>
                                        <thead>
                                            <tr style={{ background: '#0F172A', borderBottom: '1px solid #334155', textAlign: 'left', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94A3B8' }}>
                                                <th style={{ padding: '16px' }}>नाम (NAME)</th>
                                                <th style={{ padding: '16px' }}>आयु</th>
                                                <th style={{ padding: '16px' }}>गांव/वार्ड</th>
                                                <th style={{ padding: '16px' }}>जाति / धर्म</th>
                                                <th style={{ padding: '16px' }}>बूथ (भाग नाम)</th>
                                                <th style={{ padding: '16px' }}>EPIC</th>
                                                <th style={{ padding: '16px' }}>मोबाइल</th>
                                                <th style={{ padding: '16px' }}>समर्थन (STATUS)</th>
                                                <th style={{ padding: '16px' }}>एक्शन</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {voters.map((v) => {
                                                const isContacted = Boolean(
                                                    (v.supportStatus && v.supportStatus !== 'Neutral') ||
                                                    v.updatedByName ||
                                                    (v.notes && v.notes.trim().length > 0)
                                                );
                                                const relLabel = (v.relationType === 'Mother' || v.relationshipType === 'Mother') ? 'माता' : ((v.relationType === 'Husband' || v.relationshipType === 'Husband') ? 'पति' : 'पिता');

                                                return (
                                                    <tr key={v.id} style={{ borderBottom: '1px solid #334155', background: '#1E293B' }}>
                                                        <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                            <div style={{ fontSize: '15px', fontWeight: '700', color: '#F8FAFC', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                                <span>{lang === 'hi' ? (v.nameHi || v.name) : (v.nameEn || v.name)}</span>
                                                                {isContacted && (
                                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#059669', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', boxShadow: '0 2px 4px rgba(5,150,105,0.3)' }}>
                                                                        <CheckCircle size={12} fill="white" color="#059669" /> संपर्कित
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div style={{ fontSize: '13px', color: '#CBD5E1', marginBottom: '2px' }}>
                                                                ({relLabel}) - {lang === 'hi' ? (v.relativeNameHi || v.relativeName) : (v.relativeNameEn || v.relativeName)}
                                                            </div>
                                                            {v.updatedByName && (
                                                                <div style={{ fontSize: '11px', color: '#10B981', fontWeight: '700', marginBottom: '2px' }}>
                                                                    संपर्ककर्ता: {v.updatedByName}
                                                                </div>
                                                            )}
                                                        <div style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '4px' }}>पारिवारिक सदस्य: {v.familySize || 1}</div>
                                                        <div style={{ fontSize: '12px', color: '#38BDF8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                            <MapPin size={12} style={{ flexShrink: 0 }} />
                                                            <span>{v.fullAddressHi || v.fullAddressEn || (v.houseNumber ? `मकान नं: ${v.houseNumber}, ${v.villageHi || v.village || ''}` : (v.villageHi || v.village || 'N/A'))}</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', color: '#E2E8F0' }}>{v.age || '-'}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', color: '#E2E8F0' }}>{lang === 'hi' ? (v.villageHi || (v.village === 'Sauri' ? 'सौरी' : v.village)) : (v.villageEn || v.village)}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#F8FAFC' }}>{v.caste || '-'}</div>
                                                        <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>
                                                            {v.religion || 'हिंदू'} {v.casteCategory ? `(${v.casteCategory})` : ''}
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', fontWeight: '700' }}>#{v.boothNumber}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top', fontFamily: 'monospace', color: '#CBD5E1' }}>{v.epic}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top' }}>{v.mobile || '-'}</td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                        {(() => {
                                                            const badge = getSupportBadgeInfo(v, options.parties);
                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setStatusModalVoter(v);
                                                                    }}
                                                                    style={{
                                                                        padding: '6px 10px',
                                                                        borderRadius: '8px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '800',
                                                                        border: 'none',
                                                                        outline: 'none',
                                                                        cursor: 'pointer',
                                                                        background: badge.bg,
                                                                        color: badge.color,
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'space-between',
                                                                        gap: '4px',
                                                                        width: '100%'
                                                                    }}
                                                                >
                                                                    <span>{badge.text}</span>
                                                                    <span style={{ fontSize: '10px', opacity: 0.75 }}>✎</span>
                                                                </button>
                                                            );
                                                        })()}
                                                    </td>
                                                    <td style={{ padding: '16px', verticalAlign: 'top' }}>
                                                        <button onClick={() => {
                                                            setViewVoter({ ...v, family: [] });
                                                            setIsLoadingFamily(true);
                                                            getVoterWithFamily(v.id).then(res => { setViewVoter(res); setIsLoadingFamily(false); });
                                                        }} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #334155', background: 'transparent', color: '#94A3B8', fontSize: '12px', cursor: 'pointer' }}>
                                                            <Eye size={14} /> देखें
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

                        {/* Pagination */}
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '32px' }}>
                            <button onClick={() => setFilters(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))} disabled={pagination.currentPage === 1} style={{ padding: '10px 20px', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(8px)', border: '1.5px solid rgba(255, 255, 255, 0.9)', cursor: 'pointer', fontWeight: '700' }}>Previous</button>
                            <span style={{ fontWeight: '700', color: '#1E293B' }}>Page {pagination.currentPage} of {pagination.totalPages}</span>
                            <button onClick={() => setFilters(prev => ({ ...prev, page: Math.min(pagination.totalPages, prev.page + 1) }))} disabled={pagination.currentPage >= pagination.totalPages} style={{ padding: '10px 20px', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(8px)', border: '1.5px solid rgba(255, 255, 255, 0.9)', cursor: 'pointer', fontWeight: '700' }}>Next</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Voter Edit & Detail Modal */}
            {viewVoter && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ background: 'white', width: '90%', maxWidth: '850px', maxHeight: '92vh', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '20px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                            <div>
                                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0F172A' }}>
                                    {lang === 'hi' ? (viewVoter.nameHi || viewVoter.name) : (viewVoter.nameEn || viewVoter.name)}
                                </h2>
                                <div style={{ fontSize: '13px', color: '#64748B', display: 'flex', gap: '12px', marginTop: '2px' }}>
                                    <span>EPIC: <strong style={{ fontFamily: 'monospace', color: '#0D9488' }}>{viewVoter.epic}</strong></span>
                                    <span>भाग (बूथ) #: <strong>{viewVoter.boothNumber}</strong></span>
                                    <span>परिवार साइज़: <strong>{viewVoter.familySize || 1}</strong></span>
                                </div>
                            </div>
                            <button onClick={() => setViewVoter(null)} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '8px', cursor: 'pointer' }}><X size={20} color="#475569" /></button>
                        </div>
                        <div style={{ padding: '24px', overflowY: 'auto' }}>
                            <form onSubmit={(e) => {
                                e.preventDefault();
                                const f = new FormData(e.currentTarget);
                                handleFullUpdate(viewVoter.id, Object.fromEntries(f));
                            }}>
                                <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#0F766E', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    📋 14 प्रकार का निष्कर्षित मतदाता विवरण (Voter Attributes)
                                </h3>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>1. नाम (Name)</label><input name="name" defaultValue={viewVoter.nameHi || viewVoter.name} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>2. रिश्तेदार का नाम</label><input name="relativeName" defaultValue={viewVoter.relativeNameHi || viewVoter.relativeName} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>3. रिश्ता (Relation)</label>
                                        <select name="relationType" defaultValue={viewVoter.relationType || 'Father'} style={inputStyle}>
                                            <option value="Father">पिता (Father)</option>
                                            <option value="Husband">पति (Husband)</option>
                                            <option value="Mother">माता (Mother)</option>
                                            <option value="Other">अन्य (Other)</option>
                                        </select>
                                    </div>

                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>4. EPIC नंबर</label><input name="epic" defaultValue={viewVoter.epic} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>5. आयु (Age)</label><input name="age" defaultValue={viewVoter.age || ''} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>6. लिंग (Gender)</label>
                                        <select name="gender" defaultValue={viewVoter.gender || 'M'} style={inputStyle}>
                                            <option value="M">पुरुष (Male)</option>
                                            <option value="F">महिला (Female)</option>
                                        </select>
                                    </div>

                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>7. धर्म (Religion)</label><input name="religion" defaultValue={viewVoter.religion || 'हिंदू'} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>8. जाति (Caste)</label><input name="caste" defaultValue={viewVoter.caste || ''} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>9. उपजाति / श्रेणी (Category)</label><input name="subCaste" defaultValue={viewVoter.subCaste || viewVoter.casteCategory || ''} style={inputStyle} /></div>

                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>10. गांव / वार्ड (Village)</label><input name="village" defaultValue={viewVoter.villageHi || (viewVoter.village === 'Sauri' ? 'सौरी' : viewVoter.village)} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>11. मकान संख्या (House #)</label><input name="houseNumber" defaultValue={viewVoter.houseNumber || ''} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>12. बूथ संख्या (Booth #)</label><input name="boothNumber" defaultValue={viewVoter.boothNumber || ''} style={inputStyle} /></div>

                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>13. मोबाइल (Mobile)</label><input name="mobile" defaultValue={viewVoter.mobile || ''} style={inputStyle} /></div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>14. समर्थन स्थिति (Support)</label>
                                        <select name="supportStatus" defaultValue={viewVoter.supportStatus || 'Neutral'} style={inputStyle}>
                                            <option value="Support">✅ पक्ष (पार्टी + प्रत्याशी दोनों)</option>
                                            <option value="Support_Party">🟢 केवल पार्टी समर्थक</option>
                                            <option value="Support_Candidate">🔵 केवल प्रत्याशी समर्थक</option>
                                            <option value="Neutral">⚪ न्यूट्रल (तटस्थ)</option>
                                            <option value="Oppose">❌ विपक्ष (पार्टी + प्रत्याशी दोनों)</option>
                                            <option value="Oppose_Party">🔴 केवल पार्टी विरोधी</option>
                                            <option value="Oppose_Candidate">🟠 केवल प्रत्याशी विरोधी</option>
                                        </select>
                                    </div>
                                    <div><label style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>नोट्स (Notes)</label><input name="notes" defaultValue={viewVoter.notes || ''} style={inputStyle} /></div>
                                </div>

                                <button type="submit" style={{ width: '100%', background: '#0D9488', color: 'white', padding: '14px', borderRadius: '12px', border: 'none', fontWeight: '800', cursor: 'pointer', fontSize: '15px' }}>सुरक्षित / अपडेट करें</button>
                            </form>

                            <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #E2E8F0' }}>
                                <h3 style={{ fontWeight: '800', marginBottom: '14px', fontSize: '16px', color: '#1E293B', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Users size={18} color="#0D9488" />
                                    पारिवारिक सदस्य ({viewVoter.family?.length || 0})
                                </h3>
                                {isLoadingFamily ? <div style={{ textAlign: 'center', padding: '20px' }}><Loader2 className="animate-spin" size={24} /></div> : (
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                        {viewVoter.family?.map((f: any) => {
                                            const fRelLabel = (f.relationType === 'Mother' || f.relationshipType === 'Mother') ? 'माता' : ((f.relationType === 'Husband' || f.relationshipType === 'Husband') ? 'पति' : 'पिता');
                                            const fName = lang === 'hi' ? (f.nameHi || f.name) : (f.nameEn || f.name);
                                            const fRelName = lang === 'hi' ? (f.relativeNameHi || f.relativeName) : (f.relativeNameEn || f.relativeName);
                                            return (
                                                <div key={f.id} style={{ padding: '12px 14px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                                    <div style={{ fontWeight: '700', fontSize: '14px', color: '#0F172A' }}>{fName}</div>
                                                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>({fRelLabel}): {fRelName}</div>
                                                    <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '4px', display: 'flex', gap: '10px' }}>
                                                        <span>उम्र: {f.age || '-'}</span>
                                                        <span>लिंग: {f.gender === 'F' ? 'महिला' : 'पुरुष'}</span>
                                                        <span style={{ fontFamily: 'monospace' }}>{f.epic}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== PRINT DIALOG MODAL ===== */}
            {isPrintDialogOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ background: 'white', borderRadius: '24px', padding: '36px', width: '90%', maxWidth: '480px', boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <Printer size={24} color="#0D9488" />
                                <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A' }}>प्रिंट विकल्प</h2>
                            </div>
                            <button onClick={() => setIsPrintDialogOpen(false)} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '8px', cursor: 'pointer' }}><X size={18} /></button>
                        </div>

                        {/* Option 1: All voters */}
                        <div
                            onClick={() => setPrintAllVoters(true)}
                            style={{ padding: '16px 20px', borderRadius: '14px', border: `2px solid ${printAllVoters ? '#0D9488' : '#E2E8F0'}`, background: printAllVoters ? '#F0FDF9' : '#F8FAFC', cursor: 'pointer', marginBottom: '12px', transition: 'all 0.2s' }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: `2px solid ${printAllVoters ? '#0D9488' : '#CBD5E1'}`, background: printAllVoters ? '#0D9488' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {printAllVoters && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'white' }} />}
                                </div>
                                <div>
                                    <div style={{ fontWeight: '800', fontSize: '15px', color: '#0F172A' }}>पूरी मतदाता सूची</div>
                                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>विधानसभा के सभी {pagination.totalCount.toLocaleString()}+ मतदाताओं को प्रिंट करें</div>
                                </div>
                            </div>
                        </div>

                        {/* Option 2: Filtered */}
                        <div
                            onClick={() => setPrintAllVoters(false)}
                            style={{ padding: '16px 20px', borderRadius: '14px', border: `2px solid ${!printAllVoters ? '#0D9488' : '#E2E8F0'}`, background: !printAllVoters ? '#F0FDF9' : '#F8FAFC', cursor: 'pointer', marginBottom: '24px', transition: 'all 0.2s' }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: `2px solid ${!printAllVoters ? '#0D9488' : '#CBD5E1'}`, background: !printAllVoters ? '#0D9488' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {!printAllVoters && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'white' }} />}
                                </div>
                                <div>
                                    <div style={{ fontWeight: '800', fontSize: '15px', color: '#0F172A' }}>फिल्टर के अनुसार</div>
                                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>वर्तमान फिल्टर लागू करके {pagination.totalCount.toLocaleString()} मतदाता प्रिंट करें</div>
                                    {/* Show active filters */}
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                                        {filters.village !== 'सभी गांव' && <span style={{ fontSize: '11px', background: '#0D948820', color: '#0D9488', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' }}>गांव: {filters.village}</span>}
                                        {filters.booth !== 'सभी बूथ' && <span style={{ fontSize: '11px', background: '#0D948820', color: '#0D9488', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' }}>बूथ: {filters.booth}</span>}
                                        {filters.gender !== 'सभी' && <span style={{ fontSize: '11px', background: '#0D948820', color: '#0D9488', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' }}>{filters.gender === 'M' ? 'पुरुष' : 'महिला'}</span>}
                                        {filters.caste !== 'सभी जाति' && <span style={{ fontSize: '11px', background: '#0D948820', color: '#0D9488', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' }}>जाति: {filters.caste}</span>}
                                        {filters.status !== 'सभी स्थिति' && <span style={{ fontSize: '11px', background: '#0D948820', color: '#0D9488', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' }}>{filters.status}</span>}
                                        {filters.village === 'सभी गांव' && filters.booth === 'सभी बूथ' && filters.gender === 'सभी' && filters.caste === 'सभी जाति' && filters.status === 'सभी स्थिति' && <span style={{ fontSize: '11px', color: '#94A3B8' }}>कोई फिल्टर नहीं (पूरी सूची)</span>}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handlePrint}
                            disabled={isPrintLoading}
                            style={{ width: '100%', background: '#0D9488', color: 'white', padding: '14px', borderRadius: '14px', border: 'none', fontWeight: '800', fontSize: '16px', cursor: isPrintLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                        >
                            {isPrintLoading ? <><Loader2 size={18} className="animate-spin" /> डेटा लोड हो रहा है...</> : <><Printer size={18} /> प्रिंट करें</>}
                        </button>
                    </div>
                </div>
            )}

            {/* ===== PRINT-ONLY VOTER TABLE ===== */}
            {printVoters.length > 0 && (
                <div className="print-only" style={{ display: 'none' }}>
                    <style>{`
                        @media print {
                            body * { visibility: hidden !important; }
                            .print-only, .print-only * { visibility: visible !important; }
                            .print-only { position: fixed !important; top: 0 !important; left: 0 !important; width: 100% !important; background: white !important; z-index: 99999 !important; display: block !important; padding: 16px !important; }
                            @page { size: A4 landscape; margin: 10mm; }
                        }
                    `}</style>
                    <div style={{ fontFamily: 'Arial, sans-serif' }}>
                        <div style={{ textAlign: 'center', marginBottom: '16px', borderBottom: '2px solid #0D9488', paddingBottom: '12px' }}>
                            <h1 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A', margin: 0 }}>मतदाता सूची</h1>
                            <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0' }}>कुल मतदाता: {printVoters.length} | {printAllVoters ? 'पूरी सूची' : 'फिल्टर: ' + [filters.village !== 'सभी गांव' ? filters.village : '', filters.booth !== 'सभी बूथ' ? 'बूथ ' + filters.booth : '', filters.gender !== 'सभी' ? (filters.gender === 'M' ? 'पुरुष' : 'महिला') : ''].filter(Boolean).join(', ') || 'कोई फिल्टर नहीं'}</p>
                        </div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                            <thead>
                                <tr style={{ background: '#0D9488', color: 'white' }}>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc' }}>#</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc' }}>नाम</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc' }}>रिश्तेदार का नाम</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid #ccc' }}>आयु</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid #ccc' }}>लिंग</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc' }}>गांव/वार्ड</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc' }}>जाति/वर्ग</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid #ccc' }}>बूथ #</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc', fontFamily: 'monospace' }}>EPIC</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'left', border: '1px solid #ccc' }}>मोबाइल</th>
                                    <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid #ccc' }}>समर्थन</th>
                                </tr>
                            </thead>
                            <tbody>
                                {printVoters.map((v: any, idx: number) => (
                                    <tr key={v.id} style={{ background: idx % 2 === 0 ? '#F8FAFC' : 'white' }}>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', color: '#94A3B8', fontSize: '10px' }}>{idx + 1}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', fontWeight: '700' }}>{v.nameHi || v.name}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', color: '#475569' }}>{v.relativeNameHi || v.relativeName || '-'}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', textAlign: 'center' }}>{v.age || '-'}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', textAlign: 'center' }}>{v.gender === 'F' ? 'म' : 'पु'}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0' }}>{v.villageHi || v.village || '-'}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0' }}>{v.caste || '-'} {v.casteCategory ? `(${v.casteCategory})` : ''}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', textAlign: 'center', fontWeight: '700', color: '#0D9488' }}>#{v.boothNumber}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', fontFamily: 'monospace', fontSize: '10px' }}>{v.epic || '-'}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0' }}>{v.mobile || '-'}</td>
                                        <td style={{ padding: '6px', border: '1px solid #E2E8F0', textAlign: 'center', fontWeight: '700', color: v.supportStatus === 'Support' ? '#16A34A' : v.supportStatus === 'Oppose' ? '#DC2626' : '#94A3B8', fontSize: '10px' }}>{v.supportStatus || 'N'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div style={{ marginTop: '12px', textAlign: 'center', fontSize: '11px', color: '#94A3B8' }}>VoterAction Pro — मतदाता सूची प्रिंट | {new Date().toLocaleDateString('hi-IN')}</div>
                    </div>
                </div>
            )}

            {/* Add Voter Modal (Simpified version) */}
            {isAddModalOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ background: 'white', width: '90%', maxWidth: '500px', borderRadius: '24px', padding: '32px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                            <h2 style={{ fontWeight: '900' }}>नया वोटर जोड़ें</h2>
                            <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'none', border: 'none' }}><X /></button>
                        </div>
                        <input placeholder="वोटर का नाम" style={{ ...inputStyle, marginBottom: '12px' }} onChange={e => setNewVoter({ ...newVoter, name: e.target.value })} />
                        <input placeholder="EPIC नंबर" style={{ ...inputStyle, marginBottom: '12px' }} onChange={e => setNewVoter({ ...newVoter, epic: e.target.value })} />
                        <button onClick={handleAddVoterSubmit} style={{ width: '100%', background: '#0D9488', color: 'white', padding: '14px', borderRadius: '12px', border: 'none', fontWeight: '800' }}>
                            {isSaving ? 'सेव हो रहा है...' : 'सुरक्षित करें'}
                        </button>
                    </div>
                </div>
            )}

            {/* Cascading Support Status Modal */}
            <SupportStatusModal
                isOpen={Boolean(statusModalVoter)}
                voter={statusModalVoter}
                parties={options.parties}
                onClose={() => setStatusModalVoter(null)}
                onSave={async (voterId, data) => {
                    setVoters(prev => prev.map(p => p.id === voterId ? { ...p, ...data } : p));
                    await updateVoterFeedback(voterId, data);
                }}
            />
        </div>
    );
}
