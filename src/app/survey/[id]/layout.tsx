import type { Metadata } from 'next';
import { prisma as prismaClient } from '@/lib/prisma';

const prisma = prismaClient as any;

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const params = await props.params;
    const surveyId = parseInt(params.id);

    try {
        const survey = await prisma.pollSurvey.findUnique({
            where: { id: surveyId },
            include: { assembly: true }
        });

        if (!survey) {
            return {
                title: '📊 जनमत सर्वे 2026 | Voteraction',
                description: 'विधानसभा चुनाव 2026 जनमत सर्वे - अपनी राय दर्ज करें।'
            };
        }

        const title = `📊 जनमत सर्वे: ${survey.question}`;
        const description = `आगामी विधानसभा चुनाव 2026 (${survey.assembly?.nameHindi || 'विधानसभा'}) में अपनी राय दें और लाइव नतीजे देखें!`;
        const imageUrl = survey.assembly?.candidateImageUrl || survey.assembly?.logoUrl || '/icon.png';

        return {
            title,
            description,
            openGraph: {
                title,
                description,
                type: 'website',
                images: [
                    {
                        url: imageUrl,
                        width: 1200,
                        height: 630,
                        alt: title
                    }
                ]
            },
            twitter: {
                card: 'summary_large_image',
                title,
                description,
                images: [imageUrl]
            }
        };
    } catch {
        return {
            title: '📊 जनमत सर्वे 2026 | Voteraction',
            description: 'विधानसभा चुनाव 2026 जनमत सर्वे - अपनी राय दर्ज करें।'
        };
    }
}

export default function SurveyLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
