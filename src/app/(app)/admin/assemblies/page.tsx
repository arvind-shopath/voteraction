'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getAssemblies, createAssembly, updateAssembly, getCampaigns, createCampaign, deleteAssembly, getParties } from '@/app/actions/admin';
import { Tent, Plus, MapPin, Loader2, X, Filter, Users, UserPlus, Trash2, CheckCircle2, FolderOpen, Zap, Upload, FileArchive, AlertTriangle, Search, ChevronDown, Building2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { PARTIES, PARTY_CONFIG } from '@/lib/constants';

interface SearchableSelectProps {
    placeholder: string;
    value: string;
    options: { value: string; label: string; subLabel?: string }[];
    onChange: (val: string) => void;
}

function SearchableSelect({ placeholder, value, options, onChange }: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(o => o.value === value);

    const filtered = options.filter(o => {
        if (!search.trim()) return true;
        const q = search.toLowerCase().trim();
        return (
            o.label.toLowerCase().includes(q) ||
            (o.subLabel && o.subLabel.toLowerCase().includes(q)) ||
            o.value.toLowerCase().includes(q)
        );
    });

    return (
        <div ref={containerRef} style={{ position: 'relative', minWidth: '180px', flex: '1 1 200px' }}>
            <div
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: isOpen ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
                    fontSize: '13px',
                    fontWeight: '700',
                    background: '#F8FAFC',
                    color: '#0F172A',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    boxShadow: isOpen ? '0 0 0 3px rgba(37,99,235,0.15)' : 'none',
                    userSelect: 'none'
                }}
            >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown size={16} color="#64748B" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
            </div>

            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    minWidth: '240px',
                    background: 'white',
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.18)',
                    zIndex: 200,
                    padding: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                }}>
                    {/* Search Input Box */}
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Search size={14} color="#94A3B8" style={{ position: 'absolute', left: '10px' }} />
                        <input
                            type="text"
                            autoFocus
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="🔍 खोजें (Search in Hindi / Eng)..."
                            style={{
                                width: '100%',
                                padding: '8px 10px 8px 30px',
                                borderRadius: '8px',
                                border: '1px solid #CBD5E1',
                                fontSize: '12px',
                                fontWeight: '600',
                                outline: 'none',
                                background: '#F8FAFC'
                            }}
                        />
                    </div>

                    {/* Options List */}
                    <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <div
                            onClick={() => {
                                onChange('');
                                setIsOpen(false);
                                setSearch('');
                            }}
                            style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                background: value === '' ? '#EFF6FF' : 'transparent',
                                color: value === '' ? '#2563EB' : '#475569'
                            }}
                        >
                            {placeholder}
                        </div>

                        {filtered.map(o => (
                            <div
                                key={o.value}
                                onClick={() => {
                                    onChange(o.value);
                                    setIsOpen(false);
                                    setSearch('');
                                }}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    background: value === o.value ? '#EFF6FF' : 'transparent',
                                    color: value === o.value ? '#2563EB' : '#1E293B',
                                    display: 'flex',
                                    flexDirection: 'column'
                                }}
                            >
                                <span>{o.label}</span>
                                {o.subLabel && <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '500' }}>{o.subLabel}</span>}
                            </div>
                        ))}

                        {filtered.length === 0 && (
                            <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#94A3B8' }}>
                                कोई परिणाम नहीं मिला
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function AssembliesPage() {
    const [assemblies, setAssemblies] = useState<any[]>(() => {
        if (typeof window === 'undefined') return [];
        try {
            const cached = localStorage.getItem('va_cached_assemblies_admin') || localStorage.getItem('va_cached_assemblies');
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch {}
        return [];
    });
    const [loading, setLoading] = useState(() => {
        if (typeof window === 'undefined') return true;
        try {
            const cached = localStorage.getItem('va_cached_assemblies_admin') || localStorage.getItem('va_cached_assemblies');
            if (cached && JSON.parse(cached).length > 0) return false;
        } catch {}
        return true;
    });
    const [showModal, setShowModal] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingAssembly, setEditingAssembly] = useState<any>(null);
    const [selectedState, setSelectedState] = useState('Uttar Pradesh');
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [selectedAssemblyId, setSelectedAssemblyId] = useState('');
    const [showCampaignModal, setShowCampaignModal] = useState(false);
    const [selectedAssembly, setSelectedAssembly] = useState<any>(null);
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [loadingCampaigns, setLoadingCampaigns] = useState(false);
    const [campaignName, setCampaignName] = useState('');
    const [candidateName, setCandidateName] = useState('');
    const [dbParties, setDbParties] = useState<any[]>([]);
    const [bulkImporting, setBulkImporting] = useState<{ [id: number]: boolean }>({});
    const [uploadingZip, setUploadingZip] = useState<{ [id: number]: boolean }>({});
    const [zipFiles, setZipFiles] = useState<{ [id: number]: File | null }>({});
    const [form20Files, setForm20Files] = useState<{ [id: number]: File | null }>({});
    const [uploadingForm20, setUploadingForm20] = useState<{ [id: number]: boolean }>({});
    const [form20Msg, setForm20Msg] = useState<{ [id: number]: string }>({});
    const [bulkMsg, setBulkMsg] = useState<{ [id: number]: string }>({});
    const router = useRouter();

    const handleForm20Upload = async (assembly: any) => {
        const file = form20Files[assembly.id];
        if (!file) {
            alert('कृपया पहले फॉर्म-20 एक्सेल (.xlsx / .xls) फ़ाइल चुनें।');
            return;
        }

        setUploadingForm20(prev => ({ ...prev, [assembly.id]: true }));
        setForm20Msg(prev => ({ ...prev, [assembly.id]: 'फॉर्म-20 परिणाम पार्स व सेव हो रहा है...' }));

        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('assemblyId', assembly.id.toString());

            const res = await fetch('/api/assembly/upload-form20', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();
            if (data.success) {
                setForm20Msg(prev => ({ ...prev, [assembly.id]: `✓ ${data.message}` }));
                setForm20Files(prev => ({ ...prev, [assembly.id]: null }));
                fetchAssemblies();
            } else {
                setForm20Msg(prev => ({ ...prev, [assembly.id]: 'Error: ' + data.error }));
            }
        } catch (e: any) {
            setForm20Msg(prev => ({ ...prev, [assembly.id]: 'Upload Error: ' + e.message }));
        } finally {
            setUploadingForm20(prev => ({ ...prev, [assembly.id]: false }));
        }
    };

    const handleZipUpload = async (assembly: any) => {
        const file = zipFiles[assembly.id];
        if (!file) {
            alert('कृपया पहले एक .zip फ़ाइल चुनें।');
            return;
        }

        setUploadingZip(prev => ({ ...prev, [assembly.id]: true }));
        setBulkMsg(prev => ({ ...prev, [assembly.id]: 'ZIP अपलोड और अनजिप हो रही है...' }));

        try {
            const url = `/api/assembly/upload-zip?assemblyId=${assembly.id}&fileName=${encodeURIComponent(file.name)}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/octet-stream'
                },
                body: file
            });

            const data = await res.json();
            if (data.success) {
                setBulkMsg(prev => ({ ...prev, [assembly.id]: data.message }));
                setZipFiles(prev => ({ ...prev, [assembly.id]: null }));
                fetchAssemblies();
            } else {
                setBulkMsg(prev => ({ ...prev, [assembly.id]: 'Error: ' + data.error }));
            }
        } catch (e: any) {
            setBulkMsg(prev => ({ ...prev, [assembly.id]: 'Upload Error: ' + e.message }));
        } finally {
            setUploadingZip(prev => ({ ...prev, [assembly.id]: false }));
        }
    };

    const handleBulkImport = async (assembly: any) => {
        setBulkImporting(prev => ({ ...prev, [assembly.id]: true }));
        setBulkMsg(prev => ({ ...prev, [assembly.id]: 'PDF फ़ोल्डर स्कैन हो रहा है...' }));
        try {
            const res = await fetch('/api/assembly/bulk-queue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ assemblyId: assembly.id })
            });
            const data = await res.json();
            if (data.success) {
                setBulkMsg(prev => ({ ...prev, [assembly.id]: data.message }));
            } else {
                setBulkMsg(prev => ({ ...prev, [assembly.id]: 'Error: ' + data.error }));
            }
        } catch (e: any) {
            setBulkMsg(prev => ({ ...prev, [assembly.id]: 'Error: ' + e.message }));
        } finally {
            setBulkImporting(prev => ({ ...prev, [assembly.id]: false }));
        }
    };

    const [formData, setFormData] = useState<any>({
        number: '',
        nameHindi: '',
        nameEnglish: '',
        districtHindi: '',
        districtEnglish: '',
        state: 'Uttar Pradesh',
        lastElectionDate: null,
        nextElectionDate: null,
        historicalResults: '[]',
        casteEquation: [],
        electionHistory: []
    });

    const [lang, setLang] = useState<'hi' | 'en'>('hi');
    const [activeTab, setActiveTab] = useState<'basic' | 'historical' | 'caste'>('basic');

    useEffect(() => {
        fetchAssemblies();
    }, []);

    // Live progress updates: only poll when background jobs are actively running
    useEffect(() => {
        const hasRunningJob = assemblies.some((a: any) =>
            a.importJobs?.some((j: any) => j.status === 'PROCESSING' || j.status === 'PENDING')
        );
        if (!hasRunningJob) return;

        const timer = setInterval(() => {
            getAssemblies().then(data => setAssemblies(data)).catch(() => { });
        }, 8000);
        return () => clearInterval(timer);
    }, [assemblies]);

    async function fetchAssemblies() {
        try {
            const data = await getAssemblies();
            if (data && Array.isArray(data)) {
                setAssemblies(data);
                try { localStorage.setItem('va_cached_assemblies_admin', JSON.stringify(data)); } catch {}
            }

            const pData = await getParties();
            if (pData) setDbParties(pData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        getParties(formData.state || 'All').then(setDbParties);
    }, [formData.state]);

    const getStdDistrict = (a: any) => {
        const d = (a.districtHindi || a.district || '').trim();
        const dEng = (a.districtEnglish || '').trim();
        const lower = (d + ' ' + dEng).toLowerCase();
        if (lower.includes('lucknow') || lower.includes('लखनऊ')) return 'लखनऊ (Lucknow)';
        if (lower.includes('ghazipur') || lower.includes('गाज़ीपुर') || lower.includes('गाजीपुर')) return 'गाज़ीपुर (Ghazipur)';
        if (lower.includes('unnao') || lower.includes('उन्नाव')) return 'उन्नाव (Unnao)';
        if (lower.includes('sitapur') || lower.includes('सीतापुर')) return 'सीतापुर (Sitapur)';
        return d || dEng || 'अन्य';
    };

    const uniqueStates = Array.from(new Set(assemblies.map(a => a.state).filter(Boolean))).sort();

    const availableDistricts = Array.from(new Set(
        assemblies
            .filter(a => !selectedState || a.state === selectedState)
            .map(a => getStdDistrict(a))
            .filter(Boolean)
    )).sort();

    const availableAssemblies = assemblies
        .filter(a => {
            if (selectedState && a.state !== selectedState) return false;
            if (selectedDistrict && getStdDistrict(a) !== selectedDistrict) return false;
            return true;
        })
        .sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0));

    const displayedAssemblies = assemblies
        .filter(a => {
            if (selectedState && a.state !== selectedState) return false;
            if (selectedDistrict && getStdDistrict(a) !== selectedDistrict) return false;
            if (selectedAssemblyId && a.id.toString() !== selectedAssemblyId) return false;
            return true;
        })
        .sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0));

    const handleEdit = (assembly: any) => {
        setEditingAssembly(assembly);
        
        let casteData = { mode: 'count', list: [] as any[] };
        try {
            const raw = typeof assembly.casteEquation === 'string' ? JSON.parse(assembly.casteEquation) : assembly.casteEquation;
            if (raw && typeof raw === 'object') {
                if (raw.benchmarks && typeof raw.benchmarks === 'object') {
                    casteData = {
                        mode: raw.mode || 'count',
                        list: Object.entries(raw.benchmarks).map(([name, val]: [string, any]) => ({
                            name,
                            count: val.count !== undefined ? val.count : (val.targetCount !== undefined ? val.targetCount : 0),
                            percent: val.percent !== undefined ? val.percent : (val.targetPercent !== undefined ? val.targetPercent : 0),
                            category: val.category || 'Other'
                        }))
                    };
                } else if (Array.isArray(raw)) {
                    casteData = {
                        mode: 'percent',
                        list: raw.map((r: any) => ({
                            name: r.name || r.caste || '',
                            count: r.count || 0,
                            percent: r.percent || 0,
                            category: r.category || 'General'
                        }))
                    };
                }
            }
        } catch (e) {}

        setFormData({
            number: assembly.number?.toString() || '',
            nameHindi: assembly.nameHindi || assembly.name || '',
            nameEnglish: assembly.nameEnglish || assembly.name || '',
            districtHindi: assembly.districtHindi || assembly.district || '',
            districtEnglish: assembly.districtEnglish || assembly.district || '',
            state: assembly.state || 'Uttar Pradesh',
            lastElectionDate: assembly.lastElectionDate || null,
            nextElectionDate: assembly.nextElectionDate || null,
            historicalResults: assembly.historicalResults || '[]',
            casteEquation: casteData,
            electionHistory: assembly.electionHistory || []
        });
        setActiveTab('basic');
        setShowModal(true);
    };

    const handleViewData = (assemblyId: number) => {
        router.push(`/dashboard`);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const displayName = formData.nameHindi || formData.nameEnglish || `विधानसभा ${formData.number}`;
            const distHindi = formData.districtHindi || formData.districtEnglish || 'लखनऊ';
            const distEng = formData.districtEnglish || formData.districtHindi || 'Lucknow';
            
            // Save casteEquation as simple array — preserves all entries including blank names
            let finalCasteEquation: any = null;
            if (formData.casteEquation && formData.casteEquation.list) {
                const list = formData.casteEquation.list.map((c: any) => ({
                    name: (c.name || '').trim(),
                    count: c.count !== undefined ? parseFloat(c.count) || 0 : 0,
                    percent: c.percent !== undefined ? parseFloat(c.percent) || 0 : 0,
                    category: c.category || 'General'
                }));
                // Keep all entries (even blank name ones so admin can edit them later)
                finalCasteEquation = JSON.stringify(list);
            } else if (typeof formData.casteEquation === 'string') {
                finalCasteEquation = formData.casteEquation;
            }

            const payload = {
                number: parseInt(formData.number),
                name: displayName,
                nameHindi: formData.nameHindi || displayName,
                nameEnglish: formData.nameEnglish || displayName,
                district: distHindi,
                districtHindi: distHindi,
                districtEnglish: distEng,
                state: formData.state,
                lastElectionDate: formData.lastElectionDate,
                nextElectionDate: formData.nextElectionDate,
                historicalResults: formData.historicalResults,
                casteEquation: finalCasteEquation,
                electionHistory: formData.electionHistory
            };

            let res: any;
            if (editingAssembly) {
                res = await updateAssembly(editingAssembly.id, payload);
            } else {
                res = await createAssembly(payload as any);
            }

            if (res && res.error) {
                alert('त्रुटि: ' + res.error);
                return;
            }

            setShowModal(false);
            setEditingAssembly(null);
            setFormData({
                number: '', nameHindi: '', nameEnglish: '', districtHindi: '', districtEnglish: '',
                state: selectedState || 'Uttar Pradesh',
                lastElectionDate: null, nextElectionDate: null,
                historicalResults: '[]', casteEquation: { mode: 'count', list: [] }, electionHistory: []
            });
            fetchAssemblies();
        } catch (e: any) {
            console.error('Save error:', e);
            alert('Error saving assembly: ' + (e?.message || e));
        } finally {
            setSaving(false);
        }
    };

    const openAddModal = () => {
        setEditingAssembly(null);
        setFormData({
            number: '', nameHindi: '', nameEnglish: '', districtHindi: '', districtEnglish: '',
            state: selectedState || 'Uttar Pradesh',
            lastElectionDate: null, nextElectionDate: null,
            historicalResults: '[]', casteEquation: { mode: 'count', list: [] }, electionHistory: []
        });
        setActiveTab('basic');
        setShowModal(true);
    };

    const addYearToHistory = () => {
        const yearStr = prompt(lang === 'hi' ? 'साल भरें (उदाहरण: 2022)' : 'Enter Year (e.g. 2022)');
        const yearNum = parseInt(yearStr || '');
        if (isNaN(yearNum)) return;

        if (formData.electionHistory.some((h: any) => h.year === yearNum)) {
            alert(lang === 'hi' ? `वर्ष ${yearNum} पहले से ही मौजूद है।` : `Year ${yearNum} already exists.`);
            return;
        }

        const firstParty = dbParties[0]?.name || 'अन्य / निर्दलीय';
        const newEntry = {
            year: yearNum,
            partyName: firstParty,
            candidateName: '',
            votesReceived: 0,
            votePercentage: 0,
            totalVotes: null
        };
        setFormData({ ...formData, electionHistory: [...formData.electionHistory, newEntry] });
    };

    const addCandidateToYear = (year: number) => {
        // Find parties already selected in this year
        const usedParties = formData.electionHistory
            .filter((h: any) => h.year === year && h.partyName)
            .map((h: any) => h.partyName);

        // Pick the first party that is not yet selected in this year
        const availableParty = dbParties.find(p => !usedParties.includes(p.name));
        const chosenParty = availableParty ? availableParty.name : 'अन्य / निर्दलीय';

        // Inherit totalVotes for this year if already entered
        const yearTotal = formData.electionHistory.find((h: any) => h.year === year && h.totalVotes !== undefined && h.totalVotes !== null)?.totalVotes || null;

        const newEntry = {
            year: year,
            partyName: chosenParty,
            candidateName: '',
            votesReceived: 0,
            votePercentage: 0,
            totalVotes: yearTotal
        };
        setFormData({ ...formData, electionHistory: [...formData.electionHistory, newEntry] });
    };

    const handleYearTotalVotesChange = (year: number, val: string) => {
        const numVal = val === '' ? null : (parseInt(val) || 0);
        const updated = formData.electionHistory.map((h: any) => {
            if (h.year === year) {
                const updatedItem = { ...h, totalVotes: numVal };
                // If votesReceived exists, auto calculate percentage if empty or 0
                if (numVal && numVal > 0 && updatedItem.votesReceived > 0 && (!updatedItem.votePercentage || updatedItem.votePercentage === 0)) {
                    updatedItem.votePercentage = parseFloat(((updatedItem.votesReceived / numVal) * 100).toFixed(2));
                }
                return updatedItem;
            }
            return h;
        });
        setFormData({ ...formData, electionHistory: updated });
    };

    const updateHistoryItem = (idx: number, field: string, value: any) => {
        const history = [...formData.electionHistory];
        let val = value;
        if (field === 'votesReceived') {
            val = value === '' ? '' : (parseInt(value) || 0);
            const total = history[idx]?.totalVotes;
            if (total && total > 0 && val !== '') {
                history[idx].votePercentage = parseFloat(((Number(val) / total) * 100).toFixed(2));
            }
        } else if (field === 'votePercentage') {
            val = value === '' ? '' : (parseFloat(value) || 0);
        }
        history[idx] = { ...history[idx], [field]: val };
        setFormData({ ...formData, electionHistory: history });
    };

    const removeHistoryItem = (idx: number) => {
        const history = [...formData.electionHistory];
        history.splice(idx, 1);
        setFormData({ ...formData, electionHistory: history });
    };

    const handleCasteChange = (idx: number, field: string, value: any) => {
        const casteData = { ...(formData.casteEquation || { mode: 'count', list: [] }) };
        const list = [...(casteData.list || [])];
        list[idx] = { ...list[idx], [field]: value };
        casteData.list = list;
        setFormData({ ...formData, casteEquation: casteData });
    };

    const addCaste = () => {
        const casteData = { ...(formData.casteEquation || { mode: 'count', list: [] }) };
        const list = [...(casteData.list || [])];
        list.push({ name: '', count: 0, percent: 0, category: 'General' });
        casteData.list = list;
        setFormData({ ...formData, casteEquation: casteData });
    };

    const removeCaste = (idx: number) => {
        const casteData = { ...(formData.casteEquation || { mode: 'count', list: [] }) };
        casteData.list = (casteData.list || []).filter((_: any, i: number) => i !== idx);
        setFormData({ ...formData, casteEquation: casteData });
    };

    const setCasteMode = (mode: 'count' | 'percent') => {
        const casteData = { ...(formData.casteEquation || { mode: 'count', list: [] }), mode };
        setFormData({ ...formData, casteEquation: casteData });
    };

    const openCampaignModal = async (assembly: any) => {
        setSelectedAssembly(assembly);
        setShowCampaignModal(true);
        setLoadingCampaigns(true);
        setCampaignName('');
        setCandidateName('');
        try {
            const data = await getCampaigns(assembly.id);
            setCampaigns(data);
        } finally {
            setLoadingCampaigns(false);
        }
    };

    const handleCreateCampaign = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAssembly) return;
        setSaving(true);
        try {
            await createCampaign({
                name: campaignName,
                candidateName: candidateName,
                assemblyId: selectedAssembly.id
            });
            const data = await getCampaigns(selectedAssembly.id);
            setCampaigns(data);
            setCampaignName('');
            setCandidateName('');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ paddingBottom: '40px', width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '24px',
                background: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(12px)',
                padding: '16px 20px',
                borderRadius: '16px',
                boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                border: '1.5px solid rgba(255, 255, 255, 0.9)'
            }}>
                {/* 🔍 CASCADING DROPDOWN FILTERS */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '4px' }}>
                        <Filter size={18} color="#2563EB" />
                        <span style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>फिल्टर:</span>
                    </div>

                    {/* 1. STATE SEARCHABLE DROPDOWN */}
                    <SearchableSelect
                        placeholder="सभी राज्य (All States)"
                        value={selectedState}
                        options={uniqueStates.map(st => {
                            let label = st;
                            if (st.toLowerCase().includes('uttar pradesh') || st.includes('उत्तर प्रदेश')) label = 'उत्तर प्रदेश (Uttar Pradesh)';
                            else if (st.toLowerCase().includes('bihar') || st.includes('बिहार')) label = 'बिहार (Bihar)';
                            else if (st.toLowerCase().includes('madhya pradesh') || st.includes('मध्य प्रदेश')) label = 'मध्य प्रदेश (Madhya Pradesh)';
                            else if (st.toLowerCase().includes('rajasthan') || st.includes('राजस्थान')) label = 'राजस्थान (Rajasthan)';
                            else if (st.toLowerCase().includes('delhi') || st.includes('दिल्ली')) label = 'दिल्ली (Delhi)';
                            return { value: st, label };
                        })}
                        onChange={(val) => {
                            setSelectedState(val);
                            setSelectedDistrict('');
                            setSelectedAssemblyId('');
                        }}
                    />

                    {/* 2. DISTRICT SEARCHABLE DROPDOWN */}
                    <SearchableSelect
                        placeholder="सभी जिले (All Districts)"
                        value={selectedDistrict}
                        options={availableDistricts.map(dt => ({
                            value: dt,
                            label: dt
                        }))}
                        onChange={(val) => {
                            setSelectedDistrict(val);
                            setSelectedAssemblyId('');
                        }}
                    />

                    {/* 3. ASSEMBLY SEARCHABLE DROPDOWN */}
                    <SearchableSelect
                        placeholder="सभी विधानसभा (All Assemblies)"
                        value={selectedAssemblyId}
                        options={availableAssemblies.map(asm => {
                            const numStr = asm.number ? `#${asm.number} ` : '';
                            const h = asm.nameHindi || asm.name || '';
                            const e = asm.nameEnglish || '';
                            const label = `${numStr}${h}${e && e !== h ? ` (${e})` : ''}`;
                            return {
                                value: asm.id.toString(),
                                label,
                                subLabel: `${asm.district || ''}, ${asm.state || ''}`
                            };
                        })}
                        onChange={(val) => setSelectedAssemblyId(val)}
                    />

                    {(selectedState || selectedDistrict || selectedAssemblyId) && (
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedState('');
                                setSelectedDistrict('');
                                setSelectedAssemblyId('');
                            }}
                            style={{
                                padding: '8px 12px',
                                fontSize: '12px',
                                fontWeight: '700',
                                color: '#EF4444',
                                background: '#FEF2F2',
                                border: '1px solid #FCA5A5',
                                borderRadius: '8px',
                                cursor: 'pointer'
                            }}
                        >
                            फिल्टर रीसेट
                        </button>
                    )}
                </div>

                {/* + NEW SEAT BUTTON */}
                <button
                    onClick={openAddModal}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 18px',
                        background: 'var(--primary-bg)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                        fontSize: '13px'
                    }}
                >
                    <Plus size={18} /> नई सीट जोड़ें
                </button>
            </div>

            {showModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '12px' }}>
                    <div style={{ background: 'white', width: '100%', maxWidth: '650px', borderRadius: '20px', padding: '20px 16px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
                        <button onClick={() => setShowModal(false)} style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><X size={22} /></button>

                        <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '16px' }}>{editingAssembly ? 'विधानसभा अपडेट करें' : 'नई विधानसभा जोड़ें'}</h2>

                        <div style={{ display: 'flex', gap: '6px', marginBottom: '20px', background: '#F3F4F6', padding: '4px', borderRadius: '10px' }}>
                            <button type="button" onClick={() => setActiveTab('basic')} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer', background: activeTab === 'basic' ? 'white' : 'transparent', color: activeTab === 'basic' ? '#111827' : '#6B7280', boxShadow: activeTab === 'basic' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>बुनियादी जानकारी</button>
                            <button type="button" onClick={() => setActiveTab('historical')} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer', background: activeTab === 'historical' ? 'white' : 'transparent', color: activeTab === 'historical' ? '#111827' : '#6B7280', boxShadow: activeTab === 'historical' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>चुनावी इतिहास</button>
                            <button type="button" onClick={() => setActiveTab('caste')} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer', background: activeTab === 'caste' ? 'white' : 'transparent', color: activeTab === 'caste' ? '#111827' : '#6B7280', boxShadow: activeTab === 'caste' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>जातिगत समीकरण</button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {/* BASIC TAB: Strict 5 fields only (State, District, Hindi Name, English Name, Number) */}
                            {activeTab === 'basic' && (
                                <>
                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#334155' }}>1. राज्य (State) <span style={{ color: 'red' }}>*</span></label>
                                        <input
                                            required
                                            list="states-list"
                                            value={formData.state}
                                            onChange={e => setFormData({ ...formData, state: e.target.value })}
                                            style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', background: 'white', fontWeight: '600' }}
                                            placeholder="राज्य चुनें या टाइप करें..."
                                        />
                                        <datalist id="states-list">
                                            <option value="Uttar Pradesh" />
                                            <option value="Bihar" />
                                            <option value="Madhya Pradesh" />
                                            <option value="Rajasthan" />
                                            <option value="Haryana" />
                                            <option value="Delhi" />
                                            <option value="Uttarakhand" />
                                            <option value="Jharkhand" />
                                            <option value="Chhattisgarh" />
                                        </datalist>
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#334155' }}>2. जिला का नाम हिन्दी (Hindi) <span style={{ color: 'red' }}>*</span></label>
                                        <input required type="text" value={formData.districtHindi} onChange={e => setFormData({ ...formData, districtHindi: e.target.value })}
                                            style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontWeight: '600' }} placeholder="जैसे: लखनऊ, गाज़ीपुर" />
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#334155' }}>3. जिला का नाम इ्ंग्लिश (English) <span style={{ color: 'red' }}>*</span></label>
                                        <input required type="text" value={formData.districtEnglish} onChange={e => setFormData({ ...formData, districtEnglish: e.target.value })}
                                            style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontWeight: '600' }} placeholder="जैसे: Lucknow, Ghazipur" />
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#334155' }}>4. विधानसभा का नाम हिन्दी (Hindi) <span style={{ color: 'red' }}>*</span></label>
                                        <input required type="text" value={formData.nameHindi} onChange={e => setFormData({ ...formData, nameHindi: e.target.value })}
                                            style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontWeight: '600' }} placeholder="जैसे: लहरपुर" />
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#334155' }}>5. विधानसभा का नाम इ्ंग्लिश (English) <span style={{ color: 'red' }}>*</span></label>
                                        <input required type="text" value={formData.nameEnglish} onChange={e => setFormData({ ...formData, nameEnglish: e.target.value })}
                                            style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontWeight: '600' }} placeholder="जैसे: Laharpur" />
                                    </div>

                                    <div style={{ marginBottom: '24px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#334155' }}>6. विधानसभा नंबर (Assembly No.) <span style={{ color: 'red' }}>*</span></label>
                                        <input required type="number" value={formData.number} onChange={e => setFormData({ ...formData, number: e.target.value })}
                                            style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontWeight: '600' }} placeholder="जैसे: 148" />
                                    </div>
                                </>
                            )}

                            {/* HISTORY TAB: Election Dates Moved Here as per Requirement */}
                            {activeTab === 'historical' && (
                                <div style={{ marginBottom: '24px' }}>
                                    <div style={{ background: '#FEF3C7', padding: '20px', borderRadius: '12px', marginBottom: '24px', border: '2px solid #F59E0B' }}>
                                        <h4 style={{ fontSize: '14px', fontWeight: '800', color: '#92400E', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            🗳️ चुनाव की तारीखें (Election Dates)
                                        </h4>

                                        <div style={{ marginBottom: '16px' }}>
                                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#78350F' }}>पिछला चुनाव (Last Election Date)</label>
                                            <input
                                                type="date"
                                                value={formData.lastElectionDate ? new Date(formData.lastElectionDate).toISOString().slice(0, 10) : ''}
                                                onChange={e => setFormData({ ...formData, lastElectionDate: e.target.value ? new Date(e.target.value).toISOString() : null })}
                                                style={{ width: '100%', padding: '12px', border: '2px solid #F59E0B', borderRadius: '8px', background: 'white', fontWeight: '600' }}
                                            />
                                        </div>

                                        <div>
                                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: '#78350F' }}>आने वाला चुनाव (Next Election Date)</label>
                                            <input
                                                type="date"
                                                value={formData.nextElectionDate ? new Date(formData.nextElectionDate).toISOString().slice(0, 10) : ''}
                                                onChange={e => setFormData({ ...formData, nextElectionDate: e.target.value ? new Date(e.target.value).toISOString() : null })}
                                                style={{ width: '100%', padding: '12px', border: '2px solid #F59E0B', borderRadius: '8px', background: 'white', fontWeight: '600' }}
                                            />
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                        <h3 style={{ fontSize: '15px', fontWeight: '800' }}>{lang === 'hi' ? 'चुनाव परिणाम (History)' : 'Election Results'}</h3>
                                        <button type="button" onClick={addYearToHistory} style={{ padding: '6px 14px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>+ नया साल जोड़ें</button>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                                        {Array.from(new Set(formData.electionHistory.map((h: any) => h.year))).sort((a: any, b: any) => b - a).map((year: any) => {
                                            const yearItems = formData.electionHistory.filter((h: any) => h.year === year);
                                            const currentYearTotal = yearItems.find((h: any) => h.totalVotes !== undefined && h.totalVotes !== null)?.totalVotes ?? '';

                                            return (
                                                <div key={year} style={{ background: '#F8FAFC', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                                                            <div style={{ fontWeight: '900', fontSize: '16px', color: '#1E293B' }}>वर्ष: {year}</div>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'white', padding: '5px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
                                                                <span style={{ fontSize: '12px', fontWeight: '800', color: '#475569', whiteSpace: 'nowrap' }}>🗳️ कुल मतदान:</span>
                                                                <input
                                                                    type="number"
                                                                    placeholder="उदा. 215000"
                                                                    value={currentYearTotal}
                                                                    onChange={e => handleYearTotalVotesChange(year, e.target.value)}
                                                                    style={{ width: '110px', border: 'none', outline: 'none', fontSize: '13px', fontWeight: '800', color: '#0F172A', background: 'transparent' }}
                                                                />
                                                            </div>
                                                        </div>
                                                        <button type="button" onClick={() => addCandidateToYear(year)} style={{ fontSize: '12px', color: '#2563EB', background: 'white', border: '1.5px solid #2563EB', padding: '6px 12px', borderRadius: '8px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>+ प्रत्याशी जोड़ें</button>
                                                    </div>

                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(140px, 1fr) 1.2fr 90px 75px 36px', gap: '8px', paddingBottom: '4px' }}>
                                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B' }}>पार्टी</div>
                                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B' }}>प्रत्याशी</div>
                                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B' }}>वोट</div>
                                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B' }}>प्रतिशत (%)</div>
                                                            <div></div>
                                                        </div>
                                                        {formData.electionHistory.map((item: any, idx: number) => {
                                                            if (item.year !== year) return null;

                                                            // Filter out parties already chosen by other candidates in this same year
                                                            const otherSelectedParties = formData.electionHistory
                                                                .filter((h: any, hIdx: number) => h.year === year && hIdx !== idx && h.partyName)
                                                                .map((h: any) => h.partyName);

                                                            const selectableParties = dbParties.filter(p => !otherSelectedParties.includes(p.name));

                                                            return (
                                                                <div key={idx} style={{ display: 'grid', gridTemplateColumns: 'minmax(140px, 1fr) 1.2fr 90px 75px 36px', gap: '8px', alignItems: 'center' }}>
                                                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                                                        <select
                                                                            value={item.partyName}
                                                                            onChange={e => updateHistoryItem(idx, 'partyName', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px', border: '1px solid #D1D5DB', borderRadius: '10px', fontSize: '12px', background: 'white', fontWeight: '700' }}
                                                                        >
                                                                            {selectableParties.map(p => (
                                                                                <option key={p.id} value={p.name}>{p.name}</option>
                                                                            ))}
                                                                            {item.partyName && !selectableParties.some(p => p.name === item.partyName) && (
                                                                                <option value={item.partyName}>{item.partyName}</option>
                                                                            )}
                                                                        </select>
                                                                    </div>
                                                                    <input placeholder="प्रत्याशी का नाम" value={item.candidateName} onChange={e => updateHistoryItem(idx, 'candidateName', e.target.value)} style={{ padding: '10px', border: '1px solid #D1D5DB', borderRadius: '10px', fontSize: '12px', fontWeight: '600' }} />
                                                                    <input type="number" placeholder="वोट" value={item.votesReceived !== undefined && item.votesReceived !== null ? item.votesReceived : ''} onChange={e => updateHistoryItem(idx, 'votesReceived', e.target.value)} style={{ padding: '10px', border: '1px solid #D1D5DB', borderRadius: '10px', fontSize: '12px', fontWeight: '800' }} />
                                                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                                                        <input
                                                                            type="number"
                                                                            step="0.01"
                                                                            placeholder="%"
                                                                            value={item.votePercentage !== undefined && item.votePercentage !== null ? item.votePercentage : ''}
                                                                            onChange={e => updateHistoryItem(idx, 'votePercentage', e.target.value)}
                                                                            style={{ width: '100%', padding: '10px 18px 10px 8px', border: '1px solid #D1D5DB', borderRadius: '10px', fontSize: '12px', fontWeight: '800', color: '#4338CA' }}
                                                                        />
                                                                        <span style={{ position: 'absolute', right: '6px', fontSize: '11px', fontWeight: '800', color: '#6B7280', pointerEvents: 'none' }}>%</span>
                                                                    </div>
                                                                    <button type="button" onClick={() => removeHistoryItem(idx)} style={{ color: '#EF4444', border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {formData.electionHistory.length === 0 && (
                                            <div style={{ textAlign: 'center', padding: '40px', color: '#94A3B8', border: '1px dashed #E2E8F0', borderRadius: '12px' }}>
                                                {lang === 'hi' ? 'कोई इतिहास डेटा नहीं है। "नया साल जोड़ें" बटन क्लिक करें।' : 'No history data. Click "Add Year".'}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* CASTE DEMOGRAPHICS TAB */}
                            {activeTab === 'caste' && (
                                <div style={{ marginBottom: '24px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                                        <div>
                                            <h3 style={{ fontSize: '15px', fontWeight: '800', margin: 0, color: '#1E293B' }}>
                                                जातिगत मतदाता समीकरण (Target Demographics)
                                            </h3>
                                            <p style={{ fontSize: '11px', color: '#64748B', margin: '2px 0 0 0' }}>
                                                इस विधानसभा के अनुमानित जातिगत वोटरों की संख्या या प्रतिशत दर्ज करें।
                                            </p>
                                        </div>

                                        <div style={{ display: 'flex', background: '#F1F5F9', padding: '3px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
                                            <button
                                                type="button"
                                                onClick={() => setCasteMode('count')}
                                                style={{
                                                    padding: '4px 10px',
                                                    borderRadius: '6px',
                                                    border: 'none',
                                                    background: (formData.casteEquation?.mode || 'count') === 'count' ? 'white' : 'transparent',
                                                    color: (formData.casteEquation?.mode || 'count') === 'count' ? '#0F172A' : '#64748B',
                                                    fontWeight: '700',
                                                    fontSize: '11px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                🔢 संख्या (Counts)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setCasteMode('percent')}
                                                style={{
                                                    padding: '4px 10px',
                                                    borderRadius: '6px',
                                                    border: 'none',
                                                    background: (formData.casteEquation?.mode || 'count') === 'percent' ? 'white' : 'transparent',
                                                    color: (formData.casteEquation?.mode || 'count') === 'percent' ? '#0F172A' : '#64748B',
                                                    fontWeight: '700',
                                                    fontSize: '11px',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                📊 प्रतिशत (%)
                                            </button>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                                        {(formData.casteEquation?.list || []).map((item: any, idx: number) => (
                                            <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center', background: '#F8FAFC', padding: '8px 10px', borderRadius: '8px', border: '1px solid #E2E8F0', flexWrap: 'wrap' }}>
                                                <input
                                                    placeholder="जाति / वर्ग का नाम"
                                                    value={item.name}
                                                    onChange={e => handleCasteChange(idx, 'name', e.target.value)}
                                                    style={{ flex: '1 1 140px', padding: '8px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="वोटर संख्या"
                                                    value={item.count !== undefined ? item.count : ''}
                                                    onChange={e => handleCasteChange(idx, 'count', e.target.value)}
                                                    style={{ width: '90px', padding: '8px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '12px', fontWeight: '800' }}
                                                />
                                                <div style={{ position: 'relative', width: '70px' }}>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        placeholder="%"
                                                        value={item.percent !== undefined ? item.percent : ''}
                                                        onChange={e => handleCasteChange(idx, 'percent', e.target.value)}
                                                        style={{ width: '100%', padding: '8px 16px 8px 6px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '12px', fontWeight: '800', color: '#4338CA' }}
                                                    />
                                                    <span style={{ position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-50%)', fontWeight: '800', color: '#94A3B8', fontSize: '10px' }}>%</span>
                                                </div>
                                                <select
                                                    value={item.category || 'General'}
                                                    onChange={e => handleCasteChange(idx, 'category', e.target.value)}
                                                    style={{ width: '90px', padding: '8px', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '11px', fontWeight: '700', background: 'white' }}
                                                >
                                                    <option value="General">सामान्य</option>
                                                    <option value="OBC">ओबीसी</option>
                                                    <option value="EBC">ईबीसी (EBC)</option>
                                                    <option value="SC">एससी (SC)</option>
                                                    <option value="ST">एसटी (ST)</option>
                                                    <option value="Minority">अल्पसंख्यक</option>
                                                    <option value="Other">अन्य</option>
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => removeCaste(idx)}
                                                    style={{ background: '#FEE2E2', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}

                                        {(!formData.casteEquation?.list || formData.casteEquation.list.length === 0) && (
                                            <div style={{ textAlign: 'center', padding: '20px', color: '#94A3B8', border: '1px dashed #E2E8F0', borderRadius: '8px', fontSize: '12px' }}>
                                                कोई जाति डेटा नहीं है। "+ नई जाति जोड़ें" पर क्लिक करें।
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={addCaste}
                                        style={{ padding: '6px 14px', background: '#F0F9FF', border: '1px solid #BAE6FD', color: '#0369A1', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                        <Plus size={14} /> + नई जाति पंक्ति जोड़ें
                                    </button>
                                </div>
                            )}

                            <button type="submit" disabled={saving} style={{ width: '100%', padding: '14px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                                {saving ? 'सुरक्षित हो रहा है...' : (editingAssembly ? 'सुरक्षित करें' : 'सुरक्षित करें')}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {loading && assemblies.length === 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
                    {[1, 2, 3].map(i => (
                        <div key={i} style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '16px', padding: '24px 18px', border: '1.5px solid rgba(255, 255, 255, 0.9)', minHeight: '260px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ width: '70px', height: '12px', background: '#E2E8F0', borderRadius: '4px' }} />
                            <div style={{ width: '150px', height: '22px', background: '#E2E8F0', borderRadius: '6px' }} />
                            <div style={{ width: '100%', height: '70px', background: '#F8FAFC', borderRadius: '10px' }} />
                            <div style={{ width: '100%', height: '38px', background: '#F1F5F9', borderRadius: '8px', marginTop: 'auto' }} />
                        </div>
                    ))}
                </div>
            ) : displayedAssemblies.length === 0 ? (
                <div style={{ background: 'rgba(255, 255, 255, 0.75)', backdropFilter: 'blur(12px)', borderRadius: '16px', padding: '40px 20px', textAlign: 'center', color: '#64748B', border: '1.5px dashed rgba(203, 213, 225, 0.8)' }}>
                    <p style={{ fontSize: '15px', fontWeight: '700', marginBottom: '8px', color: '#1E293B' }}>कोई विधानसभा नहीं मिली</p>
                    <p style={{ fontSize: '13px', margin: 0 }}>चयनित राज्य / जिला फिल्टर के अनुसार कोई सीट उपलब्ध नहीं है। ऊपर से फिल्टर बदलें या "+ नई सीट जोड़ें" पर क्लिक करें।</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
                    {displayedAssemblies.map((assembly: any) => {
                    const jobs = assembly.importJobs || [];
                    const completedJobs = jobs.filter((j: any) => j.status === 'COMPLETED' || j.status === 'VERIFIED');
                    const failedJobs = jobs.filter((j: any) => j.status === 'FAILED' || (j.status === 'COMPLETED' && j.totalVoters === 0));
                    const processingJob = jobs.find((j: any) => j.status === 'PROCESSING');
                    const pendingJobs = jobs.filter((j: any) => j.status === 'PENDING');
                    const activeJob = processingJob || pendingJobs[0];
                    const votersCount = assembly._count?.voters ?? assembly.totalVoters ?? 0;
                    const boothsCount = assembly._count?.booths ?? assembly.totalBooths ?? completedJobs.length;

                    const hasRunningJob = jobs.some((j: any) => j.status === 'PROCESSING' || j.status === 'PENDING');
                    const isComplete = votersCount > 0 || (jobs.length > 0 && jobs.every((j: any) => j.status === 'COMPLETED' || j.status === 'VERIFIED'));

                    const progressPct = jobs.length > 0
                        ? Math.round((completedJobs.length / jobs.length) * 100)
                        : (votersCount > 0 ? 100 : 0);

                    return (
                        <div key={assembly.id} className="card" style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', transition: 'transform 0.2s', border: '1.5px solid rgba(255, 255, 255, 0.9)', borderTop: '4px solid var(--primary-bg, #2563EB)', minWidth: 0, padding: '18px 14px', borderRadius: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '10px' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>सीट नं. {assembly.number}</div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                                            <div style={{ fontSize: '18px', fontWeight: '800', color: '#1E293B', wordBreak: 'break-word' }}>
                                                {assembly.nameHindi || assembly.name}
                                            </div>
                                            {assembly.nameEnglish && (
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#64748B' }}>
                                                    ({assembly.nameEnglish})
                                                </div>
                                            )}
                                            {hasRunningJob ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '800', border: '1px solid #BFDBFE' }}>
                                                    <Loader2 size={11} className="animate-spin" /> अपलोड जारी...
                                                </span>
                                            ) : isComplete ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#DCFCE7', color: '#166534', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '800', border: '1px solid #BBF7D0' }}>
                                                    <CheckCircle2 size={12} color="#16A34A" /> अपलोडेड
                                                </span>
                                            ) : (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEF3C7', color: '#92400E', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '800', border: '1px solid #FDE68A' }}>
                                                    डेटा बाकी
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                                        <button
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                if (confirm(`Warning: Deleting ${assembly.name} will delete ALL associated data (Voters, Booths, Users)! Are you sure?`)) {
                                                    await deleteAssembly(assembly.id);
                                                    fetchAssemblies();
                                                }
                                            }}
                                            style={{ padding: '8px', background: '#FEF2F2', borderRadius: '8px', border: '1px solid #FECACA', color: '#EF4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                            title="विधानसभा हटाएं"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div style={{ fontSize: '13px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                                    <MapPin size={14} style={{ flexShrink: 0 }} />
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{assembly.district}, {assembly.state}</span>
                                </div>

                                {assembly.nextElectionDate && (
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        background: '#FEF3C7',
                                        color: '#92400E',
                                        border: '1px solid #FCD34D',
                                        padding: '4px 10px',
                                        borderRadius: '10px',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        marginBottom: '10px'
                                    }}>
                                        <span>🗳️ मतदान तिथि:</span>
                                        <span style={{ color: '#B45309' }}>{new Date(assembly.nextElectionDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                    </div>
                                )}

                                {/* Live Import Detailed Status & Progress Panel — ONLY shown when actively importing */}
                                {hasRunningJob && (
                                    <div style={{ margin: '10px 0', background: '#EFF6FF', padding: '10px 12px', borderRadius: '12px', border: '1px solid #BFDBFE' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '800', color: '#1E40AF', marginBottom: '6px', flexWrap: 'wrap', gap: '4px' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Loader2 size={13} className="animate-spin" /> लाइव इंपोर्ट जारी...
                                            </span>
                                            <span>{progressPct}% ({completedJobs.length}/{jobs.length} फ़ाइलें)</span>
                                        </div>
                                        <div style={{ background: '#DBEAFE', borderRadius: '100px', height: '6px', overflow: 'hidden', marginBottom: '6px' }}>
                                            <div style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #2563EB, #059669)', height: '100%', transition: 'width 0.4s ease' }} />
                                        </div>

                                        {activeJob && (
                                            <div style={{ background: 'white', padding: '6px 8px', borderRadius: '8px', border: '1px solid #93C5FD', fontSize: '10.5px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: '800', color: '#0F172A', flexWrap: 'wrap', gap: '4px' }}>
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>
                                                        📄 <code style={{ background: '#F1F5F9', padding: '2px 4px', borderRadius: '4px', color: '#2563EB', fontSize: '9.5px' }}>{activeJob.fileName}</code>
                                                    </span>
                                                    <span style={{ fontSize: '9.5px', padding: '2px 6px', borderRadius: '10px', background: activeJob.status === 'PROCESSING' ? '#FEF3C7' : '#F1F5F9', color: activeJob.status === 'PROCESSING' ? '#92400E' : '#64748B', fontWeight: '800' }}>
                                                        {activeJob.status === 'PROCESSING' ? '🔄 रीडिंग...' : '⏳ कतार में'}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '9.5px', color: '#475569', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                                                    <span>📍 {activeJob.boothNumber ? `बूथ #${activeJob.boothNumber}` : 'इंपोर्ट'} {activeJob.boothName ? `(${activeJob.boothName})` : ''}</span>
                                                    <span style={{ color: '#059669', fontWeight: '800' }}>👥 {activeJob.totalVoters ? `${activeJob.totalVoters} वोटर` : (activeJob.status === 'PROCESSING' ? 'रीडिंग...' : 'प्रतीक्षा')}</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* ⚠️ CORRUPT OR FAILED FILES ALERT — ONLY if actively running or has failures needing attention */}
                                {failedJobs.length > 0 && hasRunningJob && (
                                    <div style={{ marginTop: '8px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', padding: '6px 8px' }}>
                                        <div style={{ fontSize: '10.5px', fontWeight: '800', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <AlertTriangle size={12} /> {failedJobs.length} फ़ाइलों में समस्या
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', borderTop: '1px solid #F1F5F9', paddingTop: '12px', marginTop: '10px' }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '700' }}>मतदाता</div>
                                    <div style={{ fontWeight: '800', fontSize: '14px' }}>{votersCount.toLocaleString('hi-IN')}</div>
                                </div>
                                <div style={{ textAlign: 'center', borderLeft: '1px solid #F1F5F9' }}>
                                    <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '700' }}>बूथ</div>
                                    <div style={{ fontWeight: '800', fontSize: '14px' }}>{boothsCount}</div>
                                </div>
                                <div style={{ textAlign: 'center', borderLeft: '1px solid #F1F5F9' }}>
                                    <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '700' }}>कैंडिडेट्स</div>
                                    <div style={{ fontWeight: '800', fontSize: '14px', color: '#059669' }}>{assembly.users?.filter((u: any) => u.role === 'CANDIDATE').length || 0}</div>
                                </div>
                            </div>

                            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {/* ZIP UPLOAD BOX — VPS & Cloud Ready */}
                                <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '10px', border: '1.5px dashed #CBD5E1', textAlign: 'center' }}>
                                    <label htmlFor={`zip-input-${assembly.id}`} style={{ cursor: 'pointer', display: 'block' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '12px', fontWeight: '800', color: '#1E293B', marginBottom: '2px' }}>
                                            <FileArchive size={16} color="#2563EB" />
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                                                {zipFiles[assembly.id] ? zipFiles[assembly.id]?.name : 'वोटर डेटा ZIP (Excel / CSV) अपलोड करें'}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '10px', color: '#64748B' }}>
                                            {zipFiles[assembly.id] ? 'चेंज करने के लिए क्लिक करें' : 'क्लिक करके .zip या .xlsx फ़ाइल चुनें'}
                                        </div>
                                    </label>
                                    <input
                                        id={`zip-input-${assembly.id}`}
                                        type="file"
                                        accept=".zip,.xlsx,.xls,.csv"
                                        style={{ display: 'none' }}
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                setZipFiles(prev => ({ ...prev, [assembly.id]: e.target.files![0] }));
                                            }
                                        }}
                                    />
                                    {zipFiles[assembly.id] && (
                                        <button
                                            onClick={() => handleZipUpload(assembly)}
                                            disabled={!!uploadingZip[assembly.id]}
                                            style={{
                                                marginTop: '8px', width: '100%', padding: '10px', borderRadius: '8px', border: 'none',
                                                background: 'linear-gradient(135deg, #059669, #10B981)', color: 'white', fontWeight: '800', fontSize: '12px',
                                                cursor: uploadingZip[assembly.id] ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                                            }}
                                        >
                                            {uploadingZip[assembly.id]
                                                ? <><Loader2 size={14} className="animate-spin" /> अपलोड हो रहा है...</>
                                                : <><Upload size={14} /> वोटर फ़ाइल अपलोड और ऑटो-इम्पोर्ट</>
                                            }
                                        </button>
                                    )}
                                </div>

                                {/* FORM 20 PAST RESULT EXCEL UPLOAD BOX */}
                                <div style={{ background: '#FFFBEB', padding: '10px', borderRadius: '10px', border: '1.5px dashed #F59E0B', textAlign: 'center' }}>
                                    <label htmlFor={`form20-input-${assembly.id}`} style={{ cursor: 'pointer', display: 'block' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '12px', fontWeight: '800', color: '#92400E', marginBottom: '2px' }}>
                                            <span style={{ fontSize: '15px' }}>📊</span>
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                                                {form20Files[assembly.id] ? form20Files[assembly.id]?.name : 'चुनाव परिणाम (Form-20 Excel / PDF) अपलोड करें'}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '10px', color: '#B45309' }}>
                                            {form20Files[assembly.id] ? 'चेंज करने के लिए क्लिक करें' : 'पिछले चुनाव की फॉर्म-20 (.xlsx / .xls / .pdf) फाइल चुनें'}
                                        </div>
                                    </label>
                                    <input
                                        id={`form20-input-${assembly.id}`}
                                        type="file"
                                        accept=".xlsx,.xls,.pdf"
                                        style={{ display: 'none' }}
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                setForm20Files(prev => ({ ...prev, [assembly.id]: e.target.files![0] }));
                                            }
                                        }}
                                    />
                                    {form20Files[assembly.id] && (
                                        <button
                                            onClick={() => handleForm20Upload(assembly)}
                                            disabled={!!uploadingForm20[assembly.id]}
                                            style={{
                                                marginTop: '8px', width: '100%', padding: '10px', borderRadius: '8px', border: 'none',
                                                background: 'linear-gradient(135deg, #D97706, #F59E0B)', color: 'white', fontWeight: '800', fontSize: '12px',
                                                cursor: uploadingForm20[assembly.id] ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                                            }}
                                        >
                                            {uploadingForm20[assembly.id]
                                                ? <><Loader2 size={14} className="animate-spin" /> परिणाम प्रोसेस हो रहा है...</>
                                                : <><Upload size={14} /> फॉर्म-20 परिणाम सेव करें</>
                                            }
                                        </button>
                                    )}
                                    {assembly.form20BoothsCount > 0 && !form20Files[assembly.id] && (
                                        <div style={{ marginTop: '8px', fontSize: '11px', color: '#065F46', fontWeight: '800', background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                            <CheckCircle2 size={13} color="#059669" /> ✓ {assembly.form20BoothsCount} बूथों का चुनाव परिणाम अपडेट है
                                        </div>
                                    )}
                                </div>

                                {form20Msg[assembly.id] && (
                                    <div style={{ background: '#FEF3C7', padding: '8px 10px', borderRadius: '8px', fontSize: '11px', color: '#92400E', border: '1px solid #FDE68A', wordBreak: 'break-word' }}>
                                        {form20Msg[assembly.id]}
                                    </div>
                                )}

                                {hasRunningJob && (
                                    <div style={{ background: '#ECFDF5', padding: '8px 12px', borderRadius: '8px', border: '1px solid #A7F3D0', color: '#065F46', fontWeight: '800', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                        <Loader2 size={14} className="animate-spin" /> ऑटो-इम्पोर्ट चल रहा है ({progressPct}%)
                                    </div>
                                )}

                                {/* Bulk import result message */}
                                {bulkMsg[assembly.id] && (
                                    <div style={{ background: '#FEF3C7', padding: '8px 10px', borderRadius: '8px', fontSize: '11px', color: '#92400E', border: '1px solid #FDE68A', wordBreak: 'break-word' }}>
                                        {bulkMsg[assembly.id]}
                                    </div>
                                )}

                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    <button onClick={() => handleEdit(assembly)} style={{ flex: '1 1 calc(50% - 4px)', minWidth: '100px', padding: '10px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px', fontWeight: '700', color: '#475569', cursor: 'pointer' }}>एडिट करें</button>
                                    <button onClick={() => router.push(`/admin/assemblies/${assembly.id}/booths`)} style={{ flex: '1 1 calc(50% - 4px)', minWidth: '100px', padding: '10px', background: '#ECFDF5', border: '1px solid #059669', color: '#059669', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                        <Building2 size={14} /> बूथ व गांव/वार्ड प्रबंधन
                                    </button>
                                </div>
                                <button onClick={() => handleViewData(assembly.id)} style={{ width: '100%', padding: '10px', background: 'white', border: '1px solid #2563EB', color: '#2563EB', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>वोटर डेटा देखें</button>
                            </div>
                        </div>
                    );
                })}
            </div>
            )}

            {showCampaignModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '12px' }}>
                    <div style={{ background: 'white', width: '100%', maxWidth: '500px', borderRadius: '20px', padding: '20px 16px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
                        <button onClick={() => setShowCampaignModal(false)} style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}><X size={22} /></button>

                        <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '6px' }}>कैंडिडेट्स (Campaigns)</h2>
                        <p style={{ color: '#64748B', marginBottom: '18px', fontSize: '13px' }}>{selectedAssembly?.name} विधानसभा के लिए सक्रिय अभियान</p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px', maxHeight: '250px', overflowY: 'auto' }}>
                            {loadingCampaigns ? <p style={{ fontSize: '13px' }}>लोड हो रहा है...</p> : campaigns.map(c => (
                                <div key={c.id} style={{ padding: '10px 14px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ fontWeight: '800', color: '#1E293B', fontSize: '13px' }}>{c.candidateName || 'Unnamed Candidate'}</div>
                                        <div style={{ fontSize: '11px', color: '#64748B' }}>{c.name}</div>
                                    </div>
                                    <UserPlus size={16} color="#94A3B8" />
                                </div>
                            ))}
                            {campaigns.length === 0 && !loadingCampaigns && <p style={{ textAlign: 'center', color: '#94A3B8', padding: '16px', fontSize: '13px' }}>कोई अभियान नहीं मिला।</p>}
                        </div>

                        <form onSubmit={handleCreateCampaign} style={{ borderTop: '1px solid #F1F5F9', paddingTop: '16px' }}>
                            <h3 style={{ fontSize: '13px', fontWeight: '800', marginBottom: '10px' }}>नया कैंडिडेट जोड़ें</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <input required placeholder="कैंडिडेट का नाम" value={candidateName} onChange={e => setCandidateName(e.target.value)} style={{ width: '100%', padding: '10px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }} />
                                <input required placeholder="अभियान का नाम (जैसे: चुनाव 2026)" value={campaignName} onChange={e => setCampaignName(e.target.value)} style={{ width: '100%', padding: '10px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }} />
                                <button type="submit" disabled={saving} style={{ width: '100%', padding: '10px', background: '#059669', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                                    {saving ? 'सेव हो रहा है...' : 'कैंडिडेट जोड़ें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
