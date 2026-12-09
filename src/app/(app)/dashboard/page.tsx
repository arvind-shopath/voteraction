'use client';

/* 🔒 LOCKED BY USER */
import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useRouter } from 'next/navigation';
import { useView } from '@/context/ViewContext';
import { getAssemblies, getUsers } from '@/app/actions/admin';
import dynamic from 'next/dynamic';
import AppLoadingScreen from '@/components/AppLoadingScreen';

const BoothDashboardView = dynamic(() => import('./BoothDashboardView'), {
  loading: () => <AppLoadingScreen text="डैशबोर्ड लोड हो रहा है..." />
});
const PannaDashboardView = dynamic(() => import('./PannaDashboardView'), {
  loading: () => <AppLoadingScreen text="डैशबोर्ड लोड हो रहा है..." />
});
const CandidateDashboardView = dynamic(() => import('./CandidateDashboardView'), {
  loading: () => <AppLoadingScreen text="डैशबोर्ड लोड हो रहा है..." />
});
const SocialDashboardView = dynamic(() => import('./SocialDashboardView'), {
  loading: () => <AppLoadingScreen text="डैशबोर्ड लोड हो रहा है..." />
});
const StationDashboardView = dynamic(() => import('./StationDashboardView'), {
  loading: () => <AppLoadingScreen text="डैशबोर्ड लोड हो रहा है..." />
});
const TransportDashboardView = dynamic(() => import('./TransportDashboardView'), {
  loading: () => <AppLoadingScreen text="ट्रांसपोर्ट डैशबोर्ड लोड हो रहा है..." />
});

// ─── Helper: Get assemblyId from every possible source ───
function resolveAssemblyId(currentUser: any): number | null {
  if (currentUser?.assemblyId) return Number(currentUser.assemblyId);
  try {
    const directAsm = localStorage.getItem('va_active_assembly_id');
    if (directAsm && !isNaN(Number(directAsm)) && Number(directAsm) > 0) return Number(directAsm);
    const cached = localStorage.getItem('va_cached_session');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed?.user?.assemblyId) return Number(parsed.user.assemblyId);
    }
  } catch (e) {}
  return 21; // Candidate default (Bhagwantnagar 166)
}

