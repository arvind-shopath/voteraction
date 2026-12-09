'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useView } from '@/context/ViewContext';
import { useSession } from '@/hooks/useSafeSession';
import { Activity, ArrowLeft } from 'lucide-react';
import CandidateWarRoom from './CandidateWarRoom';
import WorkerWarRoom from './WorkerWarRoom';
import CandidateSelector from './CandidateSelector';

export default function PollDayPage() {
    const router = useRouter();
    const { effectiveRole, effectiveWorkerType } = useView();
    const { data: session }: any = useSession();
    const [candidateName, setCandidateName] = useState('');
    const [assemblyName, setAssemblyName] = useState('');
    const [assemblyNumber, setAssemblyNumber] = useState<number | null>(null);
    const [selectedAssemblyId, setSelectedAssemblyId] = useState<number | null>(null);
    const [candidatesList, setCandidatesList] = useState<any[]>([]);

    const realRole = (session?.user as any)?.role;
    const realWorkerType = (session?.user as any)?.workerType;
    const userMobile = (session?.user as any)?.mobile;
    const isTransportIncharge = effectiveWorkerType === 'TRANSPORT_INCHARGE' || realWorkerType === 'TRANSPORT_INCHARGE' || userMobile === '0000000007';

    useEffect(() => {
        if (isTransportIncharge) {
            router.replace('/dashboard');
        }
    }, [isTransportIncharge, router]);

    const isAdmin = effectiveRole === 'ADMIN' || effectiveRole === 'SUPERADMIN' || realRole === 'ADMIN' || realRole === 'SUPERADMIN';

    // If candidate or worker, default to user's assigned assembly
    const userAssemblyId = session?.user?.assemblyId;
    const finalAssemblyId = isAdmin ? selectedAssemblyId : (userAssemblyId || selectedAssemblyId);

    const [mounted, setMounted] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        setMounted(true);
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Load candidate list for dropdown & header details if admin
    useEffect(() => {
        if (isAdmin) {
            fetch('/api/poll-day/candidates')
                .then(res => res.json())
                .then(data => {
                    if (data.candidates && Array.isArray(data.candidates)) {
                        setCandidatesList(data.candidates);
                    }
                })
                .catch(err => console.error("Failed to load candidates list", err));
        }
    }, [isAdmin]);

    // When an assembly is selected or assigned, update Candidate / Assembly info
    useEffect(() => {
        if (!finalAssemblyId) return;

        // Try finding in preloaded candidatesList first for instantaneous UI update
        const matched = candidatesList.find(c => c.assemblyId === finalAssemblyId);
        if (matched) {
            setCandidateName(matched.candidateName);
            setAssemblyName(matched.assemblyName);
            setAssemblyNumber(matched.assemblyNumber);
        } else {
            fetch(`/api/assembly/${finalAssemblyId}`)
                .then(res => res.json())
                .then(data => {
                    if (data.candidateName) setCandidateName(data.candidateName);
                    if (data.name) setAssemblyName(data.nameHindi || data.name);
                    if (data.number) setAssemblyNumber(data.number);
                })
                .catch(() => {});
        }
    }, [finalAssemblyId, candidatesList]);

    if (!mounted) return null;

    // 🔒 ADMIN ROUTE: ALWAYS show Candidate Selection first until an Admin selects a candidate!
    if (isAdmin && !selectedAssemblyId) {
        return (
            <CandidateSelector
                onSelect={(id) => {
                    setSelectedAssemblyId(id);
                }}
                lang="hi"
            />
        );
    }

    // Safety fallback: If neither selected nor assigned
    if (!finalAssemblyId) {
        return (
            <div style={{ textAlign: 'center', padding: '100px 20px' }}>
                <p style={{ color: '#64748B', fontWeight: '800' }}>कृपया वार रूम देखने के लिए पहले प्रत्याशी अथवा विधानसभा चुनें।</p>
                <button
                    onClick={() => setSelectedAssemblyId(null)}
                    style={{ marginTop: '16px', padding: '12px 24px', background: '#2563EB', color: 'white', borderRadius: '14px', border: 'none', fontWeight: '800', cursor: 'pointer' }}
                >
                    प्रत्याशी चयन पर जाएं
                </button>
            </div>
        );
    }

    return (
        <div style={{ paddingBottom: '80px', maxWidth: '1600px', margin: '0 auto', overflowX: 'hidden' }}>
            {/* Admin Switcher Bar */}
            {isAdmin && (
                <div style={{
                    background: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    borderRadius: '20px',
                    padding: isMobile ? '12px 16px' : '12px 24px',
                    marginBottom: '20px',
                    display: 'flex',
                    flexDirection: isMobile ? 'column' : 'row',
                    alignItems: isMobile ? 'stretch' : 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button
                            onClick={() => setSelectedAssemblyId(null)}
                            style={{
                                background: '#F1F5F9',
                                border: '1px solid #CBD5E1',
                                color: '#0F172A',
                                padding: '8px 16px',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontWeight: '800',
                                fontSize: '13px',
                                transition: 'all 0.2s'
                            }}
                        >
                            <ArrowLeft size={16} />
                            <span>प्रत्याशी सूची (वापस जाएं)</span>
                        </button>
                        <div style={{ height: '24px', width: '1px', background: '#E2E8F0' }} />
                        <div style={{ fontSize: '13px', color: '#64748B', fontWeight: '700' }}>
                            सक्रिय वॉर रूम: <span style={{ color: '#0F172A', fontWeight: '900' }}>{candidateName || 'प्रत्याशी'}</span>
                            {assemblyNumber && ` (#${assemblyNumber} ${assemblyName})`}
                        </div>
                    </div>

                    {/* Quick Candidate Switcher Dropdown */}
                    {candidatesList.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '800' }}>प्रत्याशी बदलें:</span>
                            <select
                                value={finalAssemblyId || ''}
                                onChange={(e) => {
                                    const val = parseInt(e.target.value);
                                    if (val) setSelectedAssemblyId(val);
                                }}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #CBD5E1',
                                    background: 'white',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    color: '#0F172A',
                                    cursor: 'pointer',
                                    outline: 'none'
                                }}
                            >
                                {candidatesList.map(c => (
                                    <option key={c.assemblyId} value={c.assemblyId}>
                                        {c.candidateName} (#{c.assemblyNumber} {c.assemblyName})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            )}

            {/* Route to appropriate War Room */}
            {(() => {
                if (isTransportIncharge) return null;
                const currentRole = effectiveRole || (session?.user as any)?.role;
                const currentWorkerType = effectiveWorkerType || (session?.user as any)?.workerType;
                const isWorker = (currentRole === 'WORKER' || currentRole === 'BOOTH_MANAGER' || currentRole === 'PANNA_PRAMUKH' || currentRole === 'VOLUNTEER')
                    && currentWorkerType !== 'SOCIAL_MEDIA_INCHARGE';

                if (isWorker) {
                    return <WorkerWarRoom boothNumber={session?.user?.boothNumber || 1} assemblyId={finalAssemblyId} />;
                }
                return <CandidateWarRoom assemblyId={finalAssemblyId} />;
            })()}

            <style jsx global>{`
                @keyframes pulse-live {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.2); opacity: 0.7; }
                    100% { transform: scale(1); opacity: 1; }
                }
            `}</style>
        </div>
    );
}
