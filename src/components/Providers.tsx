'use client';

import { SessionProvider } from "next-auth/react";
import { ViewProvider } from "@/context/ViewContext";

export function Providers({ children, session }: { children: React.ReactNode; session?: any }) {
    return (
        <SessionProvider session={session} refetchOnWindowFocus={false} refetchWhenOffline={false}>
            <ViewProvider>
                {children}
            </ViewProvider>
        </SessionProvider>
    );
}