// ─── Helper: Get assembly data from cache ───
function getCachedAssemblies(): any[] {
  try {
    const cached = localStorage.getItem('va_cached_assemblies');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return [];
}

// ─── Helper: Get assembly name from cache when assemblies list is empty ───
function resolveAssemblyName(currentUser: any, assemblyId: number | null): { name: string; number: string | null } {
  const targetId = assemblyId || 21;

  // 1. If currentUser session has matching assemblyId
  if (currentUser?.assemblyName && Number(currentUser?.assemblyId) === targetId) {
    return { name: currentUser.assemblyName, number: currentUser.assemblyNumber || null };
  }

  // 2. Try from cached assemblies matching THIS exact targetId
  const assemblies = getCachedAssemblies();
  const found = assemblies.find((a: any) => a.id === targetId || a.number === targetId);
  if (found) return { name: found.nameHindi || found.name, number: found.number ? String(found.number) : null };

  // 3. Try from localStorage ONLY if stored ID matches targetId
  try {
    const storedId = localStorage.getItem('va_active_assembly_id');
    if (storedId && Number(storedId) === targetId) {
      const localName = localStorage.getItem('va_active_assembly_name');
      const localNum = localStorage.getItem('va_active_assembly_number');
      if (localName) return { name: localName, number: localNum || null };
    }
  } catch (e) {}

  // 4. Default: Bhagwantnagar (166)
  return { name: 'भगवंतनगर', number: '166' };
}

export default function Dashboard() {
  const { data: session }: any = useSession();
  const { effectiveRole, effectiveWorkerType, setEffectiveRole } = useView();
  const router = useRouter();
  const currentUser = session?.user as any;
  const realRole = currentUser?.role || 'CANDIDATE';
  const role = realRole === 'SUPERADMIN' ? (effectiveRole || realRole) : realRole;
  const userId = Number(currentUser?.id);
  const canSwitch = realRole === 'SUPERADMIN';
  const isGlobalDisplay = false;

  // ─── INSTANT INIT: Set assemblyId immediately from session/cache ───
  // This ensures dashboard NEVER shows LOADING screen forever offline
  const [selectedAssemblyId, setSelectedAssemblyId] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    return resolveAssemblyId(currentUser);
  });
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(() => {
    return currentUser?.campaignId ? Number(currentUser.campaignId) : null;
  });
  const [assemblies, setAssemblies] = useState<any[]>(() => {
    if (typeof window === 'undefined') return [];
    return getCachedAssemblies();
  });
  const [candidateUsers, setCandidateUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<'hi' | 'en'>('hi');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang') as 'hi' | 'en' || 'hi';
    setLang(savedLang);

    // Re-resolve assemblyId after session hydrates
    const asmId = resolveAssemblyId(currentUser);
    if (asmId) setSelectedAssemblyId(asmId);
    if (currentUser?.campaignId) setSelectedCampaignId(Number(currentUser.campaignId));

    // Load cached assemblies first for instant display
    const cachedList = getCachedAssemblies();
    if (cachedList.length > 0) {
      setAssemblies(cachedList);
      setLoading(false);
    }

    // Fetch fresh assemblies from server (will fail gracefully if offline)
    getAssemblies()
      .then((aData) => {
        const list = aData || [];
        if (list.length > 0) {
          setAssemblies(list);
          // Cache for offline use
          try { localStorage.setItem('va_cached_assemblies', JSON.stringify(list)); } catch (e) {}
        }
        // Always confirm assemblyId from session
        const freshAsmId = resolveAssemblyId(currentUser);
        if (freshAsmId) {
          setSelectedAssemblyId(freshAsmId);
        } else if (list.length > 0) {
          setSelectedAssemblyId(list[0].id);
        }
      })
      .catch(() => {
        // Offline: already handled by cached data above
      })
      .finally(() => setLoading(false));

    if (canSwitch) {
      getUsers().then((uData) => {
        setCandidateUsers(uData ? uData.filter((u: any) => u.role === 'CANDIDATE') : []);
      }).catch(console.error);
    }
  }, [canSwitch, currentUser]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Dynamic Theme Logic
  useEffect(() => {
    if (selectedAssemblyId && assemblies.length > 0) {
      const assembly = assemblies.find(a => a.id === selectedAssemblyId);
      if (assembly?.themeColor) {
        document.documentElement.style.setProperty('--primary-bg', assembly.themeColor);
      }
    }
  }, [selectedAssemblyId, assemblies]);

  // ─── OFFLINE GUARD: Never show loading forever ───
  // assemblyId from session/cache is always available — no need to wait for server
  if (!selectedAssemblyId) return <AppLoadingScreen text="LOADING" />;

  // View Selection Logic
  const activeRole = role;
  const sessionWorkerType = currentUser?.workerType;
  const workerType = (realRole === 'SUPERADMIN' ? effectiveWorkerType : null) || sessionWorkerType;

  const isBoothIncharge = activeRole === 'WORKER' && workerType === 'BOOTH_MANAGER';
  const isPP = activeRole === 'WORKER' && workerType === 'PANNA_PRAMUKH';
  const isSocialMedia = activeRole === 'WORKER' && (workerType === 'SOCIAL_MEDIA_INCHARGE' || workerType === 'SOCIAL_MEDIA');
  const isStationIncharge = activeRole === 'WORKER' && workerType === 'POLLING_STATION_INCHARGE';

  // Build a synthetic "cached assembly" for offline heading display
  const resolvedAssemblyInfo = resolveAssemblyName(currentUser, selectedAssemblyId);
  const cachedAssemblyForHeading = assemblies.find(a => a.id === selectedAssemblyId) || (
    resolvedAssemblyInfo.name
      ? { id: selectedAssemblyId, name: resolvedAssemblyInfo.name, nameHindi: resolvedAssemblyInfo.name, number: resolvedAssemblyInfo.number }
      : null
  );
  const assembliesForView = cachedAssemblyForHeading && assemblies.every(a => a.id !== cachedAssemblyForHeading.id)
    ? [...assemblies, cachedAssemblyForHeading]
    : assemblies;

  if (isStationIncharge) {
    return (
      <StationDashboardView
        currentUser={currentUser}
        assemblyId={selectedAssemblyId}
        assemblyName={assembliesForView.find(a => a.id === selectedAssemblyId)?.nameHindi || assembliesForView.find(a => a.id === selectedAssemblyId)?.name}
        isMobile={isMobile}
        lang={lang}
      />
    );
  }

  if (isSocialMedia) {
    return (
      <SocialDashboardView
        currentUser={currentUser}
        assemblyId={selectedAssemblyId}
        assemblyName={assembliesForView.find(a => a.id === selectedAssemblyId)?.nameHindi || assembliesForView.find(a => a.id === selectedAssemblyId)?.name}
        isMobile={isMobile}
        lang={lang}
      />
    );
  }

  if (isBoothIncharge) {
    return (
      <BoothDashboardView
        userId={userId}
        lang={lang}
        assemblyId={selectedAssemblyId}
        isMobile={isMobile}
        assemblyName={assembliesForView.find(a => a.id === selectedAssemblyId)?.nameHindi || assembliesForView.find(a => a.id === selectedAssemblyId)?.name}
      />
    );
  }

  if (isPP) {
    return (
      <PannaDashboardView
        userId={userId}
        lang={lang}
        assemblyId={selectedAssemblyId}
        isMobile={isMobile}
        assemblyName={assembliesForView.find(a => a.id === selectedAssemblyId)?.nameHindi || assembliesForView.find(a => a.id === selectedAssemblyId)?.name}
      />
    );
  }

  const isTransportIncharge = activeRole === 'WORKER' && workerType === 'TRANSPORT_INCHARGE';
  if (isTransportIncharge) {
    return (
      <TransportDashboardView
        currentUser={session?.user}
        assemblyId={selectedAssemblyId}
        assemblyName={assembliesForView.find(a => a.id === selectedAssemblyId)?.nameHindi || assembliesForView.find(a => a.id === selectedAssemblyId)?.name}
        isMobile={isMobile}
        lang={lang}
      />
    );
  }

  // ─── Ground / Field / Volunteer workers ───
  // These worker types have no assigned page voters and no candidate-level
  // analytics, so PannaDashboardView and CandidateDashboardView both error.
  // Redirect them to their primary work area: Jansampark.
  const isGroundWorker =
    activeRole === 'WORKER' &&
    (workerType === 'FIELD' || workerType === 'GROUND' || workerType === 'VOLUNTEER');
  if (isGroundWorker) {
    router.replace('/jansampark');
    return <AppLoadingScreen text="LOADING" />;
  }

  return (
    <CandidateDashboardView
      role={role}
      selectedAssemblyId={selectedAssemblyId}
      selectedCampaignId={selectedCampaignId}
      setSelectedAssemblyId={setSelectedAssemblyId}
      setSelectedCampaignId={setSelectedCampaignId}
      assemblies={assembliesForView}
      candidateUsers={candidateUsers}
      canSwitch={canSwitch}
      isGlobalDisplay={isGlobalDisplay}
      lang={lang}
      isMobile={isMobile}
      currentUser={currentUser}
      setEffectiveRole={setEffectiveRole}
      effectiveRole={effectiveRole}
      realRole={realRole}
    />
  );
}
