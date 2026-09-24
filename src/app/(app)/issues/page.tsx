'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import { getIssues, createIssue, updateIssue } from '@/app/actions/issues';
import {
  AlertCircle,
  Clock,
  MapPin,
  CheckCircle2,
  Plus,
  Layers,
  Edit2,
  X,
  Filter,
  Loader2,
  Check,
  Search,
  Calendar,
  Building2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  XCircle,
  MessageSquare,
  Sparkles,
  UserCheck,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Issue {
  id: number;
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  status?: string;
  boothNumber?: number;
  village?: string;
  area?: string;
  wardNo?: string;
  assignedTo?: string;
  actionNote?: string;
  mediaUrls?: string;
  videoUrl?: string;
  assemblyId?: number;
  reportedBy?: string;
  updatedByName?: string;
  createdAt?: string;
}

interface FormData {
  title: string;
  description: string;
  category: string;
  priority: string;
  boothNumber: string;
  village: string;
  area: string;
  mediaUrls: string;
  videoUrl: string;
  status?: string;
}

const EMPTY_FORM: FormData = {
  title: '',
  description: '',
  category: 'Infrastructure',
  priority: 'Medium',
  boothNumber: '',
  village: '',
  area: '',
  mediaUrls: '',
  videoUrl: '',
  status: 'Open',
};

export const normalizeIssueStatus = (s?: string): string => {
  if (!s) return 'Open';
  const clean = s.replace(/_/g, '').trim().toLowerCase();
  if (clean === 'inprogress') return 'InProgress';
  if (clean === 'closed' || clean === 'resolved') return 'Closed';
  if (clean === 'rejected') return 'Rejected';
  if (clean === 'open') return 'Open';
  return s;
};

// ─── Clay Filter Card Component ───────────────────────────────────────────────

interface ClayFilterCardProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  dishBg: string;
  accentColor: string;
  accentBorder: string;
  shadowColor: string;
  isActive: boolean;
  activeLabel?: string;
  options: { label: string; value: any; sublabel?: string; color?: string }[];
  selectedValue: any;
  onSelect: (val: any) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  openDropdownId: string | null;
  setOpenDropdownId: (id: string | null) => void;
  alignRight?: boolean;
  isMobile?: boolean;
}

