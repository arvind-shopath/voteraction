import { NextResponse } from 'next/server';

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform') || 'win';
    const currentVersion = searchParams.get('version') || '1.0.0';

    const latestVersion = '1.2.0';
    const hasUpdate = currentVersion !== latestVersion;

    const baseHost = 'https://voteraction.thefreelance.in';

    return NextResponse.json({
        hasUpdate,
        latestVersion,
        currentVersion,
        platform,
        downloadUrl: platform === 'android'
            ? `${baseHost}/apps/voteraction.apk`
            : `${baseHost}/apps/voteraction_setup.exe`,
        releaseNotes: 'ऑटोमैटिक ओवर-द-एयर (OTA) अपडेट्स एवं ऑफलाइन सिंक फीचर्स जोड़े गए।',
        pubDate: new Date().toISOString()
    });
}
