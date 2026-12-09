'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    Truck, Phone, MessageSquare, Plus, Search, Filter,
    CheckCircle2, AlertCircle, Edit2, Trash2, X, Users, MapPin, Loader2,
    ShieldCheck, Building2, ChevronRight, Award, RefreshCw, Car, AlertTriangle
} from 'lucide-react';
import {
    getPollingStationsList,
    getTransportSummary,
    assignPollingStationTransport,
    deleteBoothTransport
} from '@/app/actions/transport';
import DigitalIdCard from '@/components/DigitalIdCard';
import AppLoadingScreen from '@/components/AppLoadingScreen';

interface TransportDashboardViewProps {
    currentUser: any;
    assemblyId: number | null;
    assemblyName?: string;
    isMobile: boolean;
    lang: string;
}

const VEHICLE_TYPES = [
    { label: 'ऑटो रिक्शा', icon: '🛺' },
    { label: 'ई-रिक्शा', icon: '🔋' },
    { label: 'बोलेरो / जीप', icon: '🚙' },
    { label: 'मारुति वैन / ईको', icon: '🚐' },
    { label: 'कार', icon: '🚗' },
    { label: 'बस / ट्रैवलर', icon: '🚌' },
    { label: 'अन्य', icon: '🚚' }
];

export default function TransportDashboardView({
    currentUser,
    assemblyId,
    assemblyName,
    isMobile,
    lang
}: TransportDashboardViewProps) {
    const [stations, setStations] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({
        totalVehicles: 0,
        totalStations: 0,
        coveredStations: 0,
        unassignedStations: 0,
        totalCapacity: 0,
        byType: {}
    });
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNASSIGNED' | 'ASSIGNED'>('ALL');
    const [selectedType, setSelectedType] = useState('ALL');
    const [showIdCard, setShowIdCard] = useState(false);

    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [editingItem, setEditingItem] = useState<any>(null);
    const [formData, setFormData] = useState({
        pollingStationName: '',
        boothNumbers: '',
        vehicleType: 'ऑटो रिक्शा',
        vehicleNumber: '',
        driverName: '',
        driverMobile: '',
        capacity: '4',
        status: 'ACTIVE',
        notes: ''
    });

    const loadData = async (silent = false) => {
        if (!silent && stations.length === 0) setLoading(true);
        try {
            const res = await getPollingStationsList(assemblyId || undefined);
            if (res.success && Array.isArray(res.data)) {
                setStations(res.data);
                if (res.summary) setSummary(res.summary);
                try {
                    localStorage.setItem(`va_transport_stations_${assemblyId}`, JSON.stringify(res.data));
                    if (res.summary) localStorage.setItem(`va_transport_summary_${assemblyId}`, JSON.stringify(res.summary));
                } catch {}
            }
        } catch (e) {
            console.error('Error loading transport dashboard:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // ⚡ 0ms Instant Cache Hydration
        try {
            const cachedStations = localStorage.getItem(`va_transport_stations_${assemblyId}`);
            const cachedSummary = localStorage.getItem(`va_transport_summary_${assemblyId}`);
            if (cachedStations) {
                const parsed = JSON.parse(cachedStations);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    setStations(parsed);
                    setLoading(false);
                }
            }
            if (cachedSummary) {
                setSummary(JSON.parse(cachedSummary));
            }
        } catch {}
        loadData(true);
    }, [assemblyId]);

    const filteredStations = useMemo(() => {
        let result = [...stations];

        if (statusFilter === 'UNASSIGNED') {
            result = result.filter(s => !s.hasTransport);
        } else if (statusFilter === 'ASSIGNED') {
            result = result.filter(s => s.hasTransport);
        }

        if (selectedType !== 'ALL') {
            result = result.filter(s =>
                s.transports.some((t: any) => t.vehicleType === selectedType)
            );
        }

        if (searchTerm.trim()) {
            const q = searchTerm.toLowerCase().trim();
            result = result.filter(s =>
                s.stationName.toLowerCase().includes(q) ||
                s.boothNumbers.some((bn: number) => bn.toString().includes(q)) ||
                s.transports.some((t: any) =>
                    (t.driverName && t.driverName.toLowerCase().includes(q)) ||
                    (t.driverMobile && t.driverMobile.includes(q)) ||
                    (t.vehicleNumber && t.vehicleNumber.toLowerCase().includes(q))
                )
            );
        }

        return result;
    }, [stations, statusFilter, selectedType, searchTerm]);

    const handleOpenAssignModal = (station?: any, transportItem?: any) => {
        if (transportItem) {
            setEditingItem(transportItem);
            setFormData({
                pollingStationName: transportItem.pollingStationName || station?.stationName || '',
                boothNumbers: transportItem.boothNumbers || station?.boothNumbers?.join(', ') || '',
                vehicleType: transportItem.vehicleType || 'ऑटो रिक्शा',
                vehicleNumber: transportItem.vehicleNumber || '',
                driverName: transportItem.driverName || '',
                driverMobile: transportItem.driverMobile || '',
                capacity: transportItem.capacity?.toString() || '4',
                status: transportItem.status || 'ACTIVE',
                notes: transportItem.notes || ''
            });
        } else if (station) {
            setEditingItem(null);
            setFormData({
                pollingStationName: station.stationName,
                boothNumbers: station.boothNumbers?.join(', ') || '',
                vehicleType: 'ऑटो रिक्शा',
                vehicleNumber: '',
                driverName: '',
                driverMobile: '',
                capacity: '4',
                status: 'ACTIVE',
                notes: ''
            });
        } else {
            setEditingItem(null);
            const firstStation = stations[0];
            setFormData({
                pollingStationName: firstStation?.stationName || '',
                boothNumbers: firstStation?.boothNumbers?.join(', ') || '',
                vehicleType: 'ऑटो रिक्शा',
                vehicleNumber: '',
                driverName: '',
                driverMobile: '',
                capacity: '4',
                status: 'ACTIVE',
                notes: ''
            });
        }
        setShowModal(true);
    };

    const handleSubmitModal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.pollingStationName.trim()) {
            alert('कृपया पोलिंग स्टेशन चुनें');
            return;
        }
        if (!formData.driverName.trim()) {
            alert('कृपया ड्राइवर का नाम दर्ज करें');
            return;
        }
        if (!formData.driverMobile.trim() || formData.driverMobile.replace(/[^0-9]/g, '').length < 10) {
            alert('कृपया सही 10-अंकीय मोबाइल नंबर दर्ज करें');
            return;
        }

        setSubmitting(true);
        try {
            const res = await assignPollingStationTransport({
                id: editingItem?.id,
                assemblyId: assemblyId || undefined,
                pollingStationName: formData.pollingStationName,
                boothNumbers: formData.boothNumbers,
                vehicleType: formData.vehicleType,
                vehicleNumber: formData.vehicleNumber,
                driverName: formData.driverName,
                driverMobile: formData.driverMobile,
                capacity: parseInt(formData.capacity, 10) || 4,
                status: formData.status,
                notes: formData.notes
            });

            if (res.success) {
                setShowModal(false);
                loadData();
            } else {
                alert(res.error || 'सुरक्षित करने में समस्या आई');
            }
        } catch (e: any) {
            alert(e.message || 'त्रुटि हुई');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('क्या आप इस वाहन और ड्राइवर को हटाना चाहते हैं?')) return;
        try {
            const res = await deleteBoothTransport(id);
            if (res.success) {
                loadData();
            } else {
                alert(res.error || 'हटाने में समस्या आई');
            }
        } catch (e: any) {
            alert('त्रुटि हुई');
        }
    };

    const effectiveWorker = {
        id: currentUser?.workerId || Number(currentUser?.id) || 18,
        name: currentUser?.name || 'ट्रांसपोर्ट प्रभारी',
        mobile: currentUser?.mobile || '0000000007',
        role: 'विधानसभा ट्रांसपोर्ट प्रभारी',
        type: 'TRANSPORT_INCHARGE',
        booth: null
    };

    if (loading && stations.length === 0) {
        return <AppLoadingScreen text="ट्रांसपोर्ट कंट्रोल रूम लोड हो रहा है..." />;
    }

    return (
        <div style={{ paddingBottom: '90px', maxWidth: '1400px', margin: '0 auto' }}>

            {/* 1. TOP HEADER BANNER */}
            <div style={{
                background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
                borderRadius: '24px',
                padding: isMobile ? '20px 16px' : '26px 28px',
                color: 'white',
                marginBottom: '20px',
                boxShadow: '0 12px 30px -10px rgba(15, 23, 42, 0.4)',
                border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
                <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: '16px' }}>
                    <div>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(249, 115, 22, 0.2)', border: '1px solid rgba(249, 115, 22, 0.4)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', color: '#FDBA74', marginBottom: '8px' }}>
                            <span>🚙</span>
                            <span>विधानसभा लॉजिस्टिक्स व फ्लीट कंट्रोल</span>
                        </div>
                        <h1 style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '950', margin: '0 0 6px 0', letterSpacing: '-0.5px' }}>
                            ट्रांसपोर्ट कंट्रोल सेंटर · {assemblyName || 'विधानसभा'}
                        </h1>
                        <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8', fontWeight: '600' }}>
                            मतदान दिवस पर मतदाताओं को पोलिंग स्टेशन तक लाने-ले जाने के लिए वाहन व ड्राइवर प्रबंधन
                        </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: isMobile ? '100%' : 'auto', flexWrap: 'wrap' }}>
                        <button
                            onClick={() => setShowIdCard(!showIdCard)}
                            style={{
                                flex: isMobile ? '1' : 'none',
                                background: 'rgba(255, 255, 255, 0.1)',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                color: 'white',
                                padding: '10px 16px',
                                borderRadius: '14px',
                                fontSize: '13px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            <Award size={16} color="#F97316" />
                            <span>{showIdCard ? 'आईडी कार्ड छुपाएं' : 'डिजिटल पास देखें'}</span>
                        </button>

                        <button
                            onClick={() => handleOpenAssignModal()}
                            style={{
                                flex: isMobile ? '1' : 'none',
                                background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                                color: 'white',
                                border: 'none',
                                padding: '10px 18px',
                                borderRadius: '14px',
                                fontSize: '13px',
                                fontWeight: '900',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 14px rgba(249, 115, 22, 0.4)'
                            }}
                        >
                            <Plus size={17} />
                            <span>नया वाहन जोड़ें</span>
                        </button>
                    </div>
                </div>

                {/* Collapsible Digital ID Card */}
                {showIdCard && (
                    <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.15)', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ maxWidth: '420px', width: '100%' }}>
                            <DigitalIdCard
                                worker={effectiveWorker}
                                assemblyName={assemblyName}
                                assembly={{ name: assemblyName || 'विधानसभा' }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* 2. LOGISTICS KPI CARDS (4 CLAY METRICS) */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: '14px', marginBottom: '20px' }}>
                {/* 1. Total Polling Stations */}
                <div style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    borderRadius: '20px',
                    padding: '16px',
                    boxShadow: '0 6px 16px rgba(0, 0, 0, 0.04)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12.5px', color: '#64748B', fontWeight: '800' }}>कुल पोलिंग स्टेशन</span>
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Building2 size={17} color="#2563EB" />
                        </div>
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '950', color: '#0F172A', letterSpacing: '-0.5px' }}>
                        {summary.totalStations || stations.length || 0}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>
                        समस्त मतदान केंद्र
                    </div>
                </div>

                {/* 2. Covered Stations */}
                <div style={{
                    background: '#F0FDF4',
                    border: '1.5px solid #BBF7D0',
                    borderRadius: '20px',
                    padding: '16px',
                    boxShadow: '0 6px 16px rgba(34, 197, 94, 0.06)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12.5px', color: '#166534', fontWeight: '800' }}>वाहन तैनात स्टेशन</span>
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <CheckCircle2 size={17} color="#16A34A" />
                        </div>
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '950', color: '#15803D', letterSpacing: '-0.5px' }}>
                        {summary.coveredStations || 0}
                    </div>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '700', marginTop: '2px' }}>
                        {summary.totalStations ? `${Math.round((summary.coveredStations / summary.totalStations) * 100)}% कवरेज पूर्ण` : 'गाड़ी उपलब्ध'}
                    </div>
                </div>

                {/* 3. Unassigned Stations */}
                <div style={{
                    background: summary.unassignedStations > 0 ? '#FEF2F2' : '#F8FAFC',
                    border: `1.5px solid ${summary.unassignedStations > 0 ? '#FECACA' : '#E2E8F0'}`,
                    borderRadius: '20px',
                    padding: '16px',
                    boxShadow: '0 6px 16px rgba(239, 68, 68, 0.06)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12.5px', color: summary.unassignedStations > 0 ? '#991B1B' : '#64748B', fontWeight: '800' }}>रिक्त स्टेशन (अनअसाइन्ड)</span>
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: summary.unassignedStations > 0 ? '#FEE2E2' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <AlertCircle size={17} color={summary.unassignedStations > 0 ? '#DC2626' : '#94A3B8'} />
                        </div>
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '950', color: summary.unassignedStations > 0 ? '#DC2626' : '#0F172A', letterSpacing: '-0.5px' }}>
                        {summary.unassignedStations || 0}
                    </div>
                    <div style={{ fontSize: '11px', color: summary.unassignedStations > 0 ? '#B91C1C' : '#64748B', fontWeight: '700', marginTop: '2px' }}>
                        {summary.unassignedStations > 0 ? '⚠️ तुरंत वाहन तैनात करें' : 'सभी स्टेशन कवर्ड'}
                    </div>
                </div>

                {/* 4. Total Vehicles & Capacity */}
                <div style={{
                    background: '#FFF7ED',
                    border: '1.5px solid #FFEDD5',
                    borderRadius: '20px',
                    padding: '16px',
                    boxShadow: '0 6px 16px rgba(249, 115, 22, 0.06)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12.5px', color: '#9A3412', fontWeight: '800' }}>कुल वाहन व सीट क्षमता</span>
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: '#FFEDD5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Truck size={17} color="#EA580C" />
                        </div>
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '950', color: '#EA580C', letterSpacing: '-0.5px' }}>
                        {summary.totalVehicles || 0} <span style={{ fontSize: '14px', fontWeight: '700', color: '#9A3412' }}>वाहन</span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#9A3412', fontWeight: '700', marginTop: '2px' }}>
                        💺 कुल {summary.totalCapacity || 0} सवारी क्षमता
                    </div>
                </div>
            </div>

            {/* 3. FLEET TYPE BREAKDOWN PILLS */}
            {summary.byType && Object.keys(summary.byType).length > 0 && (
                <div style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    borderRadius: '18px',
                    padding: '14px 18px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    overflowX: 'auto',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                }}>
                    <span style={{ fontSize: '12px', fontWeight: '900', color: '#64748B', whiteSpace: 'nowrap' }}>
                        फ्लीट प्रकार:
                    </span>
                    <button
                        onClick={() => setSelectedType('ALL')}
                        style={{
                            background: selectedType === 'ALL' ? '#0F172A' : '#F1F5F9',
                            color: selectedType === 'ALL' ? 'white' : '#475569',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        सभी प्रकार ({summary.totalVehicles})
                    </button>
                    {Object.entries(summary.byType).map(([type, count]: [string, any]) => (
                        <button
                            key={type}
                            onClick={() => setSelectedType(selectedType === type ? 'ALL' : type)}
                            style={{
                                background: selectedType === type ? '#F97316' : '#F8FAFC',
                                color: selectedType === type ? 'white' : '#1E293B',
                                border: '1px solid #E2E8F0',
                                padding: '6px 12px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <span>{type}</span>
                            <span style={{ background: selectedType === type ? 'rgba(255,255,255,0.3)' : '#E2E8F0', padding: '1px 6px', borderRadius: '10px', fontSize: '11px' }}>
                                {count}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {/* 4. SEARCH & STATUS FILTER BAR */}
            <div style={{
                background: '#FFFFFF',
                border: '1.5px solid #E2E8F0',
                borderRadius: '18px',
                padding: '14px',
                marginBottom: '20px',
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'stretch' : 'center',
                justifyContent: 'space-between',
                gap: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
            }}>
                {/* Search */}
                <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={17} color="#94A3B8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="पोलिंग स्टेशन नाम, बूथ संख्या, ड्राइवर नाम या गाड़ी नंबर खोजें..."
                        style={{
                            width: '100%',
                            padding: '10px 14px 10px 40px',
                            borderRadius: '12px',
                            border: '1.5px solid #E2E8F0',
                            fontSize: '13px',
                            fontWeight: '600',
                            outline: 'none'
                        }}
                    />
                </div>

                {/* Status Toggle Tabs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                        onClick={() => setStatusFilter('ALL')}
                        style={{
                            padding: '8px 14px',
                            borderRadius: '10px',
                            border: 'none',
                            fontSize: '12.5px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            background: statusFilter === 'ALL' ? '#0F172A' : '#F1F5F9',
                            color: statusFilter === 'ALL' ? 'white' : '#64748B'
                        }}
                    >
                        सभी स्टेशन ({stations.length})
                    </button>
                    <button
                        onClick={() => setStatusFilter('UNASSIGNED')}
                        style={{
                            padding: '8px 14px',
                            borderRadius: '10px',
                            border: 'none',
                            fontSize: '12.5px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            background: statusFilter === 'UNASSIGNED' ? '#DC2626' : '#FEF2F2',
                            color: statusFilter === 'UNASSIGNED' ? 'white' : '#DC2626'
                        }}
                    >
                        ⚠️ वाहन चाहिए ({summary.unassignedStations || 0})
                    </button>
                    <button
                        onClick={() => setStatusFilter('ASSIGNED')}
                        style={{
                            padding: '8px 14px',
                            borderRadius: '10px',
                            border: 'none',
                            fontSize: '12.5px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            background: statusFilter === 'ASSIGNED' ? '#16A34A' : '#F0FDF4',
                            color: statusFilter === 'ASSIGNED' ? 'white' : '#16A34A'
                        }}
                    >
                        ✅ तैनात ({summary.coveredStations || 0})
                    </button>
                </div>
            </div>

            {/* 5. COMPACT VERTICAL 3D CLAY CARDS GRID (खड़े कार्ड) */}
            {filteredStations.length === 0 ? (
                <div style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    borderRadius: '24px',
                    padding: '60px 20px',
                    textAlign: 'center',
                    color: '#64748B'
                }}>
                    <Truck size={48} color="#CBD5E1" style={{ margin: '0 auto 12px' }} />
                    <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#0F172A', margin: 0 }}>कोई पोलिंग स्टेशन नहीं मिला</h3>
                    <p style={{ fontSize: '13px', marginTop: '4px' }}>कृपया सर्च कीवर्ड या फ़िल्टर बदलकर देखें।</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
                    gap: '16px'
                }}>
                    {filteredStations.map((station: any, idx: number) => {
                        const hasV = station.hasTransport;

                        return (
                            <div
                                key={station.stationName + idx}
                                style={{
                                    background: '#FFFFFF',
                                    borderRadius: '22px',
                                    borderTop: `5px solid ${hasV ? '#16A34A' : '#EF4444'}`,
                                    borderLeft: '1.5px solid #E2E8F0',
                                    borderRight: '1.5px solid #E2E8F0',
                                    borderBottom: '1.5px solid #E2E8F0',
                                    padding: '16px',
                                    boxShadow: '0 8px 20px -4px rgba(0,0,0,0.04), inset 0 2px 2px #FFFFFF',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: '12px',
                                    transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                                }}
                            >
                                {/* Top info */}
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                        <span style={{
                                            background: '#EFF6FF',
                                            color: '#1D4ED8',
                                            padding: '2px 8px',
                                            borderRadius: '6px',
                                            fontSize: '11px',
                                            fontWeight: '900',
                                            border: '1px solid #BFDBFE'
                                        }}>
                                            🎪 {station.boothsDisplay}
                                        </span>

                                        <span style={{
                                            background: hasV ? '#DCFCE7' : '#FEE2E2',
                                            color: hasV ? '#15803D' : '#DC2626',
                                            padding: '2px 8px',
                                            borderRadius: '6px',
                                            fontSize: '10.5px',
                                            fontWeight: '900'
                                        }}>
                                            {hasV ? `✓ ${station.transports.length} वाहन तैनात` : '⚠️ वाहन शेष'}
                                        </span>
                                    </div>

                                    {/* Station Title */}
                                    <h3 style={{
                                        fontSize: '15px',
                                        fontWeight: '950',
                                        color: '#0F172A',
                                        margin: '0 0 4px 0',
                                        lineHeight: 1.3,
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden'
                                    }}>
                                        {station.stationName}
                                    </h3>

                                    <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '700' }}>
                                        👥 {station.totalVoters.toLocaleString('hi-IN')} मतदाता · {station.boothCount} सम्बद्ध बूथ
                                    </div>
                                </div>

                                {/* Transport Body */}
                                <div>
                                    {hasV ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {station.transports.map((t: any) => {
                                                const cleanMobile = (t.driverMobile || '').replace(/[^0-9]/g, '').slice(-10);
                                                const vIcon = VEHICLE_TYPES.find(v => v.label === t.vehicleType)?.icon || '🚗';

                                                return (
                                                    <div
                                                        key={t.id}
                                                        style={{
                                                            background: '#F8FAFC',
                                                            border: '1px solid #E2E8F0',
                                                            borderRadius: '14px',
                                                            padding: '10px 12px',
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            gap: '6px'
                                                        }}
                                                    >
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                <span>{vIcon}</span>
                                                                <span style={{ fontSize: '12.5px', fontWeight: '950', color: '#0F172A' }}>
                                                                    {t.vehicleType}
                                                                </span>
                                                                {t.vehicleNumber && (
                                                                    <span style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', padding: '1px 5px', borderRadius: '4px', fontSize: '10px', fontFamily: 'monospace', fontWeight: '800' }}>
                                                                        {t.vehicleNumber}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span style={{ fontSize: '10.5px', color: '#64748B', fontWeight: '800' }}>
                                                                {t.capacity || 4} सीट्स
                                                            </span>
                                                        </div>

                                                        <div style={{ fontSize: '12px', color: '#334155', fontWeight: '800' }}>
                                                            चालक: <strong style={{ color: '#0F172A' }}>{t.driverName}</strong>
                                                        </div>

                                                        {/* Action Buttons */}
                                                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '2px' }}>
                                                            {cleanMobile && (
                                                                <>
                                                                    <a
                                                                        href={`tel:${cleanMobile}`}
                                                                        style={{
                                                                            flex: 1,
                                                                            background: '#16A34A',
                                                                            color: 'white',
                                                                            padding: '6px 8px',
                                                                            borderRadius: '8px',
                                                                            fontSize: '11.5px',
                                                                            fontWeight: '900',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            gap: '4px',
                                                                            textDecoration: 'none',
                                                                            boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)'
                                                                        }}
                                                                    >
                                                                        <Phone size={12} />
                                                                        <span>कॉल</span>
                                                                    </a>
                                                                    <a
                                                                        href={`https://wa.me/91${cleanMobile}?text=${encodeURIComponent(`नमस्कार ${t.driverName} जी, पोलिंग स्टेशन ${station.stationName} के वाहन प्रबंधन हेतु।`)}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        style={{
                                                                            flex: 1,
                                                                            background: '#25D366',
                                                                            color: 'white',
                                                                            padding: '6px 8px',
                                                                            borderRadius: '8px',
                                                                            fontSize: '11.5px',
                                                                            fontWeight: '900',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            gap: '4px',
                                                                            textDecoration: 'none',
                                                                            boxShadow: '0 2px 6px rgba(37, 211, 102, 0.25)'
                                                                        }}
                                                                    >
                                                                        <MessageSquare size={12} />
                                                                        <span>व्हाट्सएप</span>
                                                                    </a>
                                                                </>
                                                            )}
                                                            <button
                                                                onClick={() => handleOpenAssignModal(station, t)}
                                                                style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', padding: '6px', borderRadius: '8px', cursor: 'pointer', color: '#475569' }}
                                                                title="संपादित करें"
                                                            >
                                                                <Edit2 size={12} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(t.id)}
                                                                style={{ background: '#FFFFFF', border: '1px solid #FECACA', padding: '6px', borderRadius: '8px', cursor: 'pointer', color: '#DC2626' }}
                                                                title="हटाएं"
                                                            >
                                                                <Trash2 size={12} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            <button
                                                onClick={() => handleOpenAssignModal(station)}
                                                style={{
                                                    background: '#F1F5F9',
                                                    color: '#2563EB',
                                                    border: '1px dashed #BFDBFE',
                                                    padding: '6px',
                                                    borderRadius: '10px',
                                                    fontSize: '11.5px',
                                                    fontWeight: '900',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '4px',
                                                    marginTop: '2px'
                                                }}
                                            >
                                                <Plus size={13} />
                                                <span>+ एक और वाहन जोड़ें</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <div style={{
                                            background: '#FEF2F2',
                                            border: '1px dashed #FCA5A5',
                                            borderRadius: '14px',
                                            padding: '16px 12px',
                                            textAlign: 'center'
                                        }}>
                                            <div style={{ fontSize: '11.5px', color: '#991B1B', fontWeight: '800', marginBottom: '10px' }}>
                                                ⚠️ इस स्टेशन पर कोई वाहन नहीं है
                                            </div>
                                            <button
                                                onClick={() => handleOpenAssignModal(station)}
                                                style={{
                                                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                                    color: 'white',
                                                    border: 'none',
                                                    padding: '8px 16px',
                                                    borderRadius: '10px',
                                                    fontSize: '12px',
                                                    fontWeight: '900',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    boxShadow: '0 3px 8px rgba(37, 99, 235, 0.3)'
                                                }}
                                            >
                                                <Plus size={14} />
                                                <span>वाहन तैनात करें</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* 6. GORGEOUS 3D CLAY MODAL FORM */}
            {showModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.7)',
                    backdropFilter: 'blur(5px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '26px',
                        maxWidth: '520px',
                        width: '100%',
                        maxHeight: '92vh',
                        overflowY: 'auto',
                        padding: isMobile ? '20px' : '26px',
                        boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35)',
                        border: '2px solid #FFFFFF'
                    }}>
                        {/* Modal Header */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '12px',
                                    background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                }}>
                                    <Truck size={20} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: 0 }}>
                                        {editingItem ? 'वाहन व ड्राइवर संपादित करें' : 'पोलिंग स्टेशन पर नया वाहन जोड़ें'}
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#64748B', fontWeight: '700', margin: '2px 0 0 0' }}>
                                        वाहन व ड्राइवर सीधे पोलिंग स्टेशन से संबद्ध होंगे
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowModal(false)}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: '#F1F5F9',
                                    color: '#64748B',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    fontWeight: '900'
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleSubmitModal} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {/* Station Selector */}
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '6px' }}>
                                    🏢 पोलिंग स्टेशन चुनें *
                                </label>
                                <select
                                    value={formData.pollingStationName}
                                    onChange={(e) => {
                                        const sName = e.target.value;
                                        const matched = stations.find(s => s.stationName === sName);
                                        setFormData(prev => ({
                                            ...prev,
                                            pollingStationName: sName,
                                            boothNumbers: matched ? matched.boothNumbers.join(', ') : ''
                                        }));
                                    }}
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '11px 14px',
                                        borderRadius: '14px',
                                        border: '1.5px solid #CBD5E1',
                                        background: '#F8FAFC',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        color: '#0F172A',
                                        outline: 'none'
                                    }}
                                >
                                    <option value="">-- पोलिंग स्टेशन चुनें --</option>
                                    {stations.map(s => (
                                        <option key={s.stationName} value={s.stationName}>
                                            {s.stationName} ({s.boothsDisplay})
                                        </option>
                                    ))}
                                </select>
                                {formData.boothNumbers && (
                                    <div style={{ fontSize: '11px', color: '#1D4ED8', background: '#EFF6FF', padding: '4px 10px', borderRadius: '8px', marginTop: '6px', fontWeight: '800', display: 'inline-block' }}>
                                        🎪 संबद्ध बूथ: {formData.boothNumbers}
                                    </div>
                                )}
                            </div>

                            {/* Vehicle Type Selection (Clay Pills) */}
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '6px' }}>
                                    🚗 वाहन का प्रकार *
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px' }}>
                                    {VEHICLE_TYPES.map(vt => {
                                        const isSel = formData.vehicleType === vt.label;
                                        return (
                                            <button
                                                type="button"
                                                key={vt.label}
                                                onClick={() => {
                                                    let defaultCap = '4';
                                                    if (vt.label.includes('ई-रिक्शा') || vt.label.includes('वैन')) defaultCap = '5';
                                                    if (vt.label.includes('बोलेरो')) defaultCap = '7';
                                                    if (vt.label.includes('बस')) defaultCap = '25';
                                                    setFormData(prev => ({ ...prev, vehicleType: vt.label, capacity: defaultCap }));
                                                }}
                                                style={{
                                                    padding: '10px 8px',
                                                    borderRadius: '12px',
                                                    border: isSel ? '2px solid #2563EB' : '1.5px solid #E2E8F0',
                                                    background: isSel ? 'linear-gradient(135deg, #EFF6FF, #DBEAFE)' : '#FFFFFF',
                                                    color: isSel ? '#1D4ED8' : '#334155',
                                                    fontSize: '12px',
                                                    fontWeight: '900',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    boxShadow: isSel ? '0 4px 12px rgba(37, 99, 235, 0.2)' : 'none',
                                                    transition: 'all 0.15s'
                                                }}
                                            >
                                                <span style={{ fontSize: '20px' }}>{vt.icon}</span>
                                                <span style={{ whiteSpace: 'nowrap' }}>{vt.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Vehicle Number & Capacity */}
                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                        गाड़ी नंबर
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="उदा. UP 35 AB 1234"
                                        value={formData.vehicleNumber}
                                        onChange={(e) => setFormData(prev => ({ ...prev, vehicleNumber: e.target.value.toUpperCase() }))}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            borderRadius: '12px',
                                            border: '1.5px solid #CBD5E1',
                                            background: '#F8FAFC',
                                            fontSize: '13px',
                                            fontWeight: '800',
                                            fontFamily: 'monospace'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                        सीट क्षमता
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={formData.capacity}
                                        onChange={(e) => setFormData(prev => ({ ...prev, capacity: e.target.value }))}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            borderRadius: '12px',
                                            border: '1.5px solid #CBD5E1',
                                            background: '#F8FAFC',
                                            fontSize: '13px',
                                            fontWeight: '800'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Driver Name & Mobile */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                        ड्राइवर का नाम *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="उदा. सुरेश पाल"
                                        value={formData.driverName}
                                        onChange={(e) => setFormData(prev => ({ ...prev, driverName: e.target.value }))}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            borderRadius: '12px',
                                            border: '1.5px solid #CBD5E1',
                                            background: '#F8FAFC',
                                            fontSize: '13px',
                                            fontWeight: '800'
                                        }}
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                        ड्राइवर मोबाइल *
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        maxLength={10}
                                        placeholder="9876543210"
                                        value={formData.driverMobile}
                                        onChange={(e) => setFormData(prev => ({ ...prev, driverMobile: e.target.value.replace(/[^0-9]/g, '').slice(0, 10) }))}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            borderRadius: '12px',
                                            border: '1.5px solid #CBD5E1',
                                            background: '#F8FAFC',
                                            fontSize: '13px',
                                            fontWeight: '800'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Notes */}
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '900', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                    विशेष टिप्पणी / निर्देश (वैकल्पिक)
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="उदा. गांव कटघरा के बुजुर्ग व दिव्यांग मतदाताओं के लिए आरक्षित..."
                                    value={formData.notes}
                                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        borderRadius: '12px',
                                        border: '1.5px solid #CBD5E1',
                                        background: '#F8FAFC',
                                        fontSize: '12.5px',
                                        fontWeight: '700'
                                    }}
                                />
                            </div>

                            {/* Buttons */}
                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        borderRadius: '14px',
                                        border: '1.5px solid #E2E8F0',
                                        background: '#F8FAFC',
                                        color: '#475569',
                                        fontSize: '13px',
                                        fontWeight: '900',
                                        cursor: 'pointer'
                                    }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{
                                        flex: 2,
                                        padding: '12px',
                                        borderRadius: '14px',
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                        color: 'white',
                                        fontSize: '13.5px',
                                        fontWeight: '950',
                                        cursor: submitting ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>सेव हो रहा है...</span>
                                        </>
                                    ) : (
                                        <span>💾 वाहन सुरक्षित करें</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
