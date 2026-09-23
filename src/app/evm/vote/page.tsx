// SERVER COMPONENT - generateMetadata gets proper searchParams here
// PERMANENT FIX: Next.js App Router only passes searchParams to page.tsx, not layout.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { prisma as prismaClient } from '@/lib/prisma';
import EvmVoteClientPage from './_EvmVoteClient';

const prisma = prismaClient as any;
const BASE_URL = 'https://voteraction.thefreelance.in';
const EVM_OG_IMAGE = `${BASE_URL}/evm-og-preview.jpg`;

export async function generateMetadata(
    props: { searchParams: Promise<{ mode?: string; c?: string; cand?: string }> }
): Promise<Metadata> {
    const sp = await props.searchParams;

    if (sp.mode === 'master') {
        const title = 'DEMO EVM | Voteraction - Demo EVM par Matdan Abhyas Karen';
        const description = 'Voteraction ki Demo EVM machine par vote dene ka live abhyas karen.';
        return {
            title,
            description,
            openGraph: {
                title, description, type: 'website',
                url: `${BASE_URL}/evm/vote?mode=master`,
                siteName: 'Voteraction',
                images: [{ url: EVM_OG_IMAGE, width: 1200, height: 630, alt: 'Demo EVM', type: 'image/jpeg' }]
            },
            twitter: { card: 'summary_large_image', title, description, images: [EVM_OG_IMAGE] }
        };
    }

    try {
        const assemblyId = sp.c ? parseInt(sp.c) || 14 : 14;
        const candidateId = sp.cand ? parseInt(sp.cand) : undefined;

        const config = candidateId
            ? await prisma.evmConfig.findFirst({ where: { candidateId }, include: { assembly: true } })
            : await prisma.evmConfig.findFirst({ where: { assemblyId }, include: { assembly: true } });

        if (!config) throw new Error('No config');

        const candName = config.candidateName || config.assembly?.candidateName || 'Pratyashi';
        const partyName = config.partyName || config.assembly?.party || 'Party';
        const num = config.candidateNumber || 2;
        const assemblyName = config.assembly?.nameHindi || 'Vidhansabha';
        const title = `EVM Demo: ${candName} (${partyName})`;
        const description = `${assemblyName} se kramank #${num} par button dabakar matdan ka abhyas karen!`;

        const rawImg = config.assembly?.candidateImageUrl || config.assembly?.logoUrl || null;
        const imageUrl = rawImg
            ? (rawImg.startsWith('http') ? rawImg : `${BASE_URL}${rawImg}`)
            : EVM_OG_IMAGE;

        return {
            title, description,
            openGraph: {
                title, description, type: 'website',
                url: `${BASE_URL}/evm/vote?c=${assemblyId}`,
                siteName: 'Voteraction',
                images: [{ url: imageUrl, width: 1200, height: 630, alt: title }]
            },
            twitter: { card: 'summary_large_image', title, description, images: [imageUrl] }
        };
    } catch {
        return {
            title: 'EVM Demo | Voteraction',
            description: 'EVM machine par vote dene ka live abhyas karen.',
            openGraph: { images: [{ url: EVM_OG_IMAGE, width: 1200, height: 630 }] }
        };
    }
}

export default function EvmPublicVotePage() {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>EVM load ho raha hai...</div>}>
            <EvmVoteClientPage />
        </Suspense>
    );
}
