import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect('/login');
    }

    const cookieStore = await cookies();
    const effectiveRole = cookieStore.get('effectiveRole')?.value || (session.user as any)?.role;

    if (effectiveRole !== 'SUPERADMIN' && effectiveRole !== 'ADMIN') {
        redirect('/dashboard');
    }

    return <>{children}</>;
}
