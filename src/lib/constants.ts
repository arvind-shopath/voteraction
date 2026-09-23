const BASE_PARTY_CONFIG: Record<string, { color: string; logo: string; nameEn: string; symbol: string }> = {
    'भाजपा (BJP)': { color: '#EA580C', logo: '/logos/bjp.png', nameEn: 'BJP', symbol: '🪷' },
    'भारतीय जनता पार्टी (BJP)': { color: '#EA580C', logo: '/logos/bjp.png', nameEn: 'BJP', symbol: '🪷' },
    'सपा (SP)': { color: '#DC2626', logo: '/logos/sp.png', nameEn: 'SP', symbol: '🚲' },
    'समाजवादी पार्टी (SP)': { color: '#DC2626', logo: '/logos/sp.png', nameEn: 'SP', symbol: '🚲' },
    'बसपा (BSP)': { color: '#2563EB', logo: '/logos/bsp.avif', nameEn: 'BSP', symbol: '🐘' },
    'बहुजन समाज पार्टी (BSP)': { color: '#2563EB', logo: '/logos/bsp.avif', nameEn: 'BSP', symbol: '🐘' },
    'कांग्रेस (INC)': { color: '#16A34A', logo: '/logos/inc.png', nameEn: 'INC', symbol: '✋' },
    'भारतीय राष्ट्रीय कांग्रेस (INC)': { color: '#16A34A', logo: '/logos/inc.png', nameEn: 'INC', symbol: '✋' },
    'रालोद (RLD)': { color: '#0D9488', logo: '/logos/rld.png', nameEn: 'RLD', symbol: '🚜' },
    'राष्ट्रीय लोकदल (RLD)': { color: '#0D9488', logo: '/logos/rld.png', nameEn: 'RLD', symbol: '🚜' },
    'आप (AAP)': { color: '#0284C7', logo: '/logos/aap.png', nameEn: 'AAP', symbol: '🧹' },
    'आम आदमी पार्टी (AAP)': { color: '#0284C7', logo: '/logos/aap.png', nameEn: 'AAP', symbol: '🧹' },
    'सुभासपा (SBSP)': { color: '#CA8A04', logo: '/logos/sbsp.png', nameEn: 'SBSP', symbol: '🔑' },
    'निर्दलीय (IND)': { color: '#64748B', logo: '', nameEn: 'IND', symbol: '🗳️' },
    'अन्य (Others)': { color: '#94A3B8', logo: '', nameEn: 'Others', symbol: '👤' }
};

export const PARTY_CONFIG: Record<string, { color: string; logo: string; nameEn: string; symbol: string }> = {
    ...BASE_PARTY_CONFIG,
    // Add short name aliases for better mapping from historical data
    'भाजपा': BASE_PARTY_CONFIG['भाजपा (BJP)'],
    'भारतीय जनता पार्टी': BASE_PARTY_CONFIG['भाजपा (BJP)'],
    'सपा': BASE_PARTY_CONFIG['सपा (SP)'],
    'समाजवादी पार्टी': BASE_PARTY_CONFIG['सपा (SP)'],
    'बसपा': BASE_PARTY_CONFIG['बसपा (BSP)'],
    'बहुजन समाज पार्टी': BASE_PARTY_CONFIG['बसपा (BSP)'],
    'कांग्रेस': BASE_PARTY_CONFIG['कांग्रेस (INC)'],
    'रालोद': BASE_PARTY_CONFIG['रालोद (RLD)'],
    'आप': BASE_PARTY_CONFIG['आप (AAP)'],
    'सुभासपा': BASE_PARTY_CONFIG['सुभासपा (SBSP)'],
    'निर्दलीय': BASE_PARTY_CONFIG['निर्दलीय (IND)'],
    'अन्य': BASE_PARTY_CONFIG['अन्य (Others)']
};

export const PARTIES = [
    'समाजवादी पार्टी (SP)',
    'भारतीय जनता पार्टी (BJP)',
    'बहुजन समाज पार्टी (BSP)',
    'भारतीय राष्ट्रीय कांग्रेस (INC)',
    'राष्ट्रीय लोकदल (RLD)',
    'आम आदमी पार्टी (AAP)',
    'सुभासपा (SBSP)',
    'निर्दलीय (IND)',
    'अन्य (Others)'
];
