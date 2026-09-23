'use client';

import React from 'react';

export default function PageTransitionWrapper({ children }: { children: React.ReactNode }) {
    return (
        <div style={{ width: '100%', minHeight: '100%', position: 'relative' }}>
            {children}
        </div>
    );
}
