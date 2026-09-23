'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import { Calendar, Clock, CheckCircle2, Users, List, Plus, MapPin, Search, Filter, X, ChevronDown, AlertCircle, Edit2, Trash2, UserCheck } from 'lucide-react';
import { getEvents, createEvent, updateEvent, deleteEvent, recordEventAttendance } from '@/app/actions/events';
import { getWorkersInAssembly } from '@/app/actions/worker';

// ─── Ward Names ─────────────────────────────────────────────────────────────
const wardNames: string[] = [
  'वार्ड 1', 'वार्ड 2', 'वार्ड 3', 'वार्ड 4', 'वार्ड 5',
  'वार्ड 6', 'वार्ड 7', 'वार्ड 8', 'वार्ड 9', 'वार्ड 10',
];

// ─── Types ───────────────────────────────────────────────────────────────────
interface EventItem {
  id: number;
  title: string;
  type: string;
  status: string;
  date: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  village?: string;
  wardNo?: string;
  address?: string;
  responsibleName?: string;
  responsibleMobile?: string;
  responsibleWorkerId?: number;
  assignedWorkerIds?: string;
  expectedAttendance?: number;
  actualAttendance?: number;
  priority?: string;
  description?: string;
  notes?: string;
  assemblyId?: number;
  createdAt?: string;
}

interface EventStats {
  total: number;
  upcoming: number;
  completed: number;
  totalActualAttendance: number;
  totalExpectedAttendance: number;
}

interface FilterOption {
  label: string;
  value: string;
  color?: string;
  sublabel?: string;
}