function ClayFilterCard({
  id,
  title,
  icon,
  dishBg,
  accentColor,
  accentBorder,
  shadowColor,
  isActive,
  activeLabel,
  options,
  selectedValue,
  onSelect,
  searchable = true,
  searchPlaceholder = 'खोजें...',
  openDropdownId,
  setOpenDropdownId,
  alignRight = false,
  isMobile = false,
}: ClayFilterCardProps) {
  const isOpen = openDropdownId === id;
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen, setOpenDropdownId]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        String(opt.value).toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [options, searchQuery]);

  return (
    <div
      ref={dropdownRef}
      style={{
        position: 'relative',
        userSelect: 'none',
        zIndex: isOpen ? 60 : 1,
      }}
    >
      <div
        onClick={() => setOpenDropdownId(isOpen ? null : id)}
        className="clay-tile-hover"
        style={{
          background: isOpen
            ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)'
            : isActive
            ? 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)'
            : 'linear-gradient(145deg, #FFFFFF 0%, #F6F4F0 100%)',
          borderRadius: '18px',
          padding: isMobile ? '10px 6px 8px' : '12px 10px 10px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          border: isOpen
            ? `2px solid ${accentColor}`
            : isActive
            ? `2px solid ${accentBorder}`
            : '1.5px solid rgba(255, 255, 255, 0.9)',
          boxShadow: isOpen
            ? `0 12px 24px -4px ${shadowColor}, inset 0 2px 2px #FFFFFF`
            : isActive
            ? `0 10px 20px -4px ${shadowColor}, inset 0 2px 2px #FFFFFF`
            : '0 8px 18px -4px rgba(90, 75, 60, 0.08), 0 2px 4px rgba(0, 0, 0, 0.02), inset 0 2px 2px #FFFFFF',
        }}
      >
        <div
          style={{
            width: isMobile ? '34px' : '40px',
            height: isMobile ? '34px' : '40px',
            borderRadius: '14px',
            background: dishBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '6px',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06), 0 2px 4px rgba(255,255,255,0.8)',
            position: 'relative',
          }}
        >
          {icon}
          {isActive && (
            <div
              style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: accentColor,
                border: '2px solid #FFFFFF',
              }}
            />
          )}
        </div>

        <div
          style={{
            fontSize: isMobile ? '11px' : '12px',
            fontWeight: '900',
            color: '#1E293B',
            lineHeight: 1.2,
            marginBottom: '2px',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: isMobile ? '10px' : '11px',
            fontWeight: isActive ? '900' : '700',
            color: isActive ? accentColor : '#64748B',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
          }}
        >
          <span>{activeLabel || 'सभी'}</span>
          <ChevronDown
            size={12}
            style={{
              transform: isOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
              opacity: 0.7,
              flexShrink: 0,
            }}
          />
        </div>
      </div>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            [alignRight ? 'right' : 'left']: 0,
            minWidth: isMobile ? '260px' : '300px',
            maxWidth: '360px',
            background: 'white',
            borderRadius: '18px',
            boxShadow: '0 20px 40px -8px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(0,0,0,0.06)',
            padding: '12px',
            zIndex: 100,
            animation: 'fadeIn 0.18s ease-out',
          }}
        >
          {searchable && options.length > 5 && (
            <div style={{ position: 'relative', marginBottom: '8px' }}>
              <Search
                size={14}
                color="#94A3B8"
                style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 10px 7px 30px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '12px',
                  fontWeight: '600',
                  outline: 'none',
                  background: '#F8FAFC',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#94A3B8',
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          <div style={{ maxHeight: '240px', overflowY: 'auto', paddingRight: '2px' }}>
            {filteredOptions.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '12px', fontWeight: '700' }}>
                कोई विकल्प नहीं मिला
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isItemActive = selectedValue === opt.value;
                return (
                  <div
                    key={String(opt.value)}
                    onClick={() => {
                      onSelect(opt.value);
                      setOpenDropdownId(null);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isItemActive ? '#EFF6FF' : 'transparent',
                      color: isItemActive ? '#1D4ED8' : '#334155',
                      fontWeight: isItemActive ? '900' : '700',
                      fontSize: '12.5px',
                      marginBottom: '2px',
                      transition: 'background 0.12s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isItemActive) e.currentTarget.style.background = '#F8FAFC';
                    }}
                    onMouseLeave={(e) => {
                      if (!isItemActive) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      {opt.color && (
                        <div
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: opt.color,
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {opt.label}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      {opt.sublabel && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '800',
                            color: isItemActive ? '#2563EB' : '#94A3B8',
                            background: isItemActive ? 'rgba(37,99,235,0.1)' : '#F1F5F9',
                            padding: '1px 6px',
                            borderRadius: '6px',
                          }}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                      {isItemActive && <Check size={14} color="#2563EB" strokeWidth={3} />}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Helper styles ────────────────────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: '12px',
  border: '1px solid rgba(207, 214, 196, 0.6)',
  background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
  boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
  fontWeight: '700',
  fontSize: '13.5px',
  color: '#1E293B',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  fontSize: '12.5px',
  fontWeight: '900',
  color: '#334155',
  display: 'block',
  marginBottom: '6px',
};

const cardBase: React.CSSProperties = {
  background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
  padding: '16px',
  borderRadius: '20px',
  border: '1.5px solid rgba(255, 255, 255, 0.95)',
  boxShadow: '0 10px 22px -4px rgba(90, 75, 60, 0.08), inset 0 2px 2px #FFFFFF',
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('All'); // All, Today, ThisWeek, ThisMonth, Older
  const [statusFilter, setStatusFilter] = useState('All'); // All, Open, InProgress, Closed, Rejected
  const [villageFilter, setVillageFilter] = useState('All');
  const [boothFilter, setBoothFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Clay Filter Expand State
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  // Action / Remark Modal States
  const [actionModalIssue, setActionModalIssue] = useState<Issue | null>(null);
  const [actionStatus, setActionStatus] = useState('Closed');
  const [actionNoteText, setActionNoteText] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [selectedDetailIssue, setSelectedDetailIssue] = useState<Issue | null>(null);

  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);

  const { data: session } = useSession();
  const { effectiveRole, simulationPersona } = useView();

  const assemblyId = (simulationPersona as any)?.assemblyId || (session?.user as any)?.assemblyId || 13;
  const userRole = (simulationPersona as any)?.role || effectiveRole || (session?.user as any)?.role || 'CANDIDATE';
  const isCandidateOrAdmin = ['CANDIDATE', 'ELECTION_MANAGER', 'ADMIN', 'SUPERADMIN'].includes(userRole);
  const isWorker = !isCandidateOrAdmin || ['WORKER', 'PANNA_PRAMUKH', 'BOOTH_PRAMUKH'].includes(userRole);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    fetchIssues();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchIssues() {
    setLoading(true);
    try {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      if (isOffline) {
        const { openDB } = await import('@/components/offline/OfflineManager');
        const db = await openDB();
        const tx = db.transaction('issues', 'readonly');
        const req = tx.objectStore('issues').getAll();
        req.onsuccess = () => {
          const raw = (req.result || []) as Issue[];
          setIssues(raw.map((i) => ({ ...i, status: normalizeIssueStatus(i.status) })));
          setLoading(false);
        };
        req.onerror = () => setLoading(false);
        return;
      }
      const data = await getIssues(assemblyId).catch(async () => {
        const { openDB } = await import('@/components/offline/OfflineManager');
        const db = await openDB();
        const tx = db.transaction('issues', 'readonly');
        const req = tx.objectStore('issues').getAll();
        return new Promise<Issue[]>((r) => {
          req.onsuccess = () => r(req.result || []);
          req.onerror = () => r([]);
        });
      });
      const rawList = (data as Issue[]) || [];
      setIssues(rawList.map((i) => ({ ...i, status: normalizeIssueStatus(i.status) })));
    } catch (e) {
      console.error('Fetch issues error:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', file);
    try {
      const res = await fetch('/api/cloud/upload', {
        method: 'POST',
        body: formDataUpload,
      });
      const data = await res.json();
      if (data.success) {
        if (type === 'photo') {
          const current = formData.mediaUrls ? formData.mediaUrls.split(',') : [];
          setFormData({ ...formData, mediaUrls: [...current, data.url].join(',') });
        } else {
          setFormData({ ...formData, videoUrl: data.url });
        }
      }
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      boothNumber: formData.boothNumber ? parseInt(formData.boothNumber) : undefined,
      assemblyId,
    };
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (isOffline) {
      try {
        const { openDB } = await import('@/components/offline/OfflineManager');
        const db = await openDB();
        const localIssue = {
          ...payload,
          id: Date.now(),
          status: 'Open',
          createdAt: new Date().toISOString(),
        };
        const iTx = db.transaction('issues', 'readwrite');
        iTx.objectStore('issues').put(localIssue);
        const qTx = db.transaction('write_queue', 'readwrite');
        qTx.objectStore('write_queue').add({
          url: '/api/issues/create',
          method: 'POST',
          body: payload,
          createdAt: Date.now(),
        });
        alert('✅ समस्या स्थानीय रूप से दर्ज हो गई है! इंटरनेट जुड़ते ही सर्वर से सिंक हो जाएगी।');
        setShowAdd(false);
        setEditingId(null);
        setFormData(EMPTY_FORM);
        fetchIssues();
      } catch (err) {
        alert('ऑफलाइन दर्ज करने में त्रुटि आई');
      }
      return;
    }
    if (editingId) {
      await updateIssue(editingId, payload as any);
    } else {
      await createIssue(payload as any);
    }
    setShowAdd(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
    fetchIssues();
  };

  const handleEdit = (issue: Issue) => {
    setFormData({
      title: issue.title,
      description: issue.description || '',
      category: issue.category || 'Infrastructure',
      priority: issue.priority || 'Medium',
      boothNumber: issue.boothNumber ? issue.boothNumber.toString() : '',
      village: issue.village || '',
      area: issue.area || '',
      mediaUrls: issue.mediaUrls || '',
      videoUrl: issue.videoUrl || '',
      status: issue.status || 'Open',
    });
    setEditingId(issue.id);
    setShowAdd(true);
  };

  // Open the action / remark modal
  const handleOpenActionModal = (issue: Issue, targetStatus?: string) => {
    setActionModalIssue(issue);
    const currentDesc = issue.description || '';
    const hasAction = currentDesc.includes('\n\n📌 रिमार्क / कार्रवाई:\n');
    if (hasAction) {
      const parts = currentDesc.split('\n\n📌 रिमार्क / कार्रवाई:\n');
      setActionNoteText(parts[1] || '');
    } else if (currentDesc.includes('\n\n📌 कार्रवाई / समाधान:\n')) {
      const parts = currentDesc.split('\n\n📌 कार्रवाई / समाधान:\n');
      setActionNoteText(parts[1] || '');
    } else {
      setActionNoteText('');
    }

    if (targetStatus) {
      setActionStatus(targetStatus);
    } else {
      setActionStatus(
        issue.status === 'Open'
          ? 'InProgress'
          : issue.status === 'InProgress'
          ? 'Closed'
          : issue.status || 'Closed'
      );
    }
  };

  const handleSaveAction = async () => {
    if (!actionModalIssue) return;
    setSavingAction(true);
    try {
      const currentDesc = actionModalIssue.description || '';
      let baseDesc = currentDesc;
      if (baseDesc.includes('\n\n📌 रिमार्क / कार्रवाई:\n')) {
        baseDesc = baseDesc.split('\n\n📌 रिमार्क / कार्रवाई:\n')[0].trim();
      } else if (baseDesc.includes('\n\n📌 कार्रवाई / समाधान:\n')) {
        baseDesc = baseDesc.split('\n\n📌 कार्रवाई / समाधान:\n')[0].trim();
      }

      let finalDesc = baseDesc.trim();
      const reviewerName =
        (session?.user as any)?.name || (simulationPersona as any)?.name || 'कैंडिडेट/मैनेजर';

      if (actionNoteText.trim()) {
        const noteHeader = `\n\n📌 रिमार्क / कार्रवाई (${reviewerName}):\n${actionNoteText.trim()}`;
        finalDesc = finalDesc ? `${finalDesc}${noteHeader}` : noteHeader.trim();
      }

      await updateIssue(actionModalIssue.id, {
        status: actionStatus,
        description: finalDesc,
        updatedByName: reviewerName,
      } as any);

      // Update in local state
      setIssues((prev) =>
        prev.map((item) =>
          item.id === actionModalIssue.id
            ? {
                ...item,
                status: actionStatus,
                description: finalDesc,
                updatedByName: reviewerName,
              }
            : item
        )
      );
      setActionModalIssue(null);
    } catch (e) {
      console.error('Failed to update issue action:', e);
      alert('कार्रवाई विवरण सेव करने में त्रुटि आई');
    } finally {
      setSavingAction(false);
    }
  };

  // Quick suggestion chips for Remarks
  const quickRemarks = [
    'यह कार्य रेलवे विभाग का है, इसलिए विधानसभा क्षेत्र स्तर से नहीं हो सकता।',
    'यह कार्य PWD / राष्ट्रीय राजमार्ग प्राधिकरण का है, प्रस्ताव भेजा गया है।',
    'संबंधित विभाग के अधिकारियों को तत्काल निस्तारण हेतु निर्देशित किया गया।',
    'कार्य प्रगति पर है, ठेकेदार को समयबद्ध पूरा करने को कहा गया है।',
    'समस्या का पूर्ण समाधान करवा दिया गया है।',
  ];

  // ─── Filter Options Extraction ───────────────────────────────────────────────

  const uniqueVillages = useMemo(() => {
    const list = Array.from(new Set(issues.map((i) => i.village || i.area).filter(Boolean) as string[])).sort();
    return [
      { label: 'सभी गांव / वार्ड', value: 'All' },
      ...list.map((v) => ({
        label: v,
        value: v,
        sublabel: `${issues.filter((i) => (i.village || i.area) === v).length}`,
      })),
    ];
  }, [issues]);

  const uniqueBooths = useMemo(() => {
    const boothNums = Array.from(new Set(issues.map((i) => i.boothNumber).filter(Boolean) as number[])).sort(
      (a, b) => a - b
    );
    return [
      { label: 'सभी बूथ', value: 'All' },
      ...boothNums.map((b) => ({
        label: `बूथ नं. ${b}`,
        value: String(b),
        sublabel: `${issues.filter((i) => i.boothNumber === b).length}`,
      })),
    ];
  }, [issues]);

  const dateOptions = [
    { label: 'सभी समय (All Time)', value: 'All' },
    { label: 'आज (Today)', value: 'Today' },
    { label: 'इस हफ्ते (This Week - 7 दिन)', value: 'ThisWeek' },
    { label: 'इस महीने (This Month - 30 दिन)', value: 'ThisMonth' },
    { label: 'पुराने (Older - >30 दिन)', value: 'Older' },
  ];

  const statusOptions = [
    { label: 'सभी स्थितियां', value: 'All' },
    { label: 'लंबित (Open)', value: 'Open', color: '#DC2626' },
    { label: 'प्रक्रिया में (In Progress)', value: 'InProgress', color: '#D97706' },
    { label: 'हल हो गई (Closed)', value: 'Closed', color: '#16A34A' },
    { label: 'अस्वीकृत / नहीं हो सकता (Rejected)', value: 'Rejected', color: '#64748B' },
  ];

  const priorityOptions = [
    { label: 'सभी प्राथमिकताएं', value: 'All' },
    { label: 'अत्यंत गंभीर (Critical)', value: 'Critical', color: '#DC2626' },
    { label: 'उच्च (High)', value: 'High', color: '#EA580C' },
    { label: 'मध्यम (Medium)', value: 'Medium', color: '#D97706' },
    { label: 'सामान्य (Low)', value: 'Low', color: '#16A34A' },
  ];

  const categoryOptions = useMemo(() => {
    const list = Array.from(new Set(issues.map((i) => i.category).filter(Boolean) as string[])).sort();
    return [
      { label: 'सभी श्रेणियां', value: 'All' },
      ...list.map((c) => ({
        label: c,
        value: c,
        sublabel: `${issues.filter((i) => i.category === c).length}`,
      })),
    ];
  }, [issues]);

  // ─── Filter Logic ────────────────────────────────────────────────────────────

  const filteredIssues = useMemo(() => {
    const now = new Date();
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return issues.filter((issue) => {
      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matchTitle = issue.title?.toLowerCase().includes(q);
        const matchDesc = issue.description?.toLowerCase().includes(q);
        const matchVillage = issue.village?.toLowerCase().includes(q);
        const matchArea = issue.area?.toLowerCase().includes(q);
        const matchBooth = issue.boothNumber?.toString().includes(q);
        const matchReported = issue.reportedBy?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchVillage && !matchArea && !matchBooth && !matchReported) {
          return false;
        }
      }

      // Date / Timeline filter
      if (dateFilter !== 'All') {
        const issueDate = issue.createdAt ? new Date(issue.createdAt) : null;
        if (issueDate && !isNaN(issueDate.getTime())) {
          if (dateFilter === 'Today' && issueDate < todayMidnight) return false;
          if (dateFilter === 'ThisWeek' && issueDate < sevenDaysAgo) return false;
          if (dateFilter === 'ThisMonth' && issueDate < thirtyDaysAgo) return false;
          if (dateFilter === 'Older' && issueDate >= thirtyDaysAgo) return false;
        }
      }

      // Status filter
      if (statusFilter !== 'All') {
        if (normalizeIssueStatus(issue.status) !== statusFilter) return false;
      }

      // Village / Ward filter
      if (villageFilter !== 'All') {
        if (issue.village !== villageFilter && issue.area !== villageFilter) return false;
      }

      // Booth filter
      if (boothFilter !== 'All') {
        if (String(issue.boothNumber) !== boothFilter) return false;
      }

      // Priority filter
      if (priorityFilter !== 'All') {
        if (issue.priority !== priorityFilter) return false;
      }

      // Category filter
      if (categoryFilter !== 'All') {
        if (issue.category !== categoryFilter) return false;
      }

      return true;
    });
  }, [issues, searchTerm, dateFilter, statusFilter, villageFilter, boothFilter, priorityFilter, categoryFilter]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchTerm.trim()) count++;
    if (dateFilter !== 'All') count++;
    if (statusFilter !== 'All') count++;
    if (villageFilter !== 'All') count++;
    if (boothFilter !== 'All') count++;
    if (priorityFilter !== 'All') count++;
    if (categoryFilter !== 'All') count++;
    return count;
  }, [searchTerm, dateFilter, statusFilter, villageFilter, boothFilter, priorityFilter, categoryFilter]);

  const handleClearFilters = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSearchTerm('');
    setDateFilter('All');
    setStatusFilter('All');
    setVillageFilter('All');
    setBoothFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
  };

  const openCount = issues.filter((i) => normalizeIssueStatus(i.status) === 'Open').length;
  const inProgressCount = issues.filter((i) => normalizeIssueStatus(i.status) === 'InProgress').length;
  const closedCount = issues.filter((i) => normalizeIssueStatus(i.status) === 'Closed').length;
  const rejectedCount = issues.filter((i) => normalizeIssueStatus(i.status) === 'Rejected').length;

  const columns = [
    { name: 'लंबित / खुली हुई', status: 'Open', color: '#DC2626', bg: '#FEE2E2', border: '#FCA5A5' },
    { name: 'प्रक्रिया में', status: 'InProgress', color: '#D97706', bg: '#FEF3C7', border: '#FCD34D' },
    { name: 'हल हो गई', status: 'Closed', color: '#16A34A', bg: '#DCFCE7', border: '#86EFAC' },
    { name: 'अस्वीकृत / नहीं हो सकता', status: 'Rejected', color: '#64748B', bg: '#F1F5F9', border: '#CBD5E1' },
  ];

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', paddingBottom: '60px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: isMobile ? '22px' : '28px',
              fontWeight: 950,
              color: '#0F172A',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              letterSpacing: '-0.5px',
            }}
          >
            <div
              style={{
                width: isMobile ? '40px' : '48px',
                height: isMobile ? '40px' : '48px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 18px -3px rgba(220, 38, 38, 0.4)',
                flexShrink: 0,
              }}
            >
              <AlertCircle size={isMobile ? 22 : 26} color="white" />
            </div>
            क्षेत्रीय समस्याएं व शिकायत प्रबंधन
          </h1>
          <p style={{ color: '#64748B', fontWeight: 700, marginTop: '4px', fontSize: isMobile ? '12.5px' : '14px' }}>
            विधानसभा के सभी वार्ड व बूथों से आई समस्याओं का समाधान एवं विस्तृत रिमार्क ट्रैकिंग
          </p>
        </div>

        {/* New Issue button – visible to workers / managers */}
        {isWorker && (
          <button
            onClick={() => {
              setShowAdd(!showAdd);
              setEditingId(null);
              setFormData(EMPTY_FORM);
            }}
            style={{
              padding: '11px 22px',
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 900,
              fontSize: '13.5px',
              boxShadow: '0 6px 16px rgba(16, 185, 129, 0.35)',
            }}
          >
            <Plus size={18} />
            नई समस्या दर्ज करें
          </button>
        )}
      </div>

      {/* KPI Stats Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
          marginBottom: '22px',
        }}
      >
        {/* Total */}
        <div style={cardBase}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: '#EFF6FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 2px 4px rgba(37, 99, 235, 0.18)',
              flexShrink: 0,
            }}
          >
            <Layers size={22} color="#2563EB" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              कुल समस्याएं
            </div>
            <div style={{ fontSize: '24px', fontWeight: 950, color: '#0F172A', lineHeight: 1.1, marginTop: '2px' }}>
              {issues.length}
            </div>
          </div>
        </div>

        {/* Open */}
        <div style={cardBase}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: '#FEE2E2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 2px 4px rgba(220, 38, 38, 0.18)',
              flexShrink: 0,
            }}
          >
            <AlertCircle size={22} color="#DC2626" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              लंबित (Open)
            </div>
            <div style={{ fontSize: '24px', fontWeight: 950, color: '#DC2626', lineHeight: 1.1, marginTop: '2px' }}>
              {openCount}
            </div>
          </div>
        </div>

        {/* In Progress */}
        <div style={cardBase}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: '#FEF3C7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 2px 4px rgba(217, 119, 6, 0.18)',
              flexShrink: 0,
            }}
          >
            <Clock size={22} color="#D97706" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              प्रक्रिया में
            </div>
            <div style={{ fontSize: '24px', fontWeight: 950, color: '#D97706', lineHeight: 1.1, marginTop: '2px' }}>
              {inProgressCount}
            </div>
          </div>
        </div>

        {/* Closed */}
        <div style={cardBase}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: '#DCFCE7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 2px 4px rgba(22, 163, 74, 0.18)',
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={22} color="#16A34A" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              हल हो चुकी
            </div>
            <div style={{ fontSize: '24px', fontWeight: 950, color: '#16A34A', lineHeight: 1.1, marginTop: '2px' }}>
              {closedCount}
            </div>
          </div>
        </div>

        {/* Rejected / Cannot be done */}
        <div style={cardBase}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: '#F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 2px 4px rgba(100, 116, 139, 0.18)',
              flexShrink: 0,
            }}
          >
            <XCircle size={22} color="#64748B" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              अस्वीकृत / रेलवे आदि
            </div>
            <div style={{ fontSize: '24px', fontWeight: 950, color: '#64748B', lineHeight: 1.1, marginTop: '2px' }}>
              {rejectedCount}
            </div>
          </div>
        </div>
      </div>

      {/* 🎛️ ClayFilterCard Filter Bar (Voter Page Style) */}
      <div
        style={{
          background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
          padding: isMobile ? '14px 16px' : '18px 22px',
          borderRadius: '26px',
          border: '1.5px solid rgba(255, 255, 255, 0.95)',
          boxShadow:
            '0 18px 40px -6px rgba(70, 55, 40, 0.18), 0 4px 12px rgba(0, 0, 0, 0.04), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.15)',
          marginBottom: '24px',
        }}
      >
        {/* Search Input */}
        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <Search
            size={18}
            color="#64748B"
            style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            placeholder="समस्या का शीर्षक, वार्ड, गांव, बूथ, शिकायतकर्ता या रिमार्क से खोजें..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: isMobile ? '12px 38px 12px 44px' : '13px 44px 13px 44px',
              borderRadius: '14px',
              border: searchTerm ? '1.5px solid #2563EB' : '1.5px solid #E2E8F0',
              background: searchTerm ? '#EFF6FF' : '#F8FAFC',
              fontSize: isMobile ? '13px' : '14px',
              fontWeight: '600',
              color: '#0F172A',
              outline: 'none',
              boxShadow: searchTerm ? '0 0 0 3px rgba(37, 99, 235, 0.12)' : 'none',
              transition: 'all 0.2s',
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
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
                color: '#475569',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* 🎛️ Clickable Filter Bar (Click to Expand / Collapse) */}
        <div
          onClick={() => setIsFilterExpanded(!isFilterExpanded)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: isMobile ? '10px 14px' : '12px 18px',
            background: isFilterExpanded
              ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)'
              : 'linear-gradient(145deg, #FFFFFF 0%, #F6F4F0 100%)',
            borderRadius: '16px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: isFilterExpanded ? '1.5px solid #CBD5E1' : '1.5px solid rgba(255,255,255,0.9)',
            boxShadow: isFilterExpanded
              ? '0 6px 16px -2px rgba(90, 75, 60, 0.12), inset 0 2px 2px #FFFFFF'
              : '0 8px 18px -3px rgba(90, 75, 60, 0.1), inset 0 2px 2px #FFFFFF',
            marginBottom: isFilterExpanded ? '14px' : '0px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'inset 0 2px 4px rgba(37,99,235,0.2)',
              }}
            >
              <SlidersHorizontal size={16} color="#2563EB" />
            </div>
            <h3
              style={{
                fontSize: isMobile ? '14px' : '15px',
                fontWeight: '850',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#0F172A',
                margin: 0,
              }}
            >
              फ़िल्टर विकल्प
              {activeFilterCount > 0 && (
                <span
                  style={{
                    background: '#2563EB',
                    color: 'white',
                    padding: '2px 9px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: '800',
                    boxShadow: '0 2px 6px rgba(37,99,235,0.3)',
                  }}
                >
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
                  cursor: 'pointer',
                }}
              >
                <X size={12} /> साफ़ करें
              </button>
            )}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                background: 'white',
                borderRadius: '20px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                fontSize: '12px',
                fontWeight: '700',
                color: '#475569',
              }}
            >
              <span>{isFilterExpanded ? 'छिपाएं' : 'दिखाएं'}</span>
              {isFilterExpanded ? <ChevronUp size={15} color="#475569" /> : <ChevronDown size={15} color="#475569" />}
            </div>
          </div>
        </div>

        {/* 🎛️ Filter Content Section (Tactile 3D Clay Cards) */}
        {isFilterExpanded && (
          <div style={{ marginTop: '14px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: isMobile ? '10px' : '12px',
              }}
            >
              {/* 1. Date / Week Filter */}
              <ClayFilterCard
                id="date"
                title="दिनांक / अवधि"
                icon={<Calendar size={isMobile ? 18 : 20} color="#2563EB" />}
                dishBg="linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)"
                accentColor="#2563EB"
                accentBorder="#93C5FD"
                shadowColor="rgba(37, 99, 235, 0.25)"
                isActive={dateFilter !== 'All'}
                activeLabel={dateOptions.find((d) => d.value === dateFilter)?.label.split(' ')[0] || 'सभी'}
                options={dateOptions}
                selectedValue={dateFilter}
                onSelect={(val) => setDateFilter(val)}
                searchable={false}
                openDropdownId={openDropdownId}
                setOpenDropdownId={setOpenDropdownId}
                isMobile={isMobile}
              />

              {/* 2. Village / Ward Filter */}
              <ClayFilterCard
                id="village"
                title="गांव / वार्ड"
                icon={<MapPin size={isMobile ? 18 : 20} color="#0D9488" />}
                dishBg="linear-gradient(135deg, #F0FDFA 0%, #CCFBF1 100%)"
                accentColor="#0D9488"
                accentBorder="#5EEAD4"
                shadowColor="rgba(13, 148, 136, 0.25)"
                isActive={villageFilter !== 'All'}
                activeLabel={villageFilter !== 'All' ? villageFilter : 'सभी'}
                options={uniqueVillages}
                selectedValue={villageFilter}
                onSelect={(val) => setVillageFilter(val)}
                searchable={true}
                searchPlaceholder="गांव / वार्ड खोजें..."
                openDropdownId={openDropdownId}
                setOpenDropdownId={setOpenDropdownId}
                isMobile={isMobile}
              />

              {/* 3. Booth Filter */}
              <ClayFilterCard
                id="booth"
                title="बूथ संख्या"
                icon={<Building2 size={isMobile ? 18 : 20} color="#6366F1" />}
                dishBg="linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)"
                accentColor="#6366F1"
                accentBorder="#A5B4FC"
                shadowColor="rgba(99, 102, 241, 0.25)"
                isActive={boothFilter !== 'All'}
                activeLabel={boothFilter !== 'All' ? `बूथ ${boothFilter}` : 'सभी'}
                options={uniqueBooths}
                selectedValue={boothFilter}
                onSelect={(val) => setBoothFilter(val)}
                searchable={true}
                searchPlaceholder="बूथ नंबर खोजें..."
                openDropdownId={openDropdownId}
                setOpenDropdownId={setOpenDropdownId}
                isMobile={isMobile}
              />

              {/* 4. Status Filter */}
              <ClayFilterCard
                id="status"
                title="स्थिति (Status)"
                icon={<AlertCircle size={isMobile ? 18 : 20} color="#DC2626" />}
                dishBg="linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)"
                accentColor="#DC2626"
                accentBorder="#FCA5A5"
                shadowColor="rgba(220, 38, 38, 0.25)"
                isActive={statusFilter !== 'All'}
                activeLabel={statusOptions.find((s) => s.value === statusFilter)?.label.split(' ')[0] || 'सभी'}
                options={statusOptions}
                selectedValue={statusFilter}
                onSelect={(val) => setStatusFilter(val)}
                searchable={false}
                openDropdownId={openDropdownId}
                setOpenDropdownId={setOpenDropdownId}
                isMobile={isMobile}
              />

              {/* 5. Priority Filter */}
              <ClayFilterCard
                id="priority"
                title="प्राथमिकता"
                icon={<Clock size={isMobile ? 18 : 20} color="#EA580C" />}
                dishBg="linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)"
                accentColor="#EA580C"
                accentBorder="#FDBA74"
                shadowColor="rgba(234, 88, 12, 0.25)"
                isActive={priorityFilter !== 'All'}
                activeLabel={priorityOptions.find((p) => p.value === priorityFilter)?.label.split(' ')[0] || 'सभी'}
                options={priorityOptions}
                selectedValue={priorityFilter}
                onSelect={(val) => setPriorityFilter(val)}
                searchable={false}
                openDropdownId={openDropdownId}
                setOpenDropdownId={setOpenDropdownId}
                isMobile={isMobile}
              />

              {/* 6. Category Filter */}
              <ClayFilterCard
                id="category"
                title="समस्या श्रेणी"
                icon={<Layers size={isMobile ? 18 : 20} color="#8B5CF6" />}
                dishBg="linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)"
                accentColor="#8B5CF6"
                accentBorder="#C4B5FD"
                shadowColor="rgba(139, 92, 246, 0.25)"
                isActive={categoryFilter !== 'All'}
                activeLabel={categoryFilter !== 'All' ? categoryFilter : 'सभी'}
                options={categoryOptions}
                selectedValue={categoryFilter}
                onSelect={(val) => setCategoryFilter(val)}
                searchable={true}
                searchPlaceholder="श्रेणी खोजें..."
                openDropdownId={openDropdownId}
                setOpenDropdownId={setOpenDropdownId}
                alignRight={true}
                isMobile={isMobile}
              />
            </div>

            {/* Active Filter Chips Bar */}
            {activeFilterCount > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginTop: '14px',
                  padding: '10px 14px',
                  background: '#F8FAFC',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#64748B' }}>सक्रिय फ़िल्टर्स:</span>
                {searchTerm && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    खोज: "{searchTerm}" <X size={12} style={{ cursor: 'pointer' }} onClick={() => setSearchTerm('')} />
                  </span>
                )}
                {dateFilter !== 'All' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    अवधि: {dateOptions.find((d) => d.value === dateFilter)?.label}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setDateFilter('All')} />
                  </span>
                )}
                {villageFilter !== 'All' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#F0FDFA',
                      color: '#0D9488',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    गांव/वार्ड: {villageFilter}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setVillageFilter('All')} />
                  </span>
                )}
                {boothFilter !== 'All' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#EEF2FF',
                      color: '#4F46E5',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    बूथ: {boothFilter}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setBoothFilter('All')} />
                  </span>
                )}
                {statusFilter !== 'All' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#FEF2F2',
                      color: '#DC2626',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    स्थिति: {statusOptions.find((s) => s.value === statusFilter)?.label}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('All')} />
                  </span>
                )}
                {priorityFilter !== 'All' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#FFF7ED',
                      color: '#C2410C',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    प्राथमिकता: {priorityFilter}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setPriorityFilter('All')} />
                  </span>
                )}
                {categoryFilter !== 'All' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: '#F5F3FF',
                      color: '#7C3AED',
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    श्रेणी: {categoryFilter}
                    <X size={12} style={{ cursor: 'pointer' }} onClick={() => setCategoryFilter('All')} />
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Issue Modal */}
      {showAdd && (
        <div
          className="liquid-glass-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowAdd(false);
              setEditingId(null);
            }
          }}
        >
          <div className="liquid-glass-shell" style={{ width: '100%', maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="liquid-glass-modal" style={{ maxHeight: '90vh' }}>
              <div
                style={{
                  padding: '16px 22px',
                  borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                  boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      boxShadow: '0 4px 10px rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    <AlertCircle size={20} />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 950, color: '#1E293B', margin: 0 }}>
                    {editingId ? 'समस्या संपादित करें' : 'नई समस्या दर्ज करें'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdd(false);
                    setEditingId(null);
                  }}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid rgba(207, 214, 196, 0.6)',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#475569',
                    boxShadow: '0 2px 6px rgba(90, 75, 60, 0.1), inset 0 1px 1px #FFFFFF',
                  }}
                >
                  <X size={17} />
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>समस्या का शीर्षक *</label>
                  <input
                    type="text"
                    required
                    placeholder="जैसे: मुख्य मार्ग पर जलभराव..."
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>श्रेणी</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="सड़क व यातायात">सड़क व यातायात</option>
                      <option value="बिजली व स्ट्रीट लाइट">बिजली व स्ट्रीट लाइट</option>
                      <option value="पेयजल व सीवर">पेयजल व सीवर</option>
                      <option value="सफाई व कचरा">सफाई व कचरा</option>
                      <option value="स्वास्थ्य व अस्पताल">स्वास्थ्य व अस्पताल</option>
                      <option value="शिक्षा व स्कूल">शिक्षा व स्कूल</option>
                      <option value="कानून व्यवस्था">कानून व्यवस्था</option>
                      <option value="अन्य">अन्य</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>प्राथमिकता</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      style={inputStyle}
                    >
                      <option value="Low">सामान्य (Low)</option>
                      <option value="Medium">मध्यम (Medium)</option>
                      <option value="High">उच्च (High)</option>
                      <option value="Critical">अत्यंत गंभीर (Critical)</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>गांव / कस्बा</label>
                    <input
                      type="text"
                      placeholder="गांव का नाम"
                      value={formData.village}
                      onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>वार्ड / मोहल्ला</label>
                    <input
                      type="text"
                      placeholder="वार्ड या क्षेत्र"
                      value={formData.area}
                      onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>बूथ संख्या</label>
                    <input
                      type="number"
                      placeholder="जैसे: 42"
                      value={formData.boothNumber}
                      onChange={(e) => setFormData({ ...formData, boothNumber: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>विस्तृत विवरण</label>
                  <textarea
                    rows={3}
                    placeholder="समस्या का पूरा विवरण लिखें..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>

                {/* Media upload */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={labelStyle}>फ़ोटो अपलोड करें</label>
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'photo')} style={{ fontSize: '12px' }} />
                    {formData.mediaUrls && (
                      <div style={{ fontSize: '11px', color: '#10B981', marginTop: '4px', fontWeight: 700 }}>
                        ✅ {formData.mediaUrls.split(',').length} फ़ोटो संलग्न
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={labelStyle}>वीडियो अपलोड करें</label>
                    <input type="file" accept="video/*" onChange={(e) => handleFileUpload(e, 'video')} style={{ fontSize: '12px' }} />
                    {formData.videoUrl && (
                      <div style={{ fontSize: '11px', color: '#10B981', marginTop: '4px', fontWeight: 700 }}>
                        ✅ वीडियो संलग्न
                      </div>
                    )}
                  </div>
                </div>

                {uploading && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#D97706', fontSize: '13px', fontWeight: 700 }}>
                    <Loader2 size={16} className="animate-spin" /> अपलोड हो रहा है...
                  </div>
                )}

                <button
                  type="submit"
                  style={{
                    padding: '13px',
                    background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '14px',
                    cursor: 'pointer',
                    fontWeight: 900,
                    fontSize: '14px',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <Check size={18} />
                  {editingId ? 'अपडेट करें' : 'शिकायत दर्ज करें'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ⚡ Detailed Action & Remarks Modal for Candidate / Election Manager / Admin */}
      {actionModalIssue && (
        <div
          className="liquid-glass-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionModalIssue(null);
          }}
        >
          <div
            className="liquid-glass-shell"
            style={{ width: '100%', maxWidth: '580px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="liquid-glass-modal" style={{ maxHeight: '92vh' }}>
              {/* Header */}
              <div
                style={{
                  padding: '16px 22px',
                  borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                  boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      boxShadow: '0 4px 10px rgba(99, 102, 241, 0.3)',
                    }}
                  >
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '17px', fontWeight: 950, color: '#1E293B', margin: 0 }}>
                      स्थिति व विस्तृत रिमार्क दर्ज करें
                    </h3>
                    <p style={{ margin: 0, fontSize: '11.5px', color: '#64748B', fontWeight: 700 }}>
                      कैंडिडेट एवं इलेक्शन मैनेजर समीक्षा व कारण टिप्पणी
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActionModalIssue(null)}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid rgba(207, 214, 196, 0.6)',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#475569',
                    boxShadow: '0 2px 6px rgba(90, 75, 60, 0.1)',
                  }}
                >
                  <X size={17} />
                </button>
              </div>

              {/* Body */}
              <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
                {/* Issue Context Box */}
                <div
                  style={{
                    padding: '12px 14px',
                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                    borderRadius: '14px',
                    border: '1px solid rgba(207, 214, 196, 0.5)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748B' }}>समस्या संदर्भ:</span>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#2563EB' }}>
                      {[actionModalIssue.village, actionModalIssue.area ? `वार्ड/क्षेत्र: ${actionModalIssue.area}` : '', actionModalIssue.boothNumber ? `बूथ ${actionModalIssue.boothNumber}` : ''].filter(Boolean).join(' • ')}
                    </span>
                  </div>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#1E293B', lineHeight: 1.3 }}>
                    {actionModalIssue.title}
                  </div>
                </div>

                {/* Status Selector */}
                <div>
                  <label style={labelStyle}>
                    नई स्थिति निर्धारित करें *
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: '8px' }}>
                    {[
                      { value: 'Closed', label: 'हल हो गई', desc: 'समाधान संपन्न', color: '#16A34A', bg: '#DCFCE7', border: '#86EFAC' },
                      { value: 'InProgress', label: 'प्रक्रिया में', desc: 'अग्रसारित / चालू', color: '#D97706', bg: '#FEF3C7', border: '#FCD34D' },
                      { value: 'Rejected', label: 'नहीं हो सकता', desc: 'अस्वीकृत / रेलवे आदि', color: '#DC2626', bg: '#FEE2E2', border: '#FCA5A5' },
                      { value: 'Open', label: 'लंबित / खुली', desc: 'जांच बाकी', color: '#475569', bg: '#F1F5F9', border: '#CBD5E1' },
                    ].map((opt) => {
                      const isSelected = actionStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setActionStatus(opt.value)}
                          style={{
                            padding: '10px 8px',
                            borderRadius: '12px',
                            border: isSelected ? `2px solid ${opt.color}` : `1px solid ${opt.border}`,
                            background: isSelected ? opt.bg : '#FFFFFF',
                            color: isSelected ? opt.color : '#334155',
                            fontWeight: isSelected ? 900 : 700,
                            cursor: 'pointer',
                            textAlign: 'center',
                            boxShadow: isSelected ? `0 4px 10px rgba(0,0,0,0.06)` : 'none',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ fontSize: '12px' }}>{opt.label}</div>
                          <div style={{ fontSize: '9.5px', opacity: 0.8, marginTop: '2px' }}>{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Remarks & Reason Textarea */}
                <div>
                  <label style={labelStyle}>
                    विस्तृत जानकारी / रिमार्क / कारण लिखें *
                  </label>
                  <textarea
                    rows={4}
                    placeholder="यहाँ स्पष्ट रिमार्क लिखें (उदा. 'इसे नहीं किया जा सकता क्योंकि यह काम रेलवे का है' अथवा 'नगर निगम को पत्र प्रेषित किया गया')..."
                    value={actionNoteText}
                    onChange={(e) => setActionNoteText(e.target.value)}
                    style={{
                      ...inputStyle,
                      minHeight: '100px',
                      resize: 'vertical',
                      border: actionStatus === 'Rejected' ? '1.5px solid #FCA5A5' : inputStyle.border,
                    }}
                  />
                  {actionStatus === 'Rejected' && (
                    <div style={{ fontSize: '11.5px', color: '#DC2626', fontWeight: 800, marginTop: '4px' }}>
                      ⚠️ कृपया कारण अवश्य लिखें ताकि कार्यकर्ता और जनता को स्पष्टता रहे (उदा. रेलवे का काम, बजट अभाव, आदि)।
                    </div>
                  )}
                </div>

                {/* Save Button */}
                <button
                  type="button"
                  onClick={handleSaveAction}
                  disabled={savingAction}
                  style={{
                    padding: '13px',
                    background: savingAction
                      ? '#94A3B8'
                      : actionStatus === 'Closed'
                      ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                      : actionStatus === 'Rejected'
                      ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                      : 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '14px',
                    cursor: savingAction ? 'not-allowed' : 'pointer',
                    fontWeight: 900,
                    fontSize: '14px',
                    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    marginTop: '6px',
                  }}
                >
                  {savingAction ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      सेव हो रहा है...
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      स्थिति व रिमार्क सुरक्षित करें
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '60px 20px',
            gap: '12px',
            color: '#64748B',
            fontSize: '15px',
            fontWeight: 800,
          }}
        >
          <Loader2 size={24} className="animate-spin" />
          समस्याएं लोड हो रही हैं...
        </div>
      ) : filteredIssues.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '50px 20px',
            background: 'white',
            borderRadius: '24px',
            border: '2px dashed #CBD5E1',
          }}
        >
          <AlertCircle size={40} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#1E293B', margin: '0 0 6px' }}>
            कोई समस्या नहीं मिली
          </h3>
          <p style={{ color: '#64748B', fontSize: '13px', fontWeight: 700, margin: '0 0 16px' }}>
            चयनित फ़िल्टर्स के अनुसार कोई शिकायत उपलब्ध नहीं है।
          </p>
          {activeFilterCount > 0 && (
            <button
              onClick={() => handleClearFilters()}
              style={{
                padding: '8px 18px',
                borderRadius: '12px',
                border: 'none',
                background: '#2563EB',
                color: 'white',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              फ़िल्टर हटाएं
            </button>
          )}
        </div>
      ) : (
        /* Kanban Board - All 4 Columns Visible Side-by-Side */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, minmax(0, 1fr))',
            gap: isMobile ? '16px' : '12px',
            alignItems: 'start',
          }}
        >
          {columns.map((col) => {
            const colIssues = filteredIssues.filter((i) => normalizeIssueStatus(i.status) === col.status);
            return (
              <div
                key={col.status}
                style={{
                  background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                  borderRadius: '20px',
                  border: `2px solid ${col.border}`,
                  boxShadow: '0 8px 20px -4px rgba(90, 75, 60, 0.08), inset 0 2px 2px #FFFFFF',
                  overflow: 'hidden',
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    padding: '12px 14px',
                    background: col.bg,
                    borderBottom: `1.5px solid ${col.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div
                      style={{
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        background: col.color,
                      }}
                    />
                    <span style={{ fontWeight: 950, fontSize: '13px', color: col.color }}>
                      {col.name}
                    </span>
                  </div>
                  <span
                    style={{
                      background: 'rgba(255, 255, 255, 0.9)',
                      color: col.color,
                      padding: '2px 8px',
                      borderRadius: '10px',
                      fontSize: '11.5px',
                      fontWeight: 950,
                      boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                    }}
                  >
                    {colIssues.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px', minHeight: '100px' }}>
                  {colIssues.length === 0 ? (
                    <div
                      style={{
                        padding: '24px 10px',
                        textAlign: 'center',
                        color: '#94A3B8',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    >
                      इस कॉलम में कोई समस्या नहीं
                    </div>
                  ) : (
                    colIssues.map((issue) => (
                      <IssueCard
                        key={issue.id}
                        issue={issue}
                        isCandidateOrAdmin={isCandidateOrAdmin}
                        onEdit={handleEdit}
                        onOpenActionModal={handleOpenActionModal}
                        onOpenDetail={setSelectedDetailIssue}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Issue Detail Modal */}
      {selectedDetailIssue && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            animation: 'fadeIn 0.2s ease',
          }}
          onClick={() => setSelectedDetailIssue(null)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '24px',
              maxWidth: '560px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              border: '1.5px solid rgba(226, 232, 240, 0.8)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                background: 'linear-gradient(145deg, #F8FAFC 0%, #F1F5F9 100%)',
                borderRadius: '24px 24px 0 0',
              }}
            >
              <div style={{ flex: 1, paddingRight: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      background:
                        selectedDetailIssue.status === 'Closed'
                          ? '#DCFCE7'
                          : selectedDetailIssue.status === 'InProgress'
                          ? '#FEF3C7'
                          : selectedDetailIssue.status === 'Rejected'
                          ? '#FEE2E2'
                          : '#EFF6FF',
                      color:
                        selectedDetailIssue.status === 'Closed'
                          ? '#15803D'
                          : selectedDetailIssue.status === 'InProgress'
                          ? '#B45309'
                          : selectedDetailIssue.status === 'Rejected'
                          ? '#DC2626'
                          : '#2563EB',
                      padding: '3px 10px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 900,
                    }}
                  >
                    {selectedDetailIssue.status === 'Closed'
                      ? 'हल हो गई'
                      : selectedDetailIssue.status === 'InProgress'
                      ? 'प्रक्रिया में'
                      : selectedDetailIssue.status === 'Rejected'
                      ? 'अस्वीकृत'
                      : 'खुली हुई'}
                  </span>

                  <span
                    style={{
                      background: '#F1F5F9',
                      color: '#475569',
                      borderRadius: '8px',
                      padding: '3px 9px',
                      fontSize: '11px',
                      fontWeight: 800,
                    }}
                  >
                    {selectedDetailIssue.priority || 'Medium'} प्राथमिकता
                  </span>

                  {selectedDetailIssue.category && (
                    <span
                      style={{
                        background: '#EEF2FF',
                        color: '#4338CA',
                        borderRadius: '8px',
                        padding: '3px 9px',
                        fontSize: '11px',
                        fontWeight: 800,
                      }}
                    >
                      {selectedDetailIssue.category}
                    </span>
                  )}
                </div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 950, color: '#0F172A', lineHeight: 1.35 }}>
                  {selectedDetailIssue.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedDetailIssue(null)}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Location & Meta strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '10px',
                  background: '#F8FAFC',
                  padding: '12px 14px',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>स्थान / क्षेत्र</div>
                  <div style={{ fontSize: '13px', color: '#1E293B', fontWeight: 900, marginTop: '2px' }}>
                    {[selectedDetailIssue.village, selectedDetailIssue.area ? `वार्ड ${selectedDetailIssue.area}` : '', selectedDetailIssue.boothNumber ? `बूथ #${selectedDetailIssue.boothNumber}` : '']
                      .filter(Boolean)
                      .join(' • ') || 'उल्लेखित नहीं'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>शिकायतकर्ता</div>
                  <div style={{ fontSize: '13px', color: '#1E293B', fontWeight: 900, marginTop: '2px' }}>
                    {selectedDetailIssue.reportedBy || 'गुमनाम / कार्यकर्ता'}
                  </div>
                </div>

                {selectedDetailIssue.createdAt && (
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>दर्ज करने की तिथि</div>
                    <div style={{ fontSize: '13px', color: '#1E293B', fontWeight: 900, marginTop: '2px' }}>
                      {new Date(selectedDetailIssue.createdAt).toLocaleDateString('hi-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Full Description */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 900, color: '#475569', marginBottom: '6px' }}>
                  विवरण / समस्या का पूर्ण विवरण:
                </div>
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '14px',
                    fontSize: '13.5px',
                    color: '#1E293B',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                    minHeight: '80px',
                  }}
                >
                  {selectedDetailIssue.description || 'कोई अतिरिक्त विवरण दर्ज नहीं है।'}
                </div>
              </div>

              {/* Action Note / Remark */}
              {selectedDetailIssue.actionNote && (
                <div
                  style={{
                    background: '#F0FDF4',
                    border: '1.5px solid #86EFAC',
                    borderRadius: '14px',
                    padding: '12px 14px',
                  }}
                >
                  <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#166534', marginBottom: '4px' }}>
                    📌 कार्रवाई / रिमार्क नोट:
                  </div>
                  <div style={{ fontSize: '13px', color: '#14532D', fontWeight: 700, lineHeight: 1.5 }}>
                    {selectedDetailIssue.actionNote}
                  </div>
                </div>
              )}

              {/* Media Preview if available */}
              {selectedDetailIssue.mediaUrls && (
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 900, color: '#475569', marginBottom: '6px' }}>
                    संलग्न फोटो / दस्तावेज:
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {selectedDetailIssue.mediaUrls.split(',').map((url, i) => (
                      <a
                        key={i}
                        href={url.trim()}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: '11.5px',
                          color: '#2563EB',
                          fontWeight: 800,
                          padding: '6px 12px',
                          background: '#EFF6FF',
                          borderRadius: '8px',
                          border: '1px solid #BFDBFE',
                          textDecoration: 'none',
                        }}
                      >
                        दस्तावेज #{i + 1} देखें ↗
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div
              style={{
                padding: '14px 22px',
                borderTop: '1px solid #E2E8F0',
                background: '#FAF8F5',
                borderRadius: '0 0 24px 24px',
                display: 'flex',
                gap: '10px',
                justifyContent: 'flex-end',
              }}
            >
              <button
                onClick={() => {
                  const target = selectedDetailIssue;
                  setSelectedDetailIssue(null);
                  handleEdit(target);
                }}
                style={{
                  padding: '9px 14px',
                  borderRadius: '12px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#475569',
                  fontSize: '12.5px',
                  fontWeight: 850,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Edit2 size={14} /> संपादित करें
              </button>

              <button
                onClick={() => {
                  const target = selectedDetailIssue;
                  setSelectedDetailIssue(null);
                  handleOpenActionModal(target);
                }}
                style={{
                  padding: '9px 16px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                  color: 'white',
                  fontSize: '12.5px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)',
                }}
              >
                <MessageSquare size={14} /> स्थिति व रिमार्क अपडेट करें
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        .clay-tile-hover:hover {
          transform: translateY(-2px);
        }
      `}</style>
    </div>
  );
}

// ─── Issue Card Component (Compact & Modern) ───────────────────────────────────

interface IssueCardProps {
  issue: Issue;
  isCandidateOrAdmin: boolean;
  onEdit: (issue: Issue) => void;
  onOpenActionModal: (issue: Issue, targetStatus?: string) => void;
  onOpenDetail?: (issue: Issue) => void;
}

function IssueCard({ issue, isCandidateOrAdmin, onEdit, onOpenActionModal, onOpenDetail }: IssueCardProps) {
  const priorityColor: Record<string, string> = {
    Critical: '#DC2626',
    High: '#EA580C',
    Medium: '#D97706',
    Low: '#16A34A',
  };
  const priorityBg: Record<string, string> = {
    Critical: '#FEE2E2',
    High: '#FFEDD5',
    Medium: '#FEF3C7',
    Low: '#DCFCE7',
  };

  const pColor = priorityColor[issue.priority || 'Medium'] || '#D97706';
  const pBg = priorityBg[issue.priority || 'Medium'] || '#FEF3C7';

  // Parse Remarks / Action Note
  let baseDesc = issue.description || '';
  let remarkText = '';

  if (baseDesc.includes('\n\n📌 रिमार्क / कार्रवाई')) {
    const parts = baseDesc.split('\n\n📌 रिमार्क / कार्रवाई');
    baseDesc = parts[0];
    const rest = parts[1] || '';
    const colonIdx = rest.indexOf(':\n');
    remarkText = colonIdx !== -1 ? rest.slice(colonIdx + 2).trim() : rest.trim();
  } else if (baseDesc.includes('\n\n📌 कार्रवाई / समाधान:\n')) {
    const parts = baseDesc.split('\n\n📌 कार्रवाई / समाधान:\n');
    baseDesc = parts[0];
    remarkText = parts[1]?.trim() || '';
  }

  const isRejected = issue.status === 'Rejected';
  const isClosed = issue.status === 'Closed';
  const isInProgress = issue.status === 'InProgress';

  return (
    <div
      onClick={() => onOpenDetail?.(issue)}
      style={{
        background: '#FFFFFF',
        borderRadius: '14px',
        padding: '11px 12px',
        border: isRejected
          ? '1.5px solid #CBD5E1'
          : isClosed
          ? '1.5px solid #86EFAC'
          : isInProgress
          ? '1.5px solid #FCD34D'
          : '1.5px solid rgba(207, 214, 196, 0.55)',
        boxShadow: '0 3px 10px -2px rgba(90, 75, 60, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
      }}
      title="विवरण देखने के लिए क्लिक करें"
    >
      {/* Title & Priority */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
        <div
          style={{
            fontSize: '12.5px',
            fontWeight: 900,
            color: '#0F172A',
            lineHeight: 1.35,
            flex: 1,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {issue.title}
        </div>
        <span
          style={{
            background: pBg,
            color: pColor,
            borderRadius: '6px',
            padding: '1px 6px',
            fontSize: '9.5px',
            fontWeight: 900,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {issue.priority || 'Medium'}
        </span>
      </div>

      {/* Badges: Category & Date */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
        {issue.category && (
          <span
            style={{
              background: '#EFF6FF',
              color: '#2563EB',
              borderRadius: '6px',
              padding: '1px 6px',
              fontSize: '10px',
              fontWeight: 800,
            }}
          >
            {issue.category}
          </span>
        )}
        {issue.createdAt && (
          <span
            style={{
              color: '#64748B',
              fontSize: '10px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
            }}
          >
            <Clock size={10} />
            {new Date(issue.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' })}
          </span>
        )}
      </div>

      {/* Location (Village, Area, Booth) */}
      {(issue.village || issue.area || issue.boothNumber) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            color: '#475569',
            fontSize: '11px',
            fontWeight: 800,
            background: '#F8FAFC',
            padding: '4px 7px',
            borderRadius: '8px',
            border: '1px solid #E2E8F0',
          }}
        >
          <MapPin size={11} color="#64748B" style={{ flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {[issue.village, issue.area ? `वार्ड ${issue.area}` : '', issue.boothNumber ? `बूथ ${issue.boothNumber}` : '']
              .filter(Boolean)
              .join(' • ')}
          </span>
        </div>
      )}

      {/* 1-Line Truncated Description Preview */}
      {baseDesc && (
        <div
          style={{
            fontSize: '11px',
            color: '#64748B',
            fontWeight: 600,
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 1,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {baseDesc}
        </div>
      )}

      {/* Prominent Remarks Pill if present */}
      {remarkText && (
        <div
          style={{
            padding: '4px 8px',
            borderRadius: '8px',
            background: isRejected ? '#FEF2F2' : isClosed ? '#F0FDF4' : '#FFFBEB',
            border: isRejected ? '1px solid #FECACA' : isClosed ? '1px solid #BBF7D0' : '1px solid #FDE68A',
            fontSize: '10.5px',
            color: isRejected ? '#991B1B' : isClosed ? '#166534' : '#92400E',
            fontWeight: 800,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          📌 {isRejected ? 'अस्वीकृत' : isClosed ? 'हल नोट' : 'अपडेट'}: {remarkText}
        </div>
      )}

      {/* Action Buttons */}
      <div
        style={{
          display: 'flex',
          gap: '6px',
          marginTop: '2px',
          borderTop: '1px solid #F1F5F9',
          paddingTop: '6px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {isCandidateOrAdmin ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenActionModal(issue);
            }}
            style={{
              flex: 1,
              padding: '5px 8px',
              borderRadius: '8px',
              border: '1.2px solid #6366F1',
              background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
              color: '#4338CA',
              fontSize: '11px',
              fontWeight: 900,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <MessageSquare size={12} />
            अपडेट
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenActionModal(issue, issue.status === 'Open' ? 'InProgress' : 'Closed');
            }}
            style={{
              flex: 1,
              padding: '5px 8px',
              borderRadius: '8px',
              border: '1.2px solid #10B981',
              background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
              color: '#065F46',
              fontSize: '11px',
              fontWeight: 900,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <Check size={12} />
            {issue.status === 'Open' ? 'शुरू करें' : 'हल करें'}
          </button>
        )}

        {/* Edit Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit(issue);
          }}
          style={{
            padding: '5px 8px',
            borderRadius: '8px',
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            color: '#475569',
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title="संपादित करें"
        >
          <Edit2 size={11} />
        </button>
      </div>
    </div>
  );
}
