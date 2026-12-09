'use client';

import React, { useState, useEffect } from 'react';
import { Truck, Phone, MessageSquare, Building2, ChevronDown, ChevronUp } from 'lucide-react';
import { getBoothTransports } from '@/app/actions/transport';

interface BoothTransportCardProps {
    assemblyId: number | null | undefined;
    boothNumber: number | string | null | undefined;
    isMobile?: boolean;
}

const VEHICLE_ICONS: Record<string, string> = {
    'ऑटो रिक्शा': '🛺',
    'ई-रिक्शा': '🔋',
    'बोलेरो / जीप': '🚙',
    'मारुति वैन': '🚐',
    'मारुति वैन / ईको': '🚐',
    'कार': '🚗',
    'बस / ट्रैवलर': '🚌',
    'मोटरसाइकिल': '🏍️',
};

export default function BoothTransportCard({
    assemblyId,
    boothNumber,
    isMobile = false
}: BoothTransportCardProps) {
    const [transports, setTransports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);

    const bNum = boothNumber ? Number(boothNumber) : null;

    useEffect(() => {
        if (!bNum) {
            setLoading(false);
            return;
        }

        let isMounted = true;
        async function fetchTransport() {
            try {
                const res = await getBoothTransports(assemblyId || undefined, bNum || undefined);
                if (isMounted && res.success && Array.isArray(res.data) && res.data.length > 0) {
                    setTransports(res.data);
                }
            } catch (e) {
                console.error('Error fetching booth transport:', e);
            } finally {
                if (isMounted) setLoading(false);
            }
        }
        fetchTransport();
        return () => { isMounted = false; };
    }, [assemblyId, bNum]);

    if (loading || transports.length === 0) return null;

    const primary = transports[0];
    const stationName = primary.pollingStationName;

    return (
        <div style={{
            background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
            border: '1.5px solid #FCD34D',
            borderRadius: '20px',
            padding: isMobile ? '14px' : '16px 20px',
            marginBottom: '20px',
            boxShadow: '0 8px 20px -4px rgba(180, 83, 9, 0.12), inset 0 2px 2px #FFFFFF'
        }}>
            {/* Header info */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '10px',
                        background: 'linear-gradient(145deg, #F59E0B 0%, #D97706 100%)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 3px 8px rgba(217, 119, 6, 0.3)'
                    }}>
                        <Truck size={17} />
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '900', color: '#92400E', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                            पोलिंग स्टेशन वाहन व ड्राइवर
                        </div>
                        {stationName && (
                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#78350F' }}>
                                🏢 {stationName}
                            </div>
                        )}
                    </div>
                </div>

                {transports.length > 1 && (
                    <button
                        onClick={() => setExpanded(!expanded)}
                        style={{
                            background: '#FDE68A',
                            border: 'none',
                            color: '#78350F',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '11.5px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                        }}
                    >
                        <span>कुल {transports.length} वाहन</span>
                        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                )}
            </div>

            {/* List of Assigned Vehicles */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(expanded ? transports : [primary]).map((t: any) => {
                    const vIcon = VEHICLE_ICONS[t.vehicleType] || '🚙';
                    const cleanMobile = (t.driverMobile || '').replace(/[^0-9]/g, '').slice(-10);

                    return (
                        <div
                            key={t.id}
                            style={{
                                background: '#FFFFFF',
                                border: '1px solid #FDE68A',
                                borderRadius: '14px',
                                padding: '12px 14px',
                                display: 'flex',
                                flexDirection: isMobile ? 'column' : 'row',
                                alignItems: isMobile ? 'stretch' : 'center',
                                justifyContent: 'space-between',
                                gap: '10px'
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '16px' }}>{vIcon}</span>
                                    <span style={{ fontSize: '13.5px', fontWeight: '950', color: '#0F172A' }}>
                                        {t.vehicleType}
                                    </span>
                                    {t.vehicleNumber && (
                                        <span style={{ background: '#F1F5F9', color: '#0F172A', padding: '1px 6px', borderRadius: '6px', fontSize: '11px', fontWeight: '900', fontFamily: 'monospace' }}>
                                            {t.vehicleNumber}
                                        </span>
                                    )}
                                    <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                                        (क्षमता: {t.capacity || 4} सीट्स)
                                    </span>
                                </div>
                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#334155', marginTop: '3px' }}>
                                    चालक: <strong style={{ color: '#0F172A' }}>{t.driverName}</strong>
                                    {t.driverMobile && (
                                        <span style={{ color: '#64748B', fontWeight: '700', marginLeft: '6px' }}>
                                            · 📱 {t.driverMobile}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {cleanMobile && (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <a
                                        href={`tel:${cleanMobile}`}
                                        style={{
                                            flex: isMobile ? 1 : 'none',
                                            padding: '7px 12px',
                                            borderRadius: '10px',
                                            background: '#16A34A',
                                            color: 'white',
                                            fontWeight: '900',
                                            fontSize: '12px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '6px',
                                            textDecoration: 'none',
                                            boxShadow: '0 3px 8px rgba(22, 163, 74, 0.25)'
                                        }}
                                    >
                                        <Phone size={13} />
                                        <span>कॉल करें</span>
                                    </a>
                                    <a
                                        href={`https://wa.me/91${cleanMobile}?text=${encodeURIComponent(`नमस्कार ${t.driverName} जी, पोलिंग स्टेशन ${stationName || ''} (बूथ #${bNum}) पर मतदाता सहायता के संबंध में।`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            flex: isMobile ? 1 : 'none',
                                            padding: '7px 12px',
                                            borderRadius: '10px',
                                            background: '#25D366',
                                            color: 'white',
                                            fontWeight: '900',
                                            fontSize: '12px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '6px',
                                            textDecoration: 'none',
                                            boxShadow: '0 3px 8px rgba(37, 211, 102, 0.25)'
                                        }}
                                    >
                                        <MessageSquare size={13} />
                                        <span>व्हाट्सएप</span>
                                    </a>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