// ─── ClayFilterCard ──────────────────────────────────────────────────────────
function ClayFilterCard({
  label,
  value,
  options,
  onChange,
  id,
  openDropdownId,
  setOpenDropdownId,
  accentColor = '#2563EB',
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (v: string) => void;
  id: string;
  openDropdownId: string | null;
  setOpenDropdownId: (id: string | null) => void;
  accentColor?: string;
}) {
  const isOpen = openDropdownId === id;
  const selectedOpt = options.find((o) => o.value === value) || options[0];

  return (
    <div style={{ position: 'relative', flex: 1, minWidth: '120px' }}>
      <button
        onClick={() => setOpenDropdownId(isOpen ? null : id)}
        style={{
          width: '100%',
          padding: '8px 12px',
          borderRadius: '12px',
          border: isOpen ? `1.5px solid ${accentColor}` : '1px solid rgba(207, 214, 196, 0.5)',
          background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
          boxShadow: isOpen
            ? `0 0 0 3px ${accentColor}22, 0 8px 20px -4px rgba(90, 75, 60, 0.08)`
            : '0 6px 14px -3px rgba(90, 75, 60, 0.06), inset 0 2px 2px #FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: 800,
          color: value !== 'ALL' ? accentColor : '#334155',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
          <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {label}:
          </span>
          {selectedOpt?.color && (
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: selectedOpt.color,
                flexShrink: 0,
              }}
            />
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selectedOpt?.label}
          </span>
        </div>
        <ChevronDown
          size={14}
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
            flexShrink: 0,
            color: '#64748B',
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
            border: `1.5px solid ${accentColor}33`,
            borderRadius: '14px',
            boxShadow: '0 20px 40px -8px rgba(90, 75, 60, 0.18), 0 8px 16px -4px rgba(90, 75, 60, 0.08)',
            zIndex: 50,
            overflow: 'hidden',
            maxHeight: '280px',
            overflowY: 'auto',
          }}
        >
          {options.map((opt, i) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={i}
                onClick={() => {
                  onChange(opt.value);
                  setOpenDropdownId(null);
                }}
                style={{
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  cursor: 'pointer',
                  background: isSelected ? `${accentColor}10` : 'transparent',
                  borderBottom: i < options.length - 1 ? '1px solid rgba(207, 214, 196, 0.3)' : 'none',
                  transition: 'background 0.1s ease',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = isSelected ? `${accentColor}18` : '#F8FAFC';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = isSelected ? `${accentColor}10` : 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                  {opt.color && (
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: opt.color,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {opt.label}
                  </span>
                  {opt.sublabel && (
                    <span style={{ fontSize: '10px', color: '#64748B', fontWeight: '500' }}>
                      ({opt.sublabel})
                    </span>
                  )}
                </div>
                {isSelected && (
                  <span style={{ fontSize: '13px', fontWeight: '900', color: accentColor }}>✓</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── EventsPage ───────────────────────────────────────────────────────────────
export default function EventsPage() {
  // State
  const [events, setEvents] = useState<EventItem[]>(() => {
    try {
      const cached = localStorage.getItem('va_events_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.events && Array.isArray(parsed.events)) return parsed.events;
      }
    } catch {}
    return [];
  });

  const [stats, setStats] = useState<EventStats | null>(() => {
    try {
      const cached = localStorage.getItem('va_events_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.stats) return parsed.stats;
      }
    } catch {}
    return null;
  });

  const [wardCounts, setWardCounts] = useState<Record<string, number>>(() => {
    try {
      const cached = localStorage.getItem('va_events_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.wardCounts) return parsed.wardCounts;
      }
    } catch {}
    return {};
  });

  const [assemblyWards, setAssemblyWards] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [villageFilter, setVillageFilter] = useState('ALL');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState<EventItem | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState<EventItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Auth
  const { data: session } = useSession();
  const { effectiveRole, simulationPersona } = useView();
  const userRole = (simulationPersona as any)?.role || effectiveRole || (session?.user as any)?.role || 'CANDIDATE';
  const canCreateEvent = ['CANDIDATE', 'ELECTION_MANAGER', 'ADMIN', 'SUPERADMIN'].includes(userRole);

  // Workers
  const [workers, setWorkers] = useState<any[]>([]);

  useEffect(() => {
    if (!showCreateModal) return;
    const fetchWorkers = async () => {
      const user = session?.user as any;
      const targetAssemblyId =
        user?.assemblyId ||
        (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_id')
          ? parseInt(localStorage.getItem('va_active_assembly_id')!)
          : 1);
      try {
        const w = await getWorkersInAssembly(targetAssemblyId);
        if (Array.isArray(w)) setWorkers(w);
      } catch (err) {
        console.error('Failed to load workers:', err);
      }
    };
    fetchWorkers();
  }, [session, showCreateModal]);

  // Create Form State
  const [form, setForm] = useState({
    title: '',
    type: 'Public_Meeting',
    date: new Date().toISOString().split('T')[0],
    startTime: '10:00',
    endTime: '12:00',
    village: '',
    wardNo: '',
    location: '',
    address: '',
    responsibleWorkerId: '',
    responsibleName: '',
    responsibleMobile: '',
    targetType: 'Ward',
    selectedWorkerIds: [] as number[],
    assignedWorkerIds: [] as number[],
    expectedAttendance: 100,
    priority: 'Medium',
    description: '',
    notes: '',
  });

  // Audience & Targeting States
  const [selectedWards, setSelectedWards] = useState<string[]>([]);
  const [wardSearchQuery, setWardSearchQuery] = useState('');
  const [responsibleSearchQuery, setResponsibleSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([
    'POLLING_STATION_INCHARGE',
    'BOOTH_MANAGER',
    'PANNA_PRAMUKH',
    'FIELD',
  ]);
  const [includeSocialMedia, setIncludeSocialMedia] = useState(true);

  // Helper to determine if worker belongs to any of the selected wards
  const isWorkerInWards = (w: any, wards: string[]) => {
    if (!wards || wards.length === 0) return false;
    const wardLowerSet = new Set(wards.map((v) => v.toLowerCase().trim()));

    if (
      w.wardNo &&
      (wardLowerSet.has(w.wardNo.toString().toLowerCase().trim()) ||
        wardLowerSet.has(`वार्ड ${w.wardNo}`.toLowerCase().trim()))
    )
      return true;

    if (w.village && wardLowerSet.has(w.village.toLowerCase().trim())) return true;

    if (
      w.booth?.wardNo &&
      (wardLowerSet.has(w.booth.wardNo.toString().toLowerCase().trim()) ||
        wardLowerSet.has(`वार्ड ${w.booth.wardNo}`.toLowerCase().trim()))
    )
      return true;

    if (w.booth?.area && wardLowerSet.has(w.booth.area.toLowerCase().trim())) return true;

    if (w.assignedVillages) {
      try {
        const parsed = JSON.parse(w.assignedVillages);
        if (Array.isArray(parsed) && parsed.some((v: string) => wardLowerSet.has(v.toLowerCase().trim()))) return true;
      } catch {}
    }

    for (const ward of wards) {
      const wl = ward.toLowerCase().trim();
      if (w.booth?.name && w.booth.name.toLowerCase().includes(wl)) return true;
      if (w.pollingStationName && w.pollingStationName.toLowerCase().includes(wl)) return true;
      if (w.village && w.village.toLowerCase().includes(wl)) return true;
    }

    return false;
  };

  // Unique list of all available wards and villages in this assembly
  const allAvailableWards = useMemo(() => {
    const set = new Set<string>();
    for (let i = 1; i <= 30; i++) {
      set.add(`वार्ड ${i}`);
    }
    assemblyWards.forEach((w) => {
      if (w && w !== 'अन्य / सामान्य') set.add(w.trim());
    });
    Object.keys(wardCounts).forEach((w) => {
      if (w && w !== 'अन्य / सामान्य') set.add(w.trim());
    });
    workers.forEach((w) => {
      if (w.wardNo) set.add(w.wardNo.toString().startsWith('वार्ड') ? w.wardNo.trim() : `वार्ड ${w.wardNo}`.trim());
      if (w.village) set.add(w.village.trim());
      if (w.booth?.wardNo) set.add(w.booth.wardNo.toString().startsWith('वार्ड') ? w.booth.wardNo.trim() : `वार्ड ${w.booth.wardNo}`.trim());
      if (w.booth?.area) set.add(w.booth.area.trim());
      if (w.assignedVillages) {
        try {
          const parsed = JSON.parse(w.assignedVillages);
          if (Array.isArray(parsed)) parsed.forEach((p: string) => set.add(p.trim()));
        } catch {}
      }
    });
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'hi'));
  }, [assemblyWards, wardCounts, workers]);

  // Computed total count of workers who will receive notification
  const computedTargetCount = useMemo(() => {
    const ids = new Set<number>();
    if (form.targetType === 'All') {
      workers.forEach((w) => ids.add(w.id));
    } else if (form.targetType === 'Ward') {
      workers.filter((w) => isWorkerInWards(w, selectedWards)).forEach((w) => ids.add(w.id));
    } else if (form.targetType === 'Role') {
      workers.filter((w) => selectedRoles.includes(w.type)).forEach((w) => ids.add(w.id));
    } else {
      form.selectedWorkerIds.forEach((id) => ids.add(id));
    }

    if (includeSocialMedia) {
      workers.filter((w) => w.type === 'SOCIAL_MEDIA').forEach((w) => ids.add(w.id));
    }
    return ids.size;
  }, [form.targetType, form.selectedWorkerIds, selectedWards, selectedRoles, includeSocialMedia, workers]);

  // Attendance Form State
  const [actualCount, setActualCount] = useState(0);
  const [attendanceNotes, setAttendanceNotes] = useState('');
  const [workerSearchQuery, setWorkerSearchQuery] = useState('');

  const toggleWorkerSelection = (id: number) => {
    setForm((prev) => ({
      ...prev,
      selectedWorkerIds: prev.selectedWorkerIds.includes(id)
        ? prev.selectedWorkerIds.filter((x) => x !== id)
        : [...prev.selectedWorkerIds, id],
    }));
  };

  // Mobile detection
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch events
  const fetchEvents = async () => {
    const user = session?.user as any;
    const targetAssemblyId =
      user?.assemblyId ||
      (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_id')
        ? parseInt(localStorage.getItem('va_active_assembly_id')!)
        : undefined);
    const cacheKey = `va_events_cache_${targetAssemblyId || 'default'}`;

    // ⚡ Instant Cache Hydration: Render in 0ms without waiting for network
    try {
      const cached = localStorage.getItem(cacheKey) || localStorage.getItem('va_events_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.events && Array.isArray(parsed.events)) {
          setEvents(parsed.events);
          setStats(parsed.stats || null);
          setWardCounts(parsed.wardCounts || {});
        }
      }
    } catch {}

    if (events.length === 0) {
      setLoading(true);
    }

    try {
      const data = await getEvents({
        search,
        type: typeFilter,
        status: statusFilter,
        village: villageFilter !== 'ALL' ? villageFilter : undefined,
        assemblyId: targetAssemblyId,
      });

      if (data?.events) {
        setEvents(data.events || []);
        setStats(data.stats || null);
        setWardCounts((data as any).wardCounts || {});
        if (Array.isArray((data as any).assemblyWards)) {
          setAssemblyWards((data as any).assemblyWards);
        }
        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({
              events: data.events || [],
              stats: data.stats || null,
              wardCounts: (data as any).wardCounts || {},
              assemblyWards: (data as any).assemblyWards || [],
            })
          );
        } catch {}
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [typeFilter, statusFilter, villageFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents();
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateEvent) {
      alert('इवेंट और सभाएं बनाने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।');
      return;
    }
    setSubmitting(true);
    try {
      let targetIds: number[] = [];
      let audienceSummary = '';

      if (form.targetType === 'All') {
        targetIds = workers.map((w) => w.id);
        audienceSummary = 'सभी कार्यकर्ता';
      } else if (form.targetType === 'Ward') {
        targetIds = workers.filter((w) => isWorkerInWards(w, selectedWards)).map((w) => w.id);
        audienceSummary = selectedWards.length > 0 ? `${selectedWards.join(', ')} के कार्यकर्ता` : 'वार्ड कार्यकर्ता';
      } else if (form.targetType === 'Role') {
        targetIds = workers.filter((w) => selectedRoles.includes(w.type)).map((w) => w.id);
        const roleNamesMap: Record<string, string> = {
          POLLING_STATION_INCHARGE: 'पोलिंग स्टेशन इंचार्ज',
          BOOTH_MANAGER: 'बूथ मैनेजर',
          PANNA_PRAMUKH: 'पन्ना प्रमुख',
          FIELD: 'ग्राउंड वर्कर',
        };
        audienceSummary = selectedRoles.map((r) => roleNamesMap[r] || r).join(', ');
      } else {
        targetIds = form.selectedWorkerIds;
        audienceSummary = `${form.selectedWorkerIds.length} विशिष्ट कार्यकर्ता`;
      }

      if (includeSocialMedia) {
        const smWorkerIds = workers.filter((w) => w.type === 'SOCIAL_MEDIA').map((w) => w.id);
        smWorkerIds.forEach((id) => {
          if (!targetIds.includes(id)) targetIds.push(id);
        });
        audienceSummary += ' + सोशल मीडिया टीम';
      }

      const activeAssemblyId = Number(
        (simulationPersona as any)?.assemblyId ||
        (session?.user as any)?.assemblyId ||
        (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_id')
          ? parseInt(localStorage.getItem('va_active_assembly_id')!)
          : 14)
      );

      const res = await createEvent({
        ...form,
        assemblyId: activeAssemblyId,
        responsibleWorkerId: form.responsibleWorkerId ? Number(form.responsibleWorkerId) : undefined,
        assignedWorkerIds: targetIds,
        expectedAttendance: Number(form.expectedAttendance) || 0,
        notes: audienceSummary + (form.notes ? `\n${form.notes}` : ''),
      } as any);

      if ((res as any).success) {
        setShowCreateModal(false);
        setForm({
          title: '',
          type: 'Public_Meeting',
          date: new Date().toISOString().split('T')[0],
          startTime: '10:00',
          endTime: '12:00',
          village: '',
          wardNo: '',
          location: '',
          address: '',
          responsibleWorkerId: '',
          responsibleName: '',
          responsibleMobile: '',
          targetType: 'Ward',
          selectedWorkerIds: [],
          assignedWorkerIds: [],
          expectedAttendance: 100,
          priority: 'Medium',
          description: '',
          notes: '',
        });
        setSelectedWards([]);
        setWardSearchQuery('');
        setResponsibleSearchQuery('');
        setWorkerSearchQuery('');
        setIncludeSocialMedia(true);
        fetchEvents();
      }
    } catch (err) {
      alert('इवेंट बनाने में त्रुटि हुई');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAttendanceModal) return;
    setSubmitting(true);
    try {
      const res = await recordEventAttendance(showAttendanceModal.id, {
        actualAttendance: Number(actualCount) || 0,
        notes: attendanceNotes,
      });
      if ((res as any).success) {
        setShowAttendanceModal(null);
        setActualCount(0);
        setAttendanceNotes('');
        fetchEvents();
      }
    } catch (err) {
      alert('उपस्थिति दर्ज करने में त्रुटि हुई');
    } finally {
      setSubmitting(false);
    }
  };

  // Labels
  const typeLabels: Record<string, { label: string; color: string; bg: string }> = {
    'Public_Meeting': { label: 'जनसभा / रैली', color: '#1D4ED8', bg: '#EFF6FF' },
    'Door_To_Door':  { label: 'डोर-टू-डोर ड्राइव', color: '#047857', bg: '#ECFDF5' },
    'Worker_Meeting': { label: 'कार्यकर्ता बैठक', color: '#7C3AED', bg: '#F5F3FF' },
    'Nukkad_Sabha':  { label: 'नुक्कड़ सभा', color: '#B45309', bg: '#FFFBEB' },
    'Training':      { label: 'प्रशिक्षण सत्र', color: '#0F766E', bg: '#F0FDFA' },
    'Other':         { label: 'अन्य गतिविधि', color: '#475569', bg: '#F8FAFC' },
  };

  const statusLabels: Record<string, { label: string; color: string; bg: string }> = {
    'Scheduled':  { label: 'तयशुदा (Scheduled)', color: '#2563EB', bg: '#DBEAFE' },
    'Upcoming':   { label: 'आगामी (Upcoming)', color: '#0284C7', bg: '#E0F2FE' },
    'Ongoing':    { label: 'प्रगति पर (Ongoing)', color: '#D97706', bg: '#FEF3C7' },
    'Completed':  { label: 'संपन्न (Completed)', color: '#16A34A', bg: '#DCFCE7' },
    'Cancelled':  { label: 'रद्द (Cancelled)', color: '#DC2626', bg: '#FEE2E2' },
    'Postponed':  { label: 'स्थगित (Postponed)', color: '#64748B', bg: '#F1F5F9' },
  };

  const wardOptions = useMemo<FilterOption[]>(() => {
    return [
      { label: 'सभी गांव / वार्ड', value: 'ALL' },
      ...wardNames.map((name) => ({
        label: name,
        value: name,
        sublabel: wardCounts[name] ? `${wardCounts[name]} इवेंट्स` : undefined,
      })),
    ];
  }, [wardCounts]);

  const typeOptions: FilterOption[] = [
    { label: 'सभी प्रकार', value: 'ALL' },
    { label: 'जनसभा / रैली', value: 'Public_Meeting', color: '#1D4ED8' },
    { label: 'डोर-टू-डोर ड्राइव', value: 'Door_To_Door', color: '#047857' },
    { label: 'कार्यकर्ता बैठक', value: 'Worker_Meeting', color: '#7C3AED' },
    { label: 'नुक्कड़ सभा', value: 'Nukkad_Sabha', color: '#B45309' },
    { label: 'प्रशिक्षण सत्र', value: 'Training', color: '#0F766E' },
    { label: 'अन्य गतिविधि', value: 'Other', color: '#475569' },
  ];

  const statusOptions: FilterOption[] = [
    { label: 'सभी स्टेटस', value: 'ALL' },
    { label: 'तयशुदा (Scheduled)', value: 'Scheduled', color: '#2563EB' },
    { label: 'आगामी (Upcoming)', value: 'Upcoming', color: '#0284C7' },
    { label: 'प्रगति पर (Ongoing)', value: 'Ongoing', color: '#D97706' },
    { label: 'संपन्न (Completed)', value: 'Completed', color: '#16A34A' },
    { label: 'रद्द (Cancelled)', value: 'Cancelled', color: '#DC2626' },
  ];

  const activeFiltersCount =
    (villageFilter !== 'ALL' ? 1 : 0) +
    (typeFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const resetFilters = () => {
    setVillageFilter('ALL');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
    setSearch('');
    setOpenDropdownId(null);
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div
      style={{ padding: isMobile ? '12px 8px 40px 8px' : '24px', maxWidth: '1200px', margin: '0 auto' }}
      onClick={() => openDropdownId && setOpenDropdownId(null)}
    >
      {/* ── Header ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: isMobile ? '20px' : '26px',
              fontWeight: 900,
              color: '#0F172A',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Calendar size={isMobile ? 22 : 28} color="#2563EB" />
            कैंपेन इवेंट्स व सभा प्रबंधन
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          {/* View mode toggle */}
          <div
            style={{
              background: '#F1F5F9',
              padding: '4px',
              borderRadius: '12px',
              display: 'flex',
            }}
          >
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                background: viewMode === 'list' ? 'white' : 'transparent',
                color: viewMode === 'list' ? '#2563EB' : '#64748B',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: viewMode === 'list' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
              }}
            >
              <List size={16} /> लिस्ट
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: 'none',
                background: viewMode === 'calendar' ? 'white' : 'transparent',
                color: viewMode === 'calendar' ? '#2563EB' : '#64748B',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: viewMode === 'calendar' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
              }}
            >
              <Calendar size={16} /> कैलेंडर
            </button>
          </div>

          {canCreateEvent && (
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                color: 'white',
                border: 'none',
                padding: '10px 16px',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
              }}
            >
              <Plus size={16} /> नया इवेंट जोड़ें
            </button>
          )}
        </div>
      </div>

      {/* ── Stats Grid ── */}
      {stats && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: isMobile ? '10px' : '16px',
            marginBottom: '20px',
          }}
        >
          {/* Total */}
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              padding: '16px 18px',
              borderRadius: '24px',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow:
                '0 18px 40px -8px rgba(70, 55, 40, 0.14), 0 6px 14px -3px rgba(70, 55, 40, 0.08), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(160, 145, 130, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: '#EFF6FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  'inset 0 2.5px 5px rgba(37, 99, 235, 0.18), inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                flexShrink: 0,
              }}
            >
              <Calendar size={22} color="#2563EB" />
            </div>
            <div>
              <div
                style={{
                  fontSize: '11px',
                  color: '#64748B',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                कुल इवेंट्स
              </div>
              <div
                style={{
                  fontSize: '24px',
                  fontWeight: 950,
                  color: '#0F172A',
                  lineHeight: 1.1,
                  marginTop: '2px',
                }}
              >
                {stats.total}
              </div>
            </div>
          </div>

          {/* Upcoming */}
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              padding: '16px 18px',
              borderRadius: '24px',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow:
                '0 18px 40px -8px rgba(70, 55, 40, 0.14), 0 6px 14px -3px rgba(70, 55, 40, 0.08), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(160, 145, 130, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: '#E0F2FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  'inset 0 2.5px 5px rgba(2, 132, 199, 0.18), inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                flexShrink: 0,
              }}
            >
              <Clock size={22} color="#0284C7" />
            </div>
            <div>
              <div
                style={{
                  fontSize: '11px',
                  color: '#64748B',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                आगामी कार्यक्रम
              </div>
              <div
                style={{
                  fontSize: '24px',
                  fontWeight: 950,
                  color: '#0284C7',
                  lineHeight: 1.1,
                  marginTop: '2px',
                }}
              >
                {stats.upcoming}
              </div>
            </div>
          </div>

          {/* Completed */}
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              padding: '16px 18px',
              borderRadius: '24px',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow:
                '0 18px 40px -8px rgba(70, 55, 40, 0.14), 0 6px 14px -3px rgba(70, 55, 40, 0.08), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(160, 145, 130, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: '#DCFCE7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  'inset 0 2.5px 5px rgba(22, 163, 74, 0.18), inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                flexShrink: 0,
              }}
            >
              <CheckCircle2 size={22} color="#16A34A" />
            </div>
            <div>
              <div
                style={{
                  fontSize: '11px',
                  color: '#64748B',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                संपन्न कार्यक्रम
              </div>
              <div
                style={{
                  fontSize: '24px',
                  fontWeight: 950,
                  color: '#16A34A',
                  lineHeight: 1.1,
                  marginTop: '2px',
                }}
              >
                {stats.completed}
              </div>
            </div>
          </div>

          {/* Attendance */}
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              padding: '16px 18px',
              borderRadius: '24px',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow:
                '0 18px 40px -8px rgba(70, 55, 40, 0.14), 0 6px 14px -3px rgba(70, 55, 40, 0.08), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(160, 145, 130, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: '#F5F3FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  'inset 0 2.5px 5px rgba(124, 58, 237, 0.18), inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                flexShrink: 0,
              }}
            >
              <Users size={22} color="#7C3AED" />
            </div>
            <div>
              <div
                style={{
                  fontSize: '11px',
                  color: '#64748B',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                उपस्थिति (वास्तविक / लक्षित)
              </div>
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 950,
                  color: '#7C3AED',
                  lineHeight: 1.1,
                  marginTop: '2px',
                }}
              >
                {stats.totalActualAttendance}{' '}
                <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 700 }}>
                  / {stats.totalExpectedAttendance}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Ward / Village Summary ── */}
      {Object.keys(wardCounts).length > 0 && (
        <div
          style={{
            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
            padding: '14px 18px',
            borderRadius: '20px',
            border: '1.5px solid rgba(207, 214, 196, 0.45)',
            marginBottom: '20px',
            boxShadow: '0 8px 20px -4px rgba(90, 75, 60, 0.08), inset 0 2px 2px #FFFFFF',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                fontWeight: 900,
                color: '#1E293B',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              🏘️ गांव / वार्ड-वार कार्यक्रम सारांश
            </span>
            <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>
              {Object.keys(wardCounts).length} वार्डों में सक्रियता
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            <button
              onClick={() => setVillageFilter('ALL')}
              style={{
                padding: '6px 14px',
                borderRadius: '12px',
                border:
                  villageFilter === 'ALL'
                    ? '1.5px solid #2563EB'
                    : '1px solid rgba(207, 214, 196, 0.5)',
                background:
                  villageFilter === 'ALL'
                    ? 'linear-gradient(145deg, #2563EB 0%, #1D4ED8 100%)'
                    : '#FFFFFF',
                color: villageFilter === 'ALL' ? '#FFFFFF' : '#334155',
                fontSize: '12px',
                fontWeight: 800,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                boxShadow:
                  villageFilter === 'ALL'
                    ? '0 4px 10px rgba(37, 99, 235, 0.35)'
                    : '0 2px 4px rgba(90, 75, 60, 0.04)',
                transition: 'all 0.15s ease',
              }}
            >
              सभी वार्ड ({events.length})
            </button>

            {Object.entries(wardCounts)
              .sort((a, b) => b[1] - a[1])
              .map(([wName, count]) => {
                const isSel = villageFilter === wName;
                return (
                  <button
                    key={wName}
                    onClick={() => setVillageFilter(isSel ? 'ALL' : wName)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '12px',
                      border: isSel ? '1.5px solid #2563EB' : '1px solid rgba(207, 214, 196, 0.5)',
                      background: isSel
                        ? 'linear-gradient(145deg, #2563EB 0%, #1D4ED8 100%)'
                        : '#FFFFFF',
                      color: isSel ? '#FFFFFF' : '#334155',
                      fontSize: '12px',
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: isSel
                        ? '0 4px 10px rgba(37, 99, 235, 0.35)'
                        : '0 2px 4px rgba(90, 75, 60, 0.04)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {wName}
                    <span
                      style={{
                        background: isSel ? 'rgba(255,255,255,0.25)' : '#EFF6FF',
                        color: isSel ? '#FFFFFF' : '#2563EB',
                        borderRadius: '8px',
                        padding: '1px 6px',
                        fontSize: '11px',
                        fontWeight: 900,
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* ── Filters Row ── */}
      <div
        style={{
          background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
          padding: '14px 16px',
          borderRadius: '20px',
          border: '1.5px solid rgba(207, 214, 196, 0.45)',
          marginBottom: '20px',
          boxShadow: '0 8px 20px -4px rgba(90, 75, 60, 0.08), inset 0 2px 2px #FFFFFF',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ flex: 2, minWidth: '160px', position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="इवेंट खोजें..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                borderRadius: '12px',
                border: '1px solid rgba(207, 214, 196, 0.5)',
                background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                fontSize: '13px',
                fontWeight: 600,
                color: '#334155',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Type filter */}
          <ClayFilterCard
            id="type"
            label="प्रकार"
            value={typeFilter}
            options={typeOptions}
            onChange={setTypeFilter}
            openDropdownId={openDropdownId}
            setOpenDropdownId={setOpenDropdownId}
            accentColor="#2563EB"
          />

          {/* Status filter */}
          <ClayFilterCard
            id="status"
            label="स्टेटस"
            value={statusFilter}
            options={statusOptions}
            onChange={setStatusFilter}
            openDropdownId={openDropdownId}
            setOpenDropdownId={setOpenDropdownId}
            accentColor="#D97706"
          />

          {/* Village filter */}
          <ClayFilterCard
            id="village"
            label="गांव/वार्ड"
            value={villageFilter}
            options={wardOptions}
            onChange={setVillageFilter}
            openDropdownId={openDropdownId}
            setOpenDropdownId={setOpenDropdownId}
            accentColor="#047857"
          />

          {/* Search button */}
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
              color: 'white',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)',
            }}
          >
            <Search size={14} /> खोजें
          </button>

          {/* Reset filters */}
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              style={{
                padding: '8px 14px',
                borderRadius: '12px',
                border: '1.5px solid #DC2626',
                background: 'white',
                color: '#DC2626',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <X size={14} /> रीसेट ({activeFiltersCount})
            </button>
          )}
        </form>
      </div>

      {/* ── Events List / Calendar ── */}
      {viewMode === 'list' ? (
        <div>
          {/* Loading */}
          {loading && events.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94A3B8' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  border: '3px solid #E2E8F0',
                  borderTopColor: '#2563EB',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                  margin: '0 auto 16px',
                }}
              />
              <p style={{ fontSize: '14px', fontWeight: 700 }}>इवेंट्स लोड हो रहे हैं...</p>
            </div>
          )}

          {/* Empty state */}
          {!loading && events.length === 0 && (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 20px',
                background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                borderRadius: '24px',
                border: '1.5px solid rgba(207, 214, 196, 0.45)',
                boxShadow: '0 8px 20px -4px rgba(90, 75, 60, 0.08)',
              }}
            >
              <Calendar size={48} color="#CBD5E1" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#334155', marginBottom: '8px' }}>
                कोई इवेंट नहीं मिला
              </h3>
              <p style={{ fontSize: '14px', color: '#94A3B8', marginBottom: '20px' }}>
                {activeFiltersCount > 0
                  ? 'फ़िल्टर हटाएं या नया इवेंट बनाएं।'
                  : 'अभी तक कोई कैंपेन इवेंट नहीं है।'}
              </p>
              {canCreateEvent && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  style={{
                    background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '14px',
                    fontWeight: 800,
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                  }}
                >
                  <Plus size={18} /> पहला इवेंट बनाएं
                </button>
              )}
            </div>
          )}

          {/* Event cards */}
          {events.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {events.map((event) => {
                const typeInfo = typeLabels[event.type] || typeLabels['Other'];
                const statusInfo = statusLabels[event.status] || { label: event.status, color: '#475569', bg: '#F8FAFC' };
                const dateObj = event.date ? new Date(event.date) : null;
                const dateStr = dateObj
                  ? dateObj.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                  : '';

                return (
                  <div
                    key={event.id}
                    style={{
                      background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                      borderRadius: '20px',
                      border: '1.5px solid rgba(207, 214, 196, 0.45)',
                      boxShadow: '0 8px 20px -4px rgba(90, 75, 60, 0.08), inset 0 2px 2px #FFFFFF',
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                    onClick={() => setShowDetailsModal(event)}
                  >
                    {/* Top accent bar */}
                    <div style={{ height: '4px', background: typeInfo.color }} />

                    <div style={{ padding: '16px 18px' }}>
                      {/* Row 1: Title + badges */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '10px',
                          marginBottom: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <h3
                          style={{
                            fontSize: '15px',
                            fontWeight: 900,
                            color: '#0F172A',
                            flex: 1,
                            lineHeight: 1.3,
                          }}
                        >
                          {event.title}
                        </h3>

                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {/* Type badge */}
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              color: typeInfo.color,
                              background: typeInfo.bg,
                              padding: '3px 10px',
                              borderRadius: '20px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {typeInfo.label}
                          </span>
                          {/* Status badge */}
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              color: statusInfo.color,
                              background: statusInfo.bg,
                              padding: '3px 10px',
                              borderRadius: '20px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {statusInfo.label}
                          </span>
                          {/* Priority badge */}
                          {event.priority && event.priority !== 'Medium' && (
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 800,
                                color: event.priority === 'High' ? '#DC2626' : '#64748B',
                                background: event.priority === 'High' ? '#FEE2E2' : '#F1F5F9',
                                padding: '3px 10px',
                                borderRadius: '20px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {event.priority === 'High' ? '🔴 उच्च' : '⚪ सामान्य'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Row 2: Date, time, location */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '16px',
                          flexWrap: 'wrap',
                          fontSize: '12px',
                          color: '#475569',
                          fontWeight: 700,
                          marginBottom: '10px',
                        }}
                      >
                        {dateStr && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Calendar size={13} color="#2563EB" /> {dateStr}
                          </span>
                        )}
                        {(event.startTime || event.endTime) && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} color="#0284C7" />
                            {event.startTime}
                            {event.endTime ? ` – ${event.endTime}` : ''}
                          </span>
                        )}
                        {(event.location || event.village) && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin size={13} color="#047857" />
                            {event.location || event.village}
                          </span>
                        )}
                        {event.responsibleName && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              background: '#F5F3FF',
                              color: '#6D28D9',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              border: '1px solid #DDD6FE',
                            }}
                          >
                            <Users size={12} color="#7C3AED" />
                            <span>जिम्मेदार: {event.responsibleName}{event.responsibleMobile ? ` (${event.responsibleMobile})` : ''}</span>
                          </span>
                        )}
                        {event.notes && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              background: '#EFF6FF',
                              color: '#1D4ED8',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              border: '1px solid #BFDBFE',
                            }}
                          >
                            <span>📢</span>
                            <span>{event.notes.split('\n')[0].replace(/^📢\s*/, '')}</span>
                          </span>
                        )}
                      </div>

                      {/* Row 3: Attendance progress */}
                      {(event.expectedAttendance || 0) > 0 && (
                        <div style={{ marginBottom: '10px' }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '11px',
                              fontWeight: 800,
                              color: '#64748B',
                              marginBottom: '4px',
                            }}
                          >
                            <span>उपस्थिति</span>
                            <span>
                              {event.actualAttendance ?? 0} / {event.expectedAttendance} लोग
                              {event.actualAttendance
                                ? ` (${Math.round(((event.actualAttendance ?? 0) / (event.expectedAttendance ?? 1)) * 100)}%)`
                                : ''}
                            </span>
                          </div>
                          <div
                            style={{
                              height: '6px',
                              background: '#F1F5F9',
                              borderRadius: '10px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                height: '100%',
                                width: `${Math.min(
                                  100,
                                  Math.round(
                                    ((event.actualAttendance ?? 0) / (event.expectedAttendance ?? 1)) * 100
                                  )
                                )}%`,
                                background:
                                  (event.actualAttendance ?? 0) >= (event.expectedAttendance ?? 0)
                                    ? 'linear-gradient(90deg, #16A34A, #15803D)'
                                    : 'linear-gradient(90deg, #2563EB, #1D4ED8)',
                                borderRadius: '10px',
                                transition: 'width 0.4s ease',
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Row 4: Action buttons */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          justifyContent: 'flex-end',
                          flexWrap: 'wrap',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {canCreateEvent && event.status !== 'Completed' && event.status !== 'Cancelled' && (
                          <button
                            onClick={() => {
                              setShowAttendanceModal(event);
                              setActualCount(event.actualAttendance ?? 0);
                              setAttendanceNotes('');
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '10px',
                              border: '1px solid rgba(22, 163, 74, 0.3)',
                              background: '#F0FDF4',
                              color: '#16A34A',
                              fontSize: '12px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <UserCheck size={13} /> उपस्थिति दर्ज करें
                          </button>
                        )}
                        <button
                          onClick={() => setShowDetailsModal(event)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '10px',
                            border: '1px solid rgba(37, 99, 235, 0.3)',
                            background: '#EFF6FF',
                            color: '#2563EB',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <AlertCircle size={13} /> विवरण
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Calendar View */
        <div
          style={{
            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
            borderRadius: '24px',
            border: '1.5px solid rgba(207, 214, 196, 0.45)',
            padding: '20px',
            boxShadow: '0 8px 20px -4px rgba(90, 75, 60, 0.08), inset 0 2px 2px #FFFFFF',
            minHeight: '400px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ textAlign: 'center', color: '#94A3B8' }}>
            <Calendar size={48} style={{ margin: '0 auto 16px' }} />
            <p style={{ fontSize: '15px', fontWeight: 700 }}>कैलेंडर व्यू जल्द आ रहा है</p>
            <p style={{ fontSize: '13px', marginTop: '6px' }}>फिलहाल लिस्ट व्यू उपयोग करें।</p>
          </div>
        </div>
      )}

      {/* ── Create Event Modal ── */}
      {showCreateModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            zIndex: 1000,
            display: 'flex',
            alignItems: isMobile ? 'flex-end' : 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)',
            padding: isMobile ? 0 : '20px',
          }}
          onClick={() => setShowCreateModal(false)}
        >
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              borderRadius: isMobile ? '24px 24px 0 0' : '24px',
              width: isMobile ? '100%' : '660px',
              maxHeight: isMobile ? '92vh' : '88vh',
              overflow: 'hidden', // 🌟 KEY: Outer container clips perfectly to border-radius, eliminating corner scrollbar clipping!
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 60px -12px rgba(15, 23, 42, 0.25)',
              margin: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header: Fixed at top */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '18px 24px',
                borderBottom: '1px solid #E2E8F0',
                background: '#FFFFFF',
                flexShrink: 0,
              }}
            >
              <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📅</span> नया इवेंट व सभा बनाएं
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body: Scrollable, cleanly contained inside */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: isMobile ? '18px' : '24px',
              }}
            >
              <form onSubmit={handleCreateEvent}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Title */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      इवेंट शीर्षक *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="जैसे: वार्ड 5 में जनसभा"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        fontSize: '14px',
                        fontWeight: 700,
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Type + Priority */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        प्रकार
                      </label>
                      <select
                        value={form.type}
                        onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '1.5px solid #E2E8F0',
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                          background: 'white',
                          cursor: 'pointer',
                          boxSizing: 'border-box',
                        }}
                      >
                        <option value="Public_Meeting">जनसभा / रैली</option>
                        <option value="Door_To_Door">डोर-टू-डोर ड्राइव</option>
                        <option value="Worker_Meeting">कार्यकर्ता बैठक</option>
                        <option value="Nukkad_Sabha">नुक्कड़ सभा</option>
                        <option value="Training">प्रशिक्षण सत्र</option>
                        <option value="Other">अन्य गतिविधि</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        प्राथमिकता
                      </label>
                      <select
                        value={form.priority}
                        onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '1.5px solid #E2E8F0',
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                          background: 'white',
                          cursor: 'pointer',
                          boxSizing: 'border-box',
                        }}
                      >
                        <option value="High">🔴 उच्च</option>
                        <option value="Medium">🟡 मध्यम</option>
                        <option value="Low">🟢 सामान्य</option>
                      </select>
                    </div>
                  </div>

                  {/* Date */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      तारीख *
                    </label>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        fontSize: '13px',
                        fontWeight: 700,
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Start + End Time */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        शुरुआत का समय
                      </label>
                      <input
                        type="time"
                        value={form.startTime}
                        onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '1.5px solid #E2E8F0',
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        समाप्ति का समय
                      </label>
                      <input
                        type="time"
                        value={form.endTime}
                        onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '1.5px solid #E2E8F0',
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      स्थान का नाम
                    </label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                      placeholder="जैसे: राम मंदिर मैदान"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        fontSize: '13px',
                        fontWeight: 700,
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Village + WardNo */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        गांव / मोहल्ला
                      </label>
                      <input
                        type="text"
                        value={form.village}
                        onChange={(e) => setForm((p) => ({ ...p, village: e.target.value }))}
                        placeholder="गांव का नाम"
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '1.5px solid #E2E8F0',
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                        वार्ड नंबर
                      </label>
                      <input
                        type="text"
                        value={form.wardNo}
                        onChange={(e) => setForm((p) => ({ ...p, wardNo: e.target.value }))}
                        placeholder="जैसे: 5"
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '1.5px solid #E2E8F0',
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      पूरा पता
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                      placeholder="पूरा पता"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        fontSize: '13px',
                        fontWeight: 700,
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* ── Searchable Responsible Person Picker (जिम्मेदार व्यक्ति का चयन) ── */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      जिम्मेदार व्यक्ति का चयन (इवेंट प्रभारी)
                    </label>

                    {form.responsibleName ? (
                      /* Selected responsible person card */
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          background: '#F5F3FF',
                          border: '1.5px solid #DDD6FE',
                          borderRadius: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              background: '#EDE9FE',
                              color: '#7C3AED',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 900,
                              fontSize: '15px',
                            }}
                          >
                            👤
                          </div>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: 900, color: '#4C1D95' }}>
                              {form.responsibleName}
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#6D28D9' }}>
                              📞 {form.responsibleMobile || 'मोबाइल नंबर नहीं है'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setForm((p) => ({
                              ...p,
                              responsibleWorkerId: '',
                              responsibleName: '',
                              responsibleMobile: '',
                            }));
                            setResponsibleSearchQuery('');
                          }}
                          style={{
                            background: '#FEE2E2',
                            color: '#DC2626',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          ✕ बदलें
                        </button>
                      </div>
                    ) : (
                      /* Search input: ONLY shows results when user types */
                      <div>
                        <div style={{ position: 'relative' }}>
                          <input
                            type="text"
                            value={responsibleSearchQuery}
                            onChange={(e) => setResponsibleSearchQuery(e.target.value)}
                            placeholder="🔍 जिम्मेदार कार्यकर्ता खोजें (नाम या मोबाइल लिखें)..."
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: '12px',
                              border: '1.5px solid #E2E8F0',
                              fontSize: '13px',
                              fontWeight: 700,
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                          {responsibleSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setResponsibleSearchQuery('')}
                              style={{
                                position: 'absolute',
                                right: '10px',
                                top: '10px',
                                background: 'none',
                                border: 'none',
                                color: '#94A3B8',
                                cursor: 'pointer',
                                fontWeight: 800,
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {/* Search Results or Search Hint */}
                        {(() => {
                          const query = responsibleSearchQuery.trim().toLowerCase();
                          if (!query) {
                            return (
                              <div
                                style={{
                                  marginTop: '6px',
                                  padding: '10px 12px',
                                  textAlign: 'center',
                                  color: '#64748B',
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  background: '#F8FAFC',
                                  borderRadius: '8px',
                                  border: '1px dashed #CBD5E1',
                                }}
                              >
                                💡 कार्यकर्ता का नाम या मोबाइल नंबर लिखकर सर्च करें (पूरी लिस्ट लोड नहीं होगी)
                              </div>
                            );
                          }

                          const matches = workers
                            .filter(
                              (w) =>
                                w.name?.toLowerCase().includes(query) ||
                                w.mobile?.includes(query) ||
                                w.type?.toLowerCase().includes(query)
                            )
                            .slice(0, 25);

                          if (matches.length === 0) {
                            return (
                              <div
                                style={{
                                  marginTop: '6px',
                                  padding: '10px 12px',
                                  textAlign: 'center',
                                  color: '#94A3B8',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  background: '#F8FAFC',
                                  borderRadius: '8px',
                                }}
                              >
                                "{responsibleSearchQuery}" नाम या मोबाइल से कोई कार्यकर्ता नहीं मिला
                              </div>
                            );
                          }

                          return (
                            <div
                              style={{
                                marginTop: '6px',
                                maxHeight: '170px',
                                overflowY: 'auto',
                                border: '1px solid #E2E8F0',
                                borderRadius: '10px',
                                background: '#FFFFFF',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                              }}
                            >
                              {matches.map((w) => (
                                <div
                                  key={w.id}
                                  onClick={() => {
                                    setForm((p) => ({
                                      ...p,
                                      responsibleWorkerId: String(w.id),
                                      responsibleName: w.name,
                                      responsibleMobile: w.mobile || '',
                                    }));
                                    setResponsibleSearchQuery('');
                                  }}
                                  style={{
                                    padding: '9px 12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '8px',
                                    cursor: 'pointer',
                                    borderBottom: '1px solid #F1F5F9',
                                    fontSize: '13px',
                                    fontWeight: 700,
                                    color: '#1E293B',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ color: '#7C3AED' }}>👤</span>
                                    <div>
                                      <div style={{ fontWeight: 800 }}>{w.name}</div>
                                      <div style={{ fontSize: '11px', color: '#64748B' }}>
                                        📞 {w.mobile || 'कोई नंबर नहीं'}
                                      </div>
                                    </div>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {w.type && (
                                      <span
                                        style={{
                                          fontSize: '10px',
                                          fontWeight: 800,
                                          color: '#64748B',
                                          background: '#F1F5F9',
                                          padding: '2px 6px',
                                          borderRadius: '6px',
                                        }}
                                      >
                                        {w.type}
                                      </span>
                                    )}
                                    <span
                                      style={{
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        color: '#2563EB',
                                        background: '#EFF6FF',
                                        padding: '3px 8px',
                                        borderRadius: '6px',
                                      }}
                                    >
                                      चुनें ✓
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Expected Attendance */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      अपेक्षित उपस्थिति (लोगों की संख्या)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.expectedAttendance}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, expectedAttendance: parseInt(e.target.value) || 0 }))
                      }
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        fontSize: '13px',
                        fontWeight: 700,
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                      विवरण / नोट्स
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="इवेंट का विवरण..."
                      rows={3}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        fontSize: '13px',
                        fontWeight: 700,
                        outline: 'none',
                        resize: 'vertical',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {/* ── Audience / Notification Targeting (किसे जानकारी भेजी जाएगी) ── */}
                  <div
                    style={{
                      background: '#F8FAFC',
                      borderRadius: '16px',
                      padding: '16px',
                      border: '1.5px solid #E2E8F0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <label style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                        <span>📢</span> किसे-किसे जानकारी / नोटिफिकेशन भेजी जाएगी?
                      </label>
                    </div>

                    {/* Target Type Selector Buttons */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                      {[
                        { id: 'Ward', label: '📍 वार्ड / गांव', desc: 'सर्च करके चुनें' },
                        { id: 'All', label: '🌐 सबको जानकारी', desc: 'पूरी विधानसभा' },
                        { id: 'Role', label: '🎖️ पद अनुसार', desc: 'बूथ / पन्ना आदि' },
                        { id: 'Selected', label: '🎯 विशिष्ट कार्यकर्ता', desc: 'सर्च करके चुनें' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, targetType: tab.id }))}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '10px',
                            border: form.targetType === tab.id ? '2px solid #2563EB' : '1px solid #CBD5E1',
                            background: form.targetType === tab.id ? '#EFF6FF' : 'white',
                            color: form.targetType === tab.id ? '#1D4ED8' : '#475569',
                            textAlign: 'left',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 900 }}>{tab.label}</div>
                          <div style={{ fontSize: '10px', color: form.targetType === tab.id ? '#3B82F6' : '#94A3B8', fontWeight: 700 }}>
                            {tab.desc}
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* OPTION 1: ALL */}
                    {form.targetType === 'All' && (
                      <div style={{ padding: '10px 12px', background: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12.5px', color: '#334155', fontWeight: 700 }}>
                        ✅ इस विधानसभा के सभी कार्यकर्ताओं ({workers.length} लोग) को इवेंट की सूचना व आमंत्रण भेजा जाएगा।
                      </div>
                    )}

                    {/* OPTION 2: WARD / VILLAGE (Search only, multi-select) */}
                    {form.targetType === 'Ward' && (
                      <div>
                        {/* Selected Wards Chips */}
                        {selectedWards.length > 0 && (
                          <div style={{ marginBottom: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <span style={{ fontSize: '12px', fontWeight: 800, color: '#16A34A' }}>
                                चुने गए वार्ड / गांव ({selectedWards.length}):
                              </span>
                              {selectedWards.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedWards([])}
                                  style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
                                >
                                  सभी हटाएं ✕
                                </button>
                              )}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              {selectedWards.map((w) => (
                                <span
                                  key={w}
                                  onClick={() => setSelectedWards((prev) => prev.filter((item) => item !== w))}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    padding: '4px 10px',
                                    background: '#F0FDF4',
                                    color: '#15803D',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    border: '1px solid #BBF7D0',
                                  }}
                                  title="हटाने के लिए क्लिक करें"
                                >
                                  📍 {w} <span style={{ color: '#EF4444', fontWeight: 900, marginLeft: '2px' }}>✕</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Search Input for Wards */}
                        <div style={{ position: 'relative' }}>
                          <input
                            type="text"
                            value={wardSearchQuery}
                            onChange={(e) => setWardSearchQuery(e.target.value)}
                            placeholder="🔍 वार्ड या गांव खोजें (जैसे: 5, वार्ड 2, रामपुर)..."
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: '10px',
                              border: '1.5px solid #E2E8F0',
                              fontSize: '13px',
                              fontWeight: 700,
                              outline: 'none',
                              boxSizing: 'border-box',
                              marginBottom: '8px',
                            }}
                          />
                          {wardSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setWardSearchQuery('')}
                              style={{
                                position: 'absolute',
                                right: '10px',
                                top: '10px',
                                background: 'none',
                                border: 'none',
                                color: '#94A3B8',
                                cursor: 'pointer',
                                fontWeight: 800,
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {/* Ward Search Results or Search Hint */}
                        {(() => {
                          const query = wardSearchQuery.trim().toLowerCase();
                          if (!query) {
                            return (
                              <div
                                style={{
                                  padding: '14px 16px',
                                  textAlign: 'center',
                                  color: '#64748B',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  background: '#F8FAFC',
                                  borderRadius: '10px',
                                  border: '1px dashed #CBD5E1',
                                }}
                              >
                                🔍 वार्ड का नंबर या गांव का नाम लिखकर सर्च करें (सर्च करने पर ही लिस्ट दिखेगी, एक से ज्यादा चुन सकते हैं)
                              </div>
                            );
                          }

                          const matches = allAvailableWards
                            .filter((w) => w.toLowerCase().includes(query))
                            .slice(0, 25);

                          if (matches.length === 0) {
                            return (
                              <div
                                style={{
                                  padding: '14px 16px',
                                  textAlign: 'center',
                                  color: '#94A3B8',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  background: '#F8FAFC',
                                  borderRadius: '10px',
                                }}
                              >
                                "{wardSearchQuery}" से मिलता कोई वार्ड/गांव नहीं मिला।
                              </div>
                            );
                          }

                          return (
                            <div
                              style={{
                                maxHeight: '180px',
                                overflowY: 'auto',
                                border: '1px solid #E2E8F0',
                                borderRadius: '10px',
                                background: '#FFFFFF',
                              }}
                            >
                              {matches.map((w) => {
                                const isSel = selectedWards.includes(w);
                                return (
                                  <div
                                    key={w}
                                    onClick={() => {
                                      setSelectedWards((prev) =>
                                        prev.includes(w) ? prev.filter((item) => item !== w) : [...prev, w]
                                      );
                                    }}
                                    style={{
                                      padding: '8px 12px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      cursor: 'pointer',
                                      background: isSel ? '#F0FDF4' : 'white',
                                      borderBottom: '1px solid #F1F5F9',
                                      fontSize: '13px',
                                      fontWeight: 700,
                                      color: isSel ? '#15803D' : '#334155',
                                    }}
                                  >
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <span
                                        style={{
                                          width: '18px',
                                          height: '18px',
                                          borderRadius: '5px',
                                          border: isSel ? '2px solid #16A34A' : '2px solid #CBD5E1',
                                          background: isSel ? '#16A34A' : 'white',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          color: 'white',
                                          fontSize: '11px',
                                          fontWeight: 900,
                                        }}
                                      >
                                        {isSel ? '✓' : ''}
                                      </span>
                                      <span>{w}</span>
                                    </span>
                                    <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>
                                      {isSel ? 'चुना हुआ' : '+ जोड़ें'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}

                        {/* Worker count in selected wards */}
                        {selectedWards.length > 0 && (
                          <div
                            style={{
                              marginTop: '8px',
                              padding: '8px 12px',
                              background: '#F0FDF4',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 800,
                              color: '#166534',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span>👥</span>
                            <span>
                              चुने गए वार्डों से जुड़े कुल <strong>{workers.filter((w) => isWorkerInWards(w, selectedWards)).length}</strong> कार्यकर्ता (बूथ मैनेजर, पन्ना प्रमुख आदि) लक्षित हैं।
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* OPTION 3: ROLE BASED */}
                    {form.targetType === 'Role' && (
                      <div>
                        <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 800, marginBottom: '8px' }}>
                          किन-किन पदों के कार्यकर्ताओं को सूचित करना है:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          {[
                            { key: 'POLLING_STATION_INCHARGE', label: 'पोलिंग स्टेशन इंचार्ज' },
                            { key: 'BOOTH_MANAGER', label: 'बूथ मैनेजर' },
                            { key: 'PANNA_PRAMUKH', label: 'पन्ना प्रमुख' },
                            { key: 'FIELD', label: 'ग्राउंड / फील्ड वर्कर' },
                          ].map((r) => {
                            const isChecked = selectedRoles.includes(r.key);
                            const count = workers.filter((w) => w.type === r.key).length;
                            return (
                              <label
                                key={r.key}
                                onClick={() => {
                                  setSelectedRoles((prev) =>
                                    prev.includes(r.key) ? prev.filter((item) => item !== r.key) : [...prev, r.key]
                                  );
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '8px 10px',
                                  borderRadius: '8px',
                                  border: isChecked ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                                  background: isChecked ? '#EFF6FF' : 'white',
                                  cursor: 'pointer',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  color: isChecked ? '#1D4ED8' : '#334155',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {}}
                                    style={{ cursor: 'pointer' }}
                                  />
                                  <span>{r.label}</span>
                                </div>
                                <span style={{ fontSize: '10.5px', color: '#64748B' }}>({count})</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* OPTION 4: CUSTOM / SPECIFIC WORKERS (Search-only) */}
                    {form.targetType === 'Selected' && (
                      <div>
                        <input
                          type="text"
                          value={workerSearchQuery}
                          onChange={(e) => setWorkerSearchQuery(e.target.value)}
                          placeholder="कार्यकर्ता खोजें (नाम या मोबाइल लिखें)..."
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: '1.5px solid #E2E8F0',
                            fontSize: '13px',
                            fontWeight: 700,
                            outline: 'none',
                            marginBottom: '8px',
                            boxSizing: 'border-box',
                          }}
                        />

                        {/* Selected Workers Chip Summary */}
                        {form.selectedWorkerIds.length > 0 && (
                          <div style={{ marginBottom: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#2563EB' }}>
                              चुने हुए ({form.selectedWorkerIds.length}):
                            </span>
                            {form.selectedWorkerIds.map((id) => {
                              const w = workers.find((item) => item.id === id);
                              if (!w) return null;
                              return (
                                <span
                                  key={id}
                                  onClick={() => toggleWorkerSelection(id)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    background: '#EFF6FF',
                                    color: '#1D4ED8',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    border: '1px solid #BFDBFE',
                                  }}
                                  title="हटाने के लिए क्लिक करें"
                                >
                                  {w.name} ✕
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Worker Results Container */}
                        <div
                          style={{
                            maxHeight: '180px',
                            overflowY: 'auto',
                            border: '1px solid #E2E8F0',
                            borderRadius: '12px',
                            background: '#FFFFFF',
                          }}
                        >
                          {(() => {
                            const query = workerSearchQuery.trim().toLowerCase();
                            if (!query) {
                              return (
                                <div style={{ padding: '20px 16px', textAlign: 'center', color: '#64748B', fontSize: '12px', fontWeight: 700 }}>
                                  🔍 कार्यकर्ता का नाम या मोबाइल नंबर लिखकर सर्च करें
                                </div>
                              );
                            }

                            const matches = workers.filter(
                              (w) =>
                                w.name?.toLowerCase().includes(query) ||
                                w.mobile?.includes(query) ||
                                w.type?.toLowerCase().includes(query)
                            ).slice(0, 50);

                            if (matches.length === 0) {
                              return (
                                <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '12px', fontWeight: 600 }}>
                                  "{workerSearchQuery}" नाम से कोई कार्यकर्ता नहीं मिला
                                </div>
                              );
                            }

                            return matches.map((w) => {
                              const sel = form.selectedWorkerIds.includes(w.id);
                              return (
                                <div
                                  key={w.id}
                                  onClick={() => toggleWorkerSelection(w.id)}
                                  style={{
                                    padding: '8px 12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    cursor: 'pointer',
                                    background: sel ? '#EFF6FF' : 'white',
                                    borderBottom: '1px solid #F1F5F9',
                                    fontSize: '13px',
                                    fontWeight: 700,
                                    color: sel ? '#2563EB' : '#334155',
                                  }}
                                >
                                  <span
                                    style={{
                                      width: '18px',
                                      height: '18px',
                                      borderRadius: '5px',
                                      border: sel ? '2px solid #2563EB' : '2px solid #CBD5E1',
                                      background: sel ? '#2563EB' : 'white',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                      fontSize: '11px',
                                      color: 'white',
                                      fontWeight: 900,
                                    }}
                                  >
                                    {sel ? '✓' : ''}
                                  </span>
                                  <span style={{ flex: 1 }}>{w.name} {w.mobile ? `(${w.mobile})` : ''}</span>
                                  {w.type && (
                                    <span
                                      style={{
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        color: '#94A3B8',
                                        background: '#F1F5F9',
                                        padding: '1px 6px',
                                        borderRadius: '6px',
                                      }}
                                    >
                                      {w.type}
                                    </span>
                                  )}
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    )}

                    {/* ALWAYS AVAILABLE: Social Media Team Toggle */}
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '10px 12px',
                        background: includeSocialMedia ? '#FEF2F2' : '#FFFFFF',
                        borderRadius: '10px',
                        border: includeSocialMedia ? '1.5px solid #FECACA' : '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                      }}
                      onClick={() => setIncludeSocialMedia((prev) => !prev)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="checkbox"
                          checked={includeSocialMedia}
                          onChange={() => {}}
                          style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#DC2626' }}
                        />
                        <div>
                          <div style={{ fontSize: '12.5px', fontWeight: 900, color: includeSocialMedia ? '#991B1B' : '#334155' }}>
                            📱 सोशल मीडिया टीम को भी सूचित करें
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>
                            ताकि टीम समय पर पोस्ट, रील्स, बैनर व सोशल मीडिया प्रचार सामग्री तैयार कर सके
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          color: includeSocialMedia ? '#DC2626' : '#94A3B8',
                          background: includeSocialMedia ? '#FEE2E2' : '#F1F5F9',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {workers.filter((w) => w.type === 'SOCIAL_MEDIA').length} सदस्य
                      </span>
                    </div>

                    {/* Real-time Notification Recipient Summary */}
                    <div
                      style={{
                        marginTop: '10px',
                        fontSize: '12px',
                        fontWeight: 800,
                        color: '#1E293B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        background: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: '8px',
                      }}
                    >
                      <span>📨 कुल लक्षित कार्यकर्ता:</span>
                      <span style={{ color: '#2563EB', fontWeight: 950, fontSize: '13px' }}>
                        {computedTargetCount} लोग (जिन्हें नोटिफिकेशन भेजा जाएगा)
                      </span>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      width: '100%',
                      padding: '14px',
                      borderRadius: '14px',
                      border: 'none',
                      background: submitting
                        ? '#94A3B8'
                        : 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                      color: 'white',
                      fontSize: '15px',
                      fontWeight: 900,
                      cursor: submitting ? 'not-allowed' : 'pointer',
                      boxShadow: submitting ? 'none' : '0 4px 12px rgba(37, 99, 235, 0.35)',
                    }}
                  >
                    {submitting ? 'इवेंट बन रहा है...' : '✅ इवेंट बनाएं व नोटिफिकेशन भेजें'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Attendance Modal ── */}
      {showAttendanceModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)',
            padding: '20px',
          }}
          onClick={() => setShowAttendanceModal(null)}
        >
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              borderRadius: '24px',
              width: '100%',
              maxWidth: '440px',
              padding: '24px',
              boxShadow: '0 20px 60px rgba(15, 23, 42, 0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ fontSize: '17px', fontWeight: 900, color: '#0F172A' }}>
                📊 उपस्थिति दर्ज करें
              </h2>
              <button
                onClick={() => setShowAttendanceModal(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '14px', fontWeight: 700, color: '#334155', marginBottom: '16px' }}>
              {showAttendanceModal.title}
            </p>

            <form onSubmit={handleRecordAttendance} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                  वास्तविक उपस्थिति (लोगों की संख्या)
                </label>
                <input
                  type="number"
                  min={0}
                  value={actualCount}
                  onChange={(e) => setActualCount(parseInt(e.target.value) || 0)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '12px',
                    border: '1.5px solid #E2E8F0',
                    fontSize: '18px',
                    fontWeight: 900,
                    outline: 'none',
                    textAlign: 'center',
                    boxSizing: 'border-box',
                  }}
                />
                {(showAttendanceModal.expectedAttendance || 0) > 0 && (
                  <p style={{ fontSize: '12px', color: '#64748B', marginTop: '4px', fontWeight: 700 }}>
                    लक्षित: {showAttendanceModal.expectedAttendance} लोग
                  </p>
                )}
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', display: 'block', marginBottom: '4px' }}>
                  नोट्स (वैकल्पिक)
                </label>
                <textarea
                  value={attendanceNotes}
                  onChange={(e) => setAttendanceNotes(e.target.value)}
                  placeholder="कोई विशेष नोट..."
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    border: '1.5px solid #E2E8F0',
                    fontSize: '13px',
                    fontWeight: 700,
                    outline: 'none',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '13px',
                  borderRadius: '14px',
                  border: 'none',
                  background: submitting ? '#94A3B8' : 'linear-gradient(135deg, #16A34A, #15803D)',
                  color: 'white',
                  fontSize: '15px',
                  fontWeight: 900,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  boxShadow: submitting ? 'none' : '0 4px 12px rgba(22, 163, 74, 0.3)',
                }}
              >
                {submitting ? 'दर्ज हो रहा है...' : '✅ उपस्थिति सहेजें'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Event Details Modal ── */}
      {showDetailsModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            zIndex: 1000,
            display: 'flex',
            alignItems: isMobile ? 'flex-end' : 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)',
            padding: isMobile ? 0 : '20px',
          }}
          onClick={() => setShowDetailsModal(null)}
        >
          <div
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
              borderRadius: isMobile ? '24px 24px 0 0' : '24px',
              width: isMobile ? '100%' : '580px',
              maxHeight: isMobile ? '90vh' : '85vh',
              overflow: 'hidden', // 🌟 KEY: No scrollbars poking out of rounded corners!
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 60px -12px rgba(15, 23, 42, 0.25)',
              margin: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top accent bar */}
            <div
              style={{
                height: '4px',
                background: typeLabels[showDetailsModal.type]?.color || '#475569',
                flexShrink: 0,
              }}
            />

            {/* Modal Header: Fixed at top */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 24px',
                borderBottom: '1px solid #E2E8F0',
                background: '#FFFFFF',
                flexShrink: 0,
              }}
            >
              <h2 style={{ fontSize: '17px', fontWeight: 900, color: '#0F172A', lineHeight: 1.3, margin: 0 }}>
                {showDetailsModal.title}
              </h2>
              <button
                onClick={() => setShowDetailsModal(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body: Scrollable */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: isMobile ? '18px' : '24px',
              }}
            >
              {/* Badges */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 800,
                    color: typeLabels[showDetailsModal.type]?.color || '#475569',
                    background: typeLabels[showDetailsModal.type]?.bg || '#F8FAFC',
                    padding: '4px 12px',
                    borderRadius: '20px',
                  }}
                >
                  {typeLabels[showDetailsModal.type]?.label || showDetailsModal.type}
                </span>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 800,
                    color: statusLabels[showDetailsModal.status]?.color || '#475569',
                    background: statusLabels[showDetailsModal.status]?.bg || '#F8FAFC',
                    padding: '4px 12px',
                    borderRadius: '20px',
                  }}
                >
                  {statusLabels[showDetailsModal.status]?.label || showDetailsModal.status}
                </span>
                {showDetailsModal.priority && (
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 800,
                      color: showDetailsModal.priority === 'High' ? '#DC2626' : '#64748B',
                      background: showDetailsModal.priority === 'High' ? '#FEE2E2' : '#F1F5F9',
                      padding: '4px 12px',
                      borderRadius: '20px',
                    }}
                  >
                    {showDetailsModal.priority === 'High' ? '🔴 उच्च प्राथमिकता' : '🟡 मध्यम'}
                  </span>
                )}
              </div>

              {/* Details List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {showDetailsModal.date && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <Calendar size={16} color="#2563EB" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 800 }}>तारीख</div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>
                        {new Date(showDetailsModal.date).toLocaleDateString('hi-IN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                )}
                {(showDetailsModal.startTime || showDetailsModal.endTime) && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <Clock size={16} color="#0284C7" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 800 }}>समय</div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>
                        {showDetailsModal.startTime}
                        {showDetailsModal.endTime ? ` – ${showDetailsModal.endTime}` : ''}
                      </div>
                    </div>
                  </div>
                )}
                {(showDetailsModal.location || showDetailsModal.village || showDetailsModal.address) && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <MapPin size={16} color="#047857" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 800 }}>स्थान</div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>
                        {[showDetailsModal.location, showDetailsModal.village, showDetailsModal.address]
                          .filter(Boolean)
                          .join(', ')}
                      </div>
                    </div>
                  </div>
                )}

                {/* Responsible Person Card */}
                {showDetailsModal.responsibleName && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      background: '#F5F3FF',
                      borderRadius: '12px',
                      border: '1.5px solid #DDD6FE',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        background: '#EDE9FE',
                        color: '#7C3AED',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: '16px',
                        flexShrink: 0,
                      }}
                    >
                      👤
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#6D28D9', fontWeight: 800 }}>
                        जिम्मेदार व्यक्ति (इवेंट प्रभारी)
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 900, color: '#4C1D95' }}>
                        {showDetailsModal.responsibleName}
                        {showDetailsModal.responsibleMobile && ` · 📞 ${showDetailsModal.responsibleMobile}`}
                      </div>
                    </div>
                  </div>
                )}

                {/* Notification / Audience Card */}
                {showDetailsModal.notes && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      background: '#EFF6FF',
                      borderRadius: '12px',
                      border: '1.5px solid #BFDBFE',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        background: '#DBEAFE',
                        color: '#1D4ED8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: '16px',
                        flexShrink: 0,
                      }}
                    >
                      📢
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#1D4ED8', fontWeight: 800 }}>
                        किसे-किसे जानकारी / नोटिफिकेशन भेजी गई
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#1E3A8A' }}>
                        {showDetailsModal.notes.split('\n')[0].replace(/^📢\s*/, '')}
                      </div>
                      {showDetailsModal.assignedWorkerIds && (
                        <div style={{ fontSize: '11px', color: '#2563EB', fontWeight: 700, marginTop: '2px' }}>
                          ✓ कुल {(() => {
                            try {
                              const arr = JSON.parse(showDetailsModal.assignedWorkerIds);
                              return Array.isArray(arr) ? arr.length : 0;
                            } catch {
                              return 0;
                            }
                          })()} कार्यकर्ताओं को व्यक्तिगत नोटिफिकेशन प्रेषित
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(showDetailsModal.expectedAttendance || 0) > 0 && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <UserCheck size={16} color="#D97706" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 800 }}>उपस्थिति</div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>
                        {showDetailsModal.actualAttendance ?? 0} वास्तविक /{' '}
                        {showDetailsModal.expectedAttendance} लक्षित
                      </div>
                    </div>
                  </div>
                )}

                {showDetailsModal.description && (
                  <div
                    style={{
                      background: '#F8FAFC',
                      borderRadius: '12px',
                      padding: '12px',
                      fontSize: '13px',
                      color: '#475569',
                      fontWeight: 600,
                      lineHeight: 1.6,
                    }}
                  >
                    {showDetailsModal.description}
                  </div>
                )}
              </div>

              {/* Actions */}
              {canCreateEvent && (
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                  {showDetailsModal.status !== 'Completed' && showDetailsModal.status !== 'Cancelled' && (
                    <button
                      onClick={() => {
                        setShowAttendanceModal(showDetailsModal);
                        setActualCount(showDetailsModal.actualAttendance ?? 0);
                        setAttendanceNotes('');
                        setShowDetailsModal(null);
                      }}
                      style={{
                        flex: 1,
                        padding: '12px',
                        borderRadius: '12px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #16A34A, #15803D)',
                        color: 'white',
                        fontSize: '13px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <UserCheck size={14} /> उपस्थिति दर्ज करें
                    </button>
                  )}
                  <button
                    onClick={() => setShowDetailsModal(null)}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1.5px solid #E2E8F0',
                      background: 'white',
                      color: '#64748B',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    बंद करें
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CSS Keyframes ── */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        input[type="date"]::-webkit-calendar-picker-indicator,
        input[type="time"]::-webkit-calendar-picker-indicator {
          cursor: pointer;
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
}
