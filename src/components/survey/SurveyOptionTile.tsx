'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { SurveyOptionItem } from '@/app/actions/survey';

interface SurveyOptionTileProps {
    option: SurveyOptionItem;
    isSelected: boolean;
    onSelect: () => void;
    disabled?: boolean;
}

export const SurveyOptionTile: React.FC<SurveyOptionTileProps> = ({
    option,
    isSelected,
    onSelect,
    disabled = false
}) => {
    const hasPhoto = Boolean(option.photoUrl && option.photoUrl.trim().length > 0);
    const hasLogo = Boolean(option.partyLogoUrl && option.partyLogoUrl.trim().length > 0);
    const isLogoImage = hasLogo && (
        option.partyLogoUrl!.startsWith('http') ||
        option.partyLogoUrl!.startsWith('/') ||
        option.partyLogoUrl!.startsWith('data:')
    );

    const themeColor = option.color || '#3B82F6';

    return (
        <div
            onClick={() => {
                if (!disabled) onSelect();
            }}
            style={{
                background: isSelected
                    ? `linear-gradient(135deg, ${themeColor}33 0%, #0F172A 100%)`
                    : 'linear-gradient(135deg, rgba(30, 41, 59, 0.75) 0%, rgba(15, 23, 42, 0.85) 100%)',
                border: isSelected ? `2.5px solid ${themeColor}` : '1.5px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '18px',
                padding: hasPhoto ? '12px' : '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                cursor: disabled ? 'default' : 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: isSelected
                    ? `0 0 20px ${themeColor}40, inset 0 1px 2px rgba(255, 255, 255, 0.2)`
                    : '0 4px 12px rgba(0, 0, 0, 0.3)',
                transform: isSelected ? 'scale(1.02)' : 'none',
                userSelect: 'none'
            }}
        >
            {/* 1. PHOTO BLOCK (SHOWN ONLY IF PHOTO IS PROVIDED) */}
            {hasPhoto && (
                <div style={{ position: 'relative', width: '64px', height: '64px', flexShrink: 0 }}>
                    <img
                        src={option.photoUrl}
                        alt={option.name}
                        style={{
                            width: '100%',
                            height: '100%',
                            borderRadius: '14px',
                            objectFit: 'cover',
                            border: isSelected ? '2px solid #60A5FA' : '1.5px solid rgba(255,255,255,0.2)'
                        }}
                    />

                    {/* CORNER PARTY LOGO (IF PROVIDED) */}
                    {hasLogo && (
                        <div style={{
                            position: 'absolute',
                            bottom: '-6px',
                            right: '-6px',
                            width: '32px',
                            height: '32px',
                            background: '#FFFFFF',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.7)',
                            border: '2px solid #0F172A',
                            overflow: 'hidden'
                        }}>
                            {isLogoImage ? (
                                <img
                                    src={option.partyLogoUrl}
                                    alt="Logo"
                                    style={{ width: '22px', height: '22px', objectFit: 'contain' }}
                                />
                            ) : (
                                <span style={{ fontSize: '16px', lineHeight: 1 }}>{option.partyLogoUrl}</span>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* 2. OPTION NAME & PARTY/DESCRIPTION */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                        fontSize: hasPhoto ? '16px' : '17px',
                        fontWeight: '900',
                        color: isSelected ? '#93C5FD' : '#FFFFFF',
                        lineHeight: 1.3,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}>
                        {option.name}
                    </span>

                    {/* INLINE LOGO IF NO PHOTO BUT LOGO IS PROVIDED */}
                    {!hasPhoto && hasLogo && (
                        <span style={{
                            width: '24px',
                            height: '24px',
                            background: '#FFFFFF',
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            flexShrink: 0
                        }}>
                            {isLogoImage ? (
                                <img src={option.partyLogoUrl} alt="Logo" style={{ width: '16px', height: '16px', objectFit: 'contain' }} />
                            ) : (
                                <span style={{ fontSize: '13px' }}>{option.partyLogoUrl}</span>
                            )}
                        </span>
                    )}
                </div>

                {(option.headline2 || option.partyName) && (
                    <div style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: '#94A3B8',
                        marginTop: '2px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}>
                        {option.headline2 || option.partyName}
                    </div>
                )}
            </div>

            {/* 3. SELECTION RADIO RING */}
            <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                border: isSelected ? '2px solid #3B82F6' : '2px solid rgba(255,255,255,0.3)',
                background: isSelected ? '#2563EB' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'all 0.2s'
            }}>
                {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
            </div>
        </div>
    );
};
