'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';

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
    options: ClayFilterOption[];
    selectedValue: any;
    onSelect: (val: any) => void;
    searchable?: boolean;
    searchPlaceholder?: string;
    openDropdownId: string | null;
    setOpenDropdownId: (id: string | null) => void;
    alignRight?: boolean;
    isMobile?: boolean;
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
    defaultSubtitle,
    options,
    selectedValue,
    onSelect,
    searchable = true,
    searchPlaceholder = 'खोजें...',
    openDropdownId,
    setOpenDropdownId,
    alignRight = false,
    isMobile = false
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
                setOpenDropdownId(null);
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

    const displaySubtitle = isActive
        ? activeLabel
        : (defaultSubtitle || 'सभी ⌄');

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
                onClick={() => setOpenDropdownId(isOpen ? null : id)}
                style={{
                    background: isOpen
                        ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)'
                        : (isActive
                            ? 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)'
                            : 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)'),
                    borderRadius: '16px',
                    padding: isMobile ? '8px 4px 7px' : '10px 6px 9px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    border: isOpen
                        ? `2px solid ${accentColor}`
                        : (isActive ? `2px solid ${accentBorder}` : '1.5px solid #E2E8F0'),
                    boxShadow: isOpen
                        ? `0 12px 24px -4px ${shadowColor}, inset 0 2px 2px #FFFFFF`
                        : (isActive
                            ? `0 8px 18px -4px ${shadowColor}, inset 0 2px 2px #FFFFFF`
                            : '0 4px 12px rgba(0, 0, 0, 0.04), inset 0 2px 2px #FFFFFF'),
                    minHeight: isMobile ? '92px' : '100px',
                    width: '100%'
                }}
            >
                {/* 3D Inset Dish with Icon */}
                <div style={{
                    width: isMobile ? '32px' : '36px',
                    height: isMobile ? '32px' : '36px',
                    borderRadius: '11px',
                    background: dishBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.12), inset 0 -1.5px 2px rgba(255, 255, 255, 0.85)',
                    marginBottom: '4px',
                    transition: 'transform 0.18s ease',
                    transform: isOpen ? 'scale(1.08)' : 'scale(1)',
                    flexShrink: 0
                }}>
                    {icon}
                </div>

                {/* Bold Filter Title */}
                <div style={{
                    fontSize: isMobile ? '12px' : '13px',
                    fontWeight: '800',
                    color: '#0F172A',
                    lineHeight: 1.2,
                    letterSpacing: '-0.2px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                    marginBottom: '3px'
                }}>
                    {title}
                </div>

                {/* Pill showing state or dropdown indicator */}
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: isActive ? '2px 8px' : '2px 4px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: isActive ? '800' : '600',
                    background: isActive ? `${accentColor}15` : 'transparent',
                    color: isActive ? accentColor : '#64748B',
                    border: isActive ? `1px solid ${accentBorder}` : '1px solid transparent',
                    maxWidth: '96%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease'
                }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {displaySubtitle}
                    </span>
                    <ChevronDown
                        size={11}
                        style={{
                            transform: isOpen ? 'rotate(180deg)' : 'none',
                            transition: 'transform 0.15s ease',
                            flexShrink: 0,
                            opacity: isActive ? 1 : 0.7
                        }}
                    />
                </div>
            </div>

            {/* Direct Popover Dropdown */}
            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    [alignRight ? 'right' : 'left']: 0,
                    zIndex: 1000,
                    minWidth: isMobile ? '230px' : '260px',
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
                                            onSelect(opt.value);
                                            setOpenDropdownId(null);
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
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                                            {opt.color && (
                                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: opt.color, flexShrink: 0 }} />
                                            )}
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {opt.label}
                                            </span>
                                            {opt.sublabel && (
                                                <span style={{ fontSize: '10px', color: '#64748B', fontWeight: '500' }}>
                                                    ({opt.sublabel})
                                                </span>
                                            )}
                                        </div>
                                        {isSelected && (
                                            <span style={{ fontSize: '13px', fontWeight: '900', color: accentColor }}>✓</span>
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
