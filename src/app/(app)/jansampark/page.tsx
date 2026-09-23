'use client';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import CandidateJansamparkView from './CandidateView';
import WorkerJansamparkView from './WorkerView';

export default function JansamparkPage() {
    const { data: session }: any = useSession();
    const { effectiveRole, effectiveWorkerType, simulationPersona } = useView();
    const storedAsmId = typeof window !== 'undefined' ? localStorage.getItem('va_active_assembly_id') : null;
    const assemblyId = Number((simulationPersona as any)?.assemblyId || (session?.user as any)?.assemblyId || (storedAsmId ? parseInt(storedAsmId) : 14));
    const isWorker = effectiveRole === 'WORKER';

    return (
        <div style={{ background: 'transparent', minHeight: '100vh', padding: '24px', paddingBottom: '100px' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                {isWorker ? (
                    <WorkerJansamparkView assemblyId={assemblyId} workerType={effectiveWorkerType || 'FIELD'} />
                ) : (
                    <CandidateJansamparkView assemblyId={assemblyId} />
                )}
            </div>
        </div>
    );
}
