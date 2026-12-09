import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
    const isLoggedIn = !!req.auth;
    const { nextUrl } = req;
    const pathname = nextUrl.pathname;
    const userRole = (req.auth?.user as any)?.role;

    // Direct bypass for Static Assets, Service Worker, Manifest, and Public pages
    if (
        pathname === '/sw.js' ||
        pathname === '/manifest.json' ||
        pathname === '/manifest.webmanifest' ||
        pathname === '/favicon.ico' ||
        pathname.endsWith('.png') ||
        pathname.endsWith('.jpg') ||
        pathname.endsWith('.jpeg') ||
        pathname.endsWith('.svg') ||
        pathname.endsWith('.webp') ||
        pathname.endsWith('.ico') ||
        pathname.endsWith('.js') ||
        pathname.endsWith('.css') ||
        pathname.endsWith('.json') ||
        pathname.endsWith('.xml') ||
        pathname.endsWith('.txt') ||
        pathname.endsWith('.exe') ||
        pathname.endsWith('.apk') ||
        pathname === '/sitemap.xml' ||
        pathname === '/robots.txt' ||
        pathname === '/llms.txt' ||
        pathname === '/llms-full.txt' ||
        pathname === '/evm' ||
        pathname.startsWith('/evm') ||
        pathname === '/deck' ||
        pathname.startsWith('/deck') ||
        pathname === '/presentation' ||
        pathname.startsWith('/presentation') ||
        pathname.startsWith('/icons/') ||
        pathname === '/apps' ||
        pathname.startsWith('/apps/') ||
        pathname.startsWith('/apps') ||
        pathname === '/pricing' ||
        pathname.startsWith('/pricing') ||
        pathname === '/contact' ||
        pathname.startsWith('/contact') ||
        pathname === '/demo' ||
        pathname.startsWith('/demo') ||
        pathname === '/blog' ||
        pathname.startsWith('/blog/') ||
        pathname.startsWith('/uploads/') ||
        pathname === '/' ||
        pathname.startsWith('/newhome') ||
        pathname === '/login' ||
        pathname === '/offline' ||
        pathname.startsWith('/listen') ||
        pathname.startsWith('/survey') ||
        pathname.startsWith('/privacy') ||
        pathname.startsWith('/terms-conditions') ||
        pathname.startsWith('/maintenance') ||
        pathname === '/pending' ||
        pathname === '/pending-assembly'
    ) {
        return NextResponse.next();
    }

    // Redirect unauthenticated users
    if (!isLoggedIn) {
        const loginUrl = new URL('/login', nextUrl);
        loginUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(loginUrl);
    }

    // Redirect /voters/import to /voters/data-import
    if (pathname === '/voters/import') {
        return NextResponse.redirect(new URL("/voters/data-import", nextUrl));
    }

    // Strict Admin Route Protection
    if (pathname.startsWith('/admin')) {
        if (userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
            return NextResponse.redirect(new URL('/dashboard', nextUrl));
        }
    }

    // Non-admins check status & assemblyId
    if (userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
        const userStatus = (req.auth?.user as any)?.status;
        if (userStatus?.toLowerCase() !== 'active') {
            return NextResponse.redirect(new URL('/pending', nextUrl));
        }
        if (!(req.auth?.user as any)?.assemblyId) {
            return NextResponse.redirect(new URL('/pending-assembly', nextUrl));
        }
    }

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-url', pathname);

    return NextResponse.next({
        request: {
            headers: requestHeaders,
        }
    });
});

export const config = {
    matcher: [
        '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|exe|apk)).*)',
    ],
};
