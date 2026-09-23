'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, ChevronDown, Check } from 'lucide-react';

export interface ClayFilterOption {
    label: string;
    value: any;
    color?: string;
    sublabel?: string;
}

export interface ClayFilterCardProps {
    id: string;
    title: string;
    icon: React.ReactNode;
    dishBg: string;
    accentColor: string;
    accentBorder: string;
    shadowColor: string;
    isActive: boolean;
    activeLabel?: string;
    defaultSubtitle?: string;
    options?: ClayFilterOption[];
    selectedValue?: any;
    onSelect?: (val: any) => void;
    searchable?: boolean;
    searchPlaceholder?: string;
    openDropdownId?: string | null;
    setOpenDropdownId?: (id: string | null) => void;
    alignRight?: boolean;
    isMobile?: boolean;
    isToggle?: boolean;
    onToggle?: () => void;
}

export function ClayFilterCard({
    id,
    title,
    icon,
    dishBg,
    accentColor,
    accentBorder,
    shadowColor,
    isActive,
    activeLabel,
    options = [],
    selectedValue,
    onSelect,
    searchable = true,
    searchPlaceholder = 'खोजें...',
    openDropdownId,
    setOpenDropdownId,
    alignRight = false,
    isMobile = false,
    isToggle = false,
    onToggle
}: ClayFilterCardProps) {
    const isOpen = openDropdownId === id;
    const [searchQuery, setSearchQuery] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setSearchQuery('');
            const timer = setTimeout(() => {
                searchInputRef.current?.focus();
            }, 60);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpenDropdownId?.(null);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [isOpen, setOpenDropdownId]);

    const filteredOptions = useMemo(() => {
        if (!searchQuery.trim()) return options;
        const q = searchQuery.toLowerCase().trim();
        return options.filter(opt =>
            opt.label.toLowerCase().includes(q) ||
            String(opt.value).toLowerCase().includes(q) ||
            (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
        );
    }, [options, searchQuery]);

    const handleClick = () => {
        if (isToggle) {
            onToggle?.();
        } else if (setOpenDropdownId) {
            setOpenDropdownId(isOpen ? null : id);
        }
    };

    return (
        <div
            ref={dropdownRef}
            style={{
                position: 'relative',
                userSelect: 'none',
                zIndex: isOpen ? 70 : 1
            }}
        >
            <div
                onClick={handleClick}
                style={{
                    background: isOpen
                        ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)'
                        : (isActive
                            ? 'linear-gradient(145deg, #FFFFFF 0%, #F0FDF4 100%)'
                            : 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)'),
                    borderRadius: '14px',
                    padding: isMobile ? '6px 3px 5px' : '7px 4px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                    border: isOpen
                        ? `2px solid ${accentColor}`
                        : (isActive ? `2px solid ${accentBorder}` : '1.5px solid #E2E8F0'),
                    boxShadow: isOpen
                        ? `0 10px 20px -3px ${shadowColor}, inset 0 2px 2px #FFFFFF`
                        : (isActive
                            ? `0 6px 14px -3px ${shadowColor}, inset 0 2px 2px #FFFFFF`
                            : '0 2px 8px rgba(0, 0, 0, 0.04), inset 0 1.5px 1.5px #FFFFFF'),
                    minHeight: isMobile ? '56px' : '62px',
                    width: '100%',
                    transform: isActive ? 'scale(1.02)' : 'none'
                }}
            >
                {/* 3D Inset Dish with Icon (Compact Size) */}
                <div style={{
                    width: isMobile ? '24px' : '28px',
                    height: isMobile ? '24px' : '28px',
                    borderRadius: '9px',
                    background: dishBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 1.5px 3px rgba(0, 0, 0, 0.12), inset 0 -1px 1.5px rgba(255, 255, 255, 0.85)',
                    marginBottom: '3px',
                    transition: 'transform 0.15s ease',
                    transform: isOpen || isActive ? 'scale(1.06)' : 'scale(1)',
                    flexShrink: 0
                }}>
                    {icon}
                </div>

                {/* Bold Filter Title */}
                <div style={{
                    fontSize: isMobile ? '10.5px' : '11.5px',
                    fontWeight: '800',
                    color: isActive ? accentColor : '#0F172A',
                    lineHeight: 1.15,
                    letterSpacing: '-0.2px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%'
                }}>
                    {title}
                </div>

                {/* Active Subtitle Pill: Only rendered when isActive (NO 'सभी' when inactive!) */}
                {isActive && (
                    <div style={{
                        marginTop: '2px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '2px',
                        padding: '1px 6px',
                        borderRadius: '6px',
                        fontSize: '9.5px',
                        fontWeight: '800',
                        background: `${accentColor}18`,
                        color: accentColor,
                        border: `1px solid ${accentBorder}`,
                        maxWidth: '96%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                    }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {activeLabel || 'हाँ'}
                        </span>
                        {!isToggle && (
                            <ChevronDown
                                size={9}
                                style={{
                                    transform: isOpen ? 'rotate(180deg)' : 'none',
                                    transition: 'transform 0.15s ease',
                                    flexShrink: 0
                                }}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Direct Popover Dropdown (Only for non-toggle filters) */}
            {!isToggle && isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    [alignRight ? 'right' : 'left']: 0,
                    zIndex: 1000,
                    minWidth: isMobile ? '220px' : '260px',
                    maxWidth: '300px',
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1.5px solid #E2E8F0',
                    boxShadow: '0 16px 36px -4px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(0,0,0,0.06)',
                    padding: '8px',
                    animation: 'fadeIn 0.15s ease'
                }}>
                    {searchable && options.length > 5 && (
                        <div style={{
                            position: 'relative',
                            marginBottom: '6px',
                            paddingBottom: '6px',
                            borderBottom: '1px solid #F1F5F9'
                        }}>
                            <Search size={14} color="#94A3B8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                style={{
                                    width: '100%',
                                    padding: '7px 28px 7px 30px',
                                    borderRadius: '10px',
                                    border: '1px solid #E2E8F0',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    outline: 'none',
                                    background: '#F8FAFC',
                                    color: '#0F172A'
                                }}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    style={{
                                        position: 'absolute',
                                        right: '8px',
                                        top: '8px',
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#94A3B8',
                                        padding: '2px'
                                    }}
                                >
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                    )}

                    <div style={{
                        maxHeight: '220px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px'
                    }}>
                        {filteredOptions.length === 0 ? (
                            <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>
                                कोई विकल्प नहीं मिला
                            </div>
                        ) : (
                            filteredOptions.map((opt, i) => {
                                const isSelected = String(selectedValue) === String(opt.value);
                                return (
                                    <div
                                        key={i}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSelect?.(opt.value);
                                            setOpenDropdownId?.(null);
                                        }}
                                        style={{
                                            padding: '8px 10px',
                                            borderRadius: '10px',
                                            cursor: 'pointer',
                                            fontSize: '12.5px',
                                            fontWeight: isSelected ? '800' : '600',
                                            color: isSelected ? accentColor : '#1E293B',
                                            background: isSelected ? `${accentColor}14` : 'transparent',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            transition: 'background 0.12s ease'
                                        }}
                                        onMouseEnter={(e) => {
                                            if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#F8FAFC';
                                        }}
                                        onMouseLeave={(e) => {
                                            if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
                                        }}
                                    >
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span>{opt.label}</span>
                                            {opt.sublabel && (
                                                <span style={{ fontSize: '10px', color: '#94A3B8', fontWeight: '500' }}>
                                                    {opt.sublabel}
                                                </span>
                                            )}
                                        </div>
                                        {isSelected && (
                                            <Check size={14} color={accentColor} strokeWidth={3} />
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default ClayFilterCard;
