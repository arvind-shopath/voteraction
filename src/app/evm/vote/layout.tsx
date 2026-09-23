// Layout is clean — generateMetadata is handled in page.tsx (server component)
// PERMANENT FIX: Next.js only passes searchParams to page.tsx, not layout.tsx
export default function EvmVoteLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
