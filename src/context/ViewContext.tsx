'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSession } from '@/hooks/useSafeSession';

interface SimulationPersona {
    role?: string;
    assemblyId?: number | string;
    name?: string;
    image?: string;
    [key: string]: any;
}

interface ViewContextType {
    effectiveRole: string | null;
    effectiveWorkerType: string | null;
    simulationPersona: SimulationPersona | null;
    isSimulating: boolean;
    setEffectiveRole: (role: string | null, workerType?: string | null, persona?: any, redirectPath?: string) => void;
}

const ViewContext = createContext<ViewContextType | undefined>(undefined);

function setCookie(name: string, value: string, days = 365) {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

function deleteCookie(name: string) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

export function ViewProvider({ children }: { children: ReactNode }) {
    const { data: session } = useSession();
    const user = session?.user as any;

    const [effectiveRole, setEffectiveRoleState] = useState<string | null>(null);
    const [effectiveWorkerType, setEffectiveWorkerType] = useState<string | null>(null);
    const [simulationPersona, setSimulationPersona] = useState<SimulationPersona | null>(null);

    // Hydrate from localStorage on mount (client only)
    useEffect(() => {
        try {
            const storedRole = localStorage.getItem('effectiveRole');
            const storedWorkerType = localStorage.getItem('effectiveWorkerType');
            const storedPersona = localStorage.getItem('simulationPersona');

            if (storedRole) setEffectiveRoleState(storedRole);
            if (storedWorkerType) setEffectiveWorkerType(storedWorkerType);
            if (storedPersona) {
                try {
                    setSimulationPersona(JSON.parse(storedPersona));
                } catch {}
            }
        } catch {}
    }, []);

    // When session loads, reset effective role for non-SUPERADMIN users
    useEffect(() => {
        if (!user) return;
        if (user.role !== 'SUPERADMIN') {
            // Non-superadmin users should never have an effective role override
            setEffectiveRoleState(null);
            setEffectiveWorkerType(null);
            setSimulationPersona(null);
            try {
                localStorage.removeItem('effectiveRole');
                localStorage.removeItem('effectiveWorkerType');
                localStorage.removeItem('simulationPersona');
            } catch {}
            deleteCookie('effectiveRole');
            deleteCookie('effectiveWorkerType');
            deleteCookie('simulationPersona');
        }
    }, [user?.role]);

    const setEffectiveRole = (
        role: string | null,
        workerType?: string | null,
        persona?: any,
        redirectPath?: string
    ) => {
        setEffectiveRoleState(role);
        setEffectiveWorkerType(workerType ?? null);
        setSimulationPersona(persona ?? null);

        try {
            if (role) {
                localStorage.setItem('effectiveRole', role);
                setCookie('effectiveRole', role);
            } else {
                localStorage.removeItem('effectiveRole');
                deleteCookie('effectiveRole');
            }

            if (workerType) {
                localStorage.setItem('effectiveWorkerType', workerType);
                setCookie('effectiveWorkerType', workerType);
            } else {
                localStorage.removeItem('effectiveWorkerType');
                deleteCookie('effectiveWorkerType');
            }

            if (persona) {
                const personaStr = JSON.stringify(persona);
                localStorage.setItem('simulationPersona', personaStr);
                setCookie('simulationPersona', personaStr);
            } else {
                localStorage.removeItem('simulationPersona');
                deleteCookie('simulationPersona');
            }

            if (redirectPath && typeof window !== 'undefined') {
                window.location.href = redirectPath;
            }
        } catch {}
    };

    const isSimulating = !!(effectiveRole || simulationPersona);

    return (
        <ViewContext.Provider
            value={{
                effectiveRole,
                effectiveWorkerType,
                simulationPersona,
                isSimulating,
                setEffectiveRole,
            }}
        >
            {children}
        </ViewContext.Provider>
    );
}

const defaultViewContext: ViewContextType = {
    effectiveRole: null,
    effectiveWorkerType: null,
    simulationPersona: null,
    isSimulating: false,
    setEffectiveRole: () => {},
};

export function useView(): ViewContextType {
    const context = useContext(ViewContext);
    return context || defaultViewContext;
}

export default ViewContext;
