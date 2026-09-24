/*
 * 🔒 LOCKED BY USER
 * -------------------------------------------------------------------------
 * This file is considered STABLE and LOCKED.
 * DO NOT MODIFY this file without explicit permission from the user.
 * -------------------------------------------------------------------------
 */
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import { isFeatureEnabled } from '@/lib/features';
import { Search, Filter, Users, MapPin, Phone, MessageSquare, Save, X, ChevronDown, ChevronUp, Edit2, User, Home, Eye, UserPlus, Trash, UserMinus, Loader2, Printer, Activity, Flag, Tent, FileBox, ShieldCheck, Star, Vote, LayoutDashboard, Share2, Handshake, Settings, Megaphone, BarChart3, ListTodo, AlertTriangle, BookOpen, Shield, Zap, ChevronLeft, ChevronRight, Calendar, Compass, TrendingUp, Wallet, Coins, Bot, Ticket, UploadCloud, HardDrive } from 'lucide-react';
import { useLayout } from '@/context/LayoutContext';
import { getAppMenuItems } from '@/lib/navigation';

interface SidebarProps {
    candidateName?: string;
    candidateImageUrl?: string | null;
    partyLogoUrl?: string | null;
    partyThemeColor?: string;
    realUserName?: string;
    realUserImage?: string | null;
    isWorker?: boolean;
}

const Sidebar = ({ candidateName, candidateImageUrl, partyLogoUrl, partyThemeColor, realUserName, realUserImage, isWorker }: SidebarProps) => {
    const pathname = usePathname();
    const { data: session }: any = useSession();
    const { effectiveRole, effectiveWorkerType, simulationPersona, setEffectiveRole } = useView();

    const [lang, setLang] = useState('hi');
    const [mounted, setMounted] = useState(false);
    const [liveThemeColor, setLiveThemeColor] = useState<string | null>(partyThemeColor || null);

    useEffect(() => {
        setMounted(true);
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('app_lang');
            if (stored) setLang(stored);
        }
    }, []);

    useEffect(() => {
        if (partyThemeColor) {
            setLiveThemeColor(partyThemeColor);
        }
    }, [partyThemeColor]);

    useEffect(() => {
        const handlePartyThemeChange = (e: any) => {
            if (e.detail?.color) {
                setLiveThemeColor(e.detail.color);
            }
        };
        window.addEventListener('party-theme-change', handlePartyThemeChange);
        return () => window.removeEventListener('party-theme-change', handlePartyThemeChange);
    }, []);

    const realRole = session?.user?.role || 'CANDIDATE';
    const isActuallyGlobal = realRole === 'ADMIN' || realRole === 'SUPERADMIN';
    const role = effectiveRole || realRole;
    const workerType = effectiveWorkerType || session?.user?.workerType;
    const isSimulatingActive = (effectiveRole && effectiveRole !== realRole) || !!simulationPersona;
    const isGlobal = (role === 'ADMIN' || role === 'SUPERADMIN') && !isSimulatingActive;

    // Profile Info (The person currently logged in - ALWAYS show real user details for Admin/SuperAdmin)
    // For Candidates, we prioritize the candidateName prop which reflects the Assembly branding
    // Update: If it's a real WORKER login, show their real name instead of Candidate branding
    const userName = isActuallyGlobal
        ? (realUserName || session?.user?.name || (realRole === 'SUPERADMIN' ? 'सर्वेसर्वा' : 'एडमिन'))
        : (simulationPersona?.name || (isWorker ? realUserName : (candidateName || realUserName)) || session?.user?.name || (role === 'CANDIDATE' ? 'कैंडिडेट दृश्य' : (role === 'WORKER' ? 'वालंटियर दृश्य' : 'सिमुलेशन दृश्य')));

    const userImage = isActuallyGlobal
        ? (realUserImage || session?.user?.image)
        : (simulationPersona?.image || (isWorker ? realUserImage : (candidateImageUrl || realUserImage)) || session?.user?.image);

    const getMenuItems = (): { name: string; path: string; icon: any; section?: string }[] => {
        return getAppMenuItems({
            role,
            realRole,
            workerType,
            isSimulatingActive,
            isGlobal,
            rawFeatures: session?.user?.enabledFeatures,
            lang
        });
        // Sections for Admin
        const secAdminData = lang === 'hi' ? 'चुनाव व मतदाता डेटा' : 'Electoral & Master Data';
        const secAdminUsers = lang === 'hi' ? 'प्रत्याशी व यूजर मैनेजमेंट' : 'Clients & Users';
        const secAdminTools = lang === 'hi' ? 'चुनावी टूल्स व वॉर रूम' : 'Campaign Tools & War Room';
        const secAdminBiz = lang === 'hi' ? 'बिजनेस, लीड्स व सपोर्ट' : 'Business & Support';
        const secAdminSystem = lang === 'hi' ? 'सिस्टम व सेटिंग्स' : 'System & Settings';

        // Sections for Candidate / Campaign Manager
        const secCandVoter = lang === 'hi' ? 'मतदाता व बूथ आधार' : 'Voter Base & Booths';
        const secCandGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
        const secCandTeam = lang === 'hi' ? 'संगठन व कार्य' : 'Team & Task Management';
        const secCandMedia = lang === 'hi' ? 'प्रचार व सोशल मीडिया' : 'Campaign & Social Media';
        const secCandSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
        const secCandFinance = lang === 'hi' ? 'खर्च, एडमिन संपर्क व सेटिंग्स' : 'Finances, Admin & Settings';

        // Core Admin View (Switching to other views via Header View Switcher)
        if (role === 'SUPERADMIN' || role === 'ADMIN') {
            return [
                // स्वतंत्र शीर्ष डैशबोर्ड (Standalone Top Item)
                { name: lang === 'hi' ? 'कंट्रोल' : 'Control', path: '/admin', icon: Activity },

                // चुनाव व मतदाता डेटा (Electoral & Master Data)
                { section: secAdminData, name: lang === 'hi' ? 'विधानसभा' : 'Assemblies', path: '/admin/assemblies', icon: Tent },
                { section: secAdminData, name: lang === 'hi' ? 'मतदाता' : 'Voters', path: '/admin/voters', icon: Vote },
                { section: secAdminData, name: lang === 'hi' ? 'फाइलें' : 'Files', path: '/admin/cloud-files', icon: HardDrive },
                { section: secAdminData, name: lang === 'hi' ? 'पार्टी' : 'Parties', path: '/admin/parties', icon: Flag },

                // 3. प्रत्याशी व यूजर मैनेजमेंट (Clients & Users)
                { section: secAdminUsers, name: lang === 'hi' ? 'प्रत्याशी' : 'Candidates', path: '/admin/candidates', icon: Star },
                { section: secAdminUsers, name: lang === 'hi' ? 'यूजर्स' : 'Users', path: '/admin/users', icon: Users },
                { section: secAdminUsers, name: lang === 'hi' ? 'लॉगइन डेटा' : 'Login Data', path: '/admin/logins', icon: ShieldCheck },

                // 4. चुनावी टूल्स व वॉर रूम (Campaign Tools & War Room)
                { section: secAdminTools, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 },
                { section: secAdminTools, name: lang === 'hi' ? 'ईवीएम' : 'EVM', path: '/evm', icon: Vote },
                { section: secAdminTools, name: lang === 'hi' ? 'वॉर रूम' : 'War Room', path: '/poll-day', icon: Zap },

                // 5. बिजनेस, लीड्स व सपोर्ट (Business & Support)
                { section: secAdminBiz, name: lang === 'hi' ? 'लीड्स' : 'Leads', path: '/admin/leads', icon: MessageSquare },
                { section: secAdminBiz, name: lang === 'hi' ? 'टिकट' : 'Tickets', path: '/admin/tickets', icon: Ticket },
                { section: secAdminBiz, name: lang === 'hi' ? 'AI चैट' : 'AI Chats', path: '/admin/ai-chats', icon: Bot },
                { section: secAdminBiz, name: lang === 'hi' ? 'अकाउंट्स' : 'Accounts', path: '/admin/finance', icon: Coins },

                // 6. सिस्टम व सेटिंग्स (System & Settings)
                ...(realRole === 'SUPERADMIN' && !isSimulatingActive ? [{ section: secAdminSystem, name: lang === 'hi' ? 'डेटा लॉग्स' : 'Data Logs', path: '/admin/logs', icon: Activity }] : []),
                { section: secAdminSystem, name: lang === 'hi' ? 'सेटिंग' : 'Settings', path: '/profile', icon: Settings },
            ];
        }

        const rawFeatures = session?.user?.enabledFeatures;
        const can = (featureKey: string) => isFeatureEnabled({ enabledFeatures: rawFeatures }, featureKey);

        const getEvmItems = (secName: string) => {
            const hasMock = can('evm_mock');
            const hasSuper = can('evm_super_admin');
            if (hasMock && hasSuper) {
                return [
                    { section: secName, name: lang === 'hi' ? 'ईवीएम सिमुलेटर' : 'EVM Simulator', path: '/evm', icon: Vote },
                    { section: secName, name: lang === 'hi' ? 'सुपर एडमिन ईवीएम' : 'Super Admin EVM', path: '/evm', icon: Vote }
                ];
            }
            if (hasSuper) {
                return [{ section: secName, name: lang === 'hi' ? 'सुपर एडमिन ईवीएम' : 'Super Admin EVM', path: '/evm', icon: Vote }];
            }
            if (hasMock) {
                return [{ section: secName, name: lang === 'hi' ? 'ईवीएम सिमुलेटर' : 'EVM Simulator', path: '/evm', icon: Vote }];
            }
            return [];
        };

        if (role === 'CANDIDATE' || role === 'ELECTION_MANAGER' || role === 'CAMPAIGN_MANAGER') {
            return [
                // 1. मतदाता व बूथ आधार (Core & Voter Base)
                ...(can('dashboard') ? [{ section: secCandVoter, name: lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
                ...(can('voter_management') ? [{ section: secCandVoter, name: lang === 'hi' ? 'मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
                ...(can('eci_updates') ? [{ section: secCandVoter, name: lang === 'hi' ? 'ECI अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
                ...(can('booth_management') ? [{ section: secCandVoter, name: lang === 'hi' ? 'बूथ' : 'Booths', path: '/booths', icon: Tent }] : []),
                ...(can('village_ward') || can('booth_management') ? [{ section: secCandVoter, name: lang === 'hi' ? 'गांव/वार्ड' : 'Villages/Wards', path: '/village-ward', icon: MapPin }] : []),

                // 2. धरातल व जनसंपर्क (Ground & Field Operations)
                ...(can('jansampark') ? [{ section: secCandGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
                ...(can('events') ? [{ section: secCandGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
                ...(can('issues') ? [{ section: secCandGround, name: lang === 'hi' ? 'समस्याएं' : 'Issues', path: '/issues', icon: AlertTriangle }] : []),

                // 3. संगठन व कार्य (Team & Tasks)
                ...(can('worker_management') ? [{ section: secCandTeam, name: lang === 'hi' ? 'टीम' : 'Team', path: '/workers', icon: Users }] : []),
                ...(can('tasks') ? [{ section: secCandTeam, name: lang === 'hi' ? 'कार्य' : 'Tasks', path: '/tasks', icon: ListTodo }] : []),

                // 4. प्रचार व सोशल मीडिया (Campaign & Social Media)
                ...(can('social_sena') ? [{ section: secCandMedia, name: lang === 'hi' ? 'सोशल मीडिया' : 'Social Media Hub', path: '/social/approvals', icon: Share2 }] : []),
                ...(can('campaign_progress') ? [{ section: secCandMedia, name: lang === 'hi' ? 'कैंपेन प्रोग्रेस' : 'Campaign Progress', path: '/campaign-progress', icon: TrendingUp }] : []),

                // 5. सर्वे, ईवीएम व मतदान दिवस (Surveys, EVM & Poll Day)
                ...(can('surveys') ? [{ section: secCandSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
                ...getEvmItems(secCandSurveys),
                ...(can('poll_day') ? [{ section: secCandSurveys, name: lang === 'hi' ? 'वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),

                // 6. खर्च, एडमिन संपर्क व सेटिंग्स (Finances, Admin & Settings)
                ...(can('eci_expenses') ? [{ section: secCandFinance, name: lang === 'hi' ? 'खर्च' : 'Expenses', path: '/expenses', icon: Wallet }] : []),
                ...(can('file_upload_drive') ? [{ section: secCandFinance, name: lang === 'hi' ? 'फाइल अपलोड' : 'File Upload (Admin Drive)', path: '/uploads-manager', icon: UploadCloud }] : []),
                { section: secCandFinance, name: lang === 'hi' ? 'सेटिंग्स' : 'Settings', path: '/settings', icon: Settings },
            ];
        }

        // SOCIAL MEDIA INCHARGE (Worker with type SOCIAL_MEDIA_INCHARGE)
        if (role === 'WORKER' && workerType === 'SOCIAL_MEDIA_INCHARGE') {
            const secSocialHub = lang === 'hi' ? 'सोशल मीडिया हब' : 'Social Media Hub';
            const secSocialGround = lang === 'hi' ? 'धरातल व इवेंट्स' : 'Ground & Events';
            const secSocialLive = lang === 'hi' ? 'सर्वे व वॉर रूम' : 'Surveys & War Room';
            const secSocialSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

            return [
                { section: secSocialHub, name: lang === 'hi' ? 'सोशल डैशबोर्ड' : 'Social Dashboard', path: '/dashboard', icon: LayoutDashboard },
                { section: secSocialHub, name: lang === 'hi' ? 'सोशल अप्रूवल' : 'Social Approvals', path: '/social/approvals', icon: ShieldCheck },
                { section: secSocialHub, name: lang === 'hi' ? 'पोस्टर और रील' : 'Posters & Reels', path: '/social/posters-reels', icon: Megaphone },
                { section: secSocialHub, name: lang === 'hi' ? 'सोशल मीडिया टास्क' : 'Social Tasks', path: '/social/tasks', icon: Share2 },
                { section: secSocialGround, name: lang === 'hi' ? 'जनसंपर्क (कवरेज)' : 'Jansampark (View)', path: '/jansampark', icon: Handshake },
                { section: secSocialGround, name: lang === 'hi' ? 'इवेंट्स व सभाएं' : 'Events & Sabhas', path: '/events', icon: Calendar },
                { section: secSocialGround, name: lang === 'hi' ? 'क्षेत्रीय समस्याएं' : 'Issues (View)', path: '/issues', icon: AlertTriangle },
                ...(can('surveys') ? [{ section: secSocialLive, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
                ...getEvmItems(secSocialLive),
                { section: secSocialLive, name: lang === 'hi' ? 'मतदान वॉर रूम' : 'War Room (LIVE)', path: '/poll-day', icon: Zap },
                { section: secSocialSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
            ];
        }

        // BOOTH MANAGER (Worker with type BOOTH_MANAGER)
        if (role === 'WORKER' && workerType === 'BOOTH_MANAGER') {
            const secBoothVoter = lang === 'hi' ? 'मतदाता व बूथ आधार' : 'Voter Base & Booths';
            const secBoothGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
            const secBoothTeam = lang === 'hi' ? 'संगठन व कार्य' : 'Team & Task Management';
            const secBoothProgress = lang === 'hi' ? 'प्रचार व प्रोग्रेस' : 'Campaign & Progress';
            const secBoothSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
            const secBoothSettings = lang === 'hi' ? 'खर्च, एडमिन संपर्क व सेटिंग्स' : 'Settings';

            return [
                // 1. मतदाता व बूथ
                ...(can('dashboard') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
                ...(can('voter_management') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
                ...(can('eci_updates') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'ECI अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
                ...(can('booth_management') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'बूथ' : 'Booth Management', path: '/booths', icon: Tent }] : []),
                ...(can('village_ward') || can('booth_management') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'गांव/वार्ड' : 'Villages/Wards', path: '/village-ward', icon: MapPin }] : []),

                // 2. धरातल व जनसंपर्क
                ...(can('jansampark') ? [{ section: secBoothGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
                ...(can('events') ? [{ section: secBoothGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
                ...(can('issues') ? [{ section: secBoothGround, name: lang === 'hi' ? 'समस्याएं' : 'Issues', path: '/issues', icon: AlertTriangle }] : []),

                // 3. संगठन व कार्य
                ...(can('worker_management') ? [{ section: secBoothTeam, name: lang === 'hi' ? 'टीम' : 'Team', path: '/workers', icon: Users }] : []),
                ...(can('tasks') ? [{ section: secBoothTeam, name: lang === 'hi' ? 'कार्य' : 'Tasks', path: '/worker/tasks', icon: ListTodo }] : []),

                // 4. प्रोग्रेस
                ...(can('campaign_progress') ? [{ section: secBoothProgress, name: lang === 'hi' ? 'कैंपेन प्रोग्रेस' : 'Campaign Progress', path: '/campaign-progress', icon: TrendingUp }] : []),

                // 5. सर्वे, ईवीएम व मतदान दिवस
                ...(can('surveys') ? [{ section: secBoothSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
                ...getEvmItems(secBoothSurveys),
                ...(can('poll_day') ? [{ section: secBoothSurveys, name: lang === 'hi' ? 'वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),

                // 6. सेटिंग्स
                { section: secBoothSettings, name: lang === 'hi' ? 'सेटिंग' : 'Settings', path: '/profile', icon: Settings },
            ];
        }

        // PANNA PRAMUKH (Worker with type PANNA_PRAMUKH)
        if (role === 'WORKER' && workerType === 'PANNA_PRAMUKH') {
            const secPannaVoter = lang === 'hi' ? 'मतदाता आधार' : 'Voter Base';
            const secPannaGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
            const secPannaTask = lang === 'hi' ? 'कार्य प्रबंधन' : 'Task Management';
            const secPannaProgress = lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report';
            const secPannaSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
            const secPannaSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

            return [
                // 1. मतदाता
                ...(can('dashboard') ? [{ section: secPannaVoter, name: lang === 'hi' ? 'पन्ना डैशबोर्ड' : 'Page Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
                ...(can('voter_management') ? [{ section: secPannaVoter, name: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
                ...(can('eci_updates') ? [{ section: secPannaVoter, name: lang === 'hi' ? 'चुनाव आयोग अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),

                // 2. धरातल व जनसंपर्क
                ...(can('jansampark') ? [{ section: secPannaGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
                ...(can('events') ? [{ section: secPannaGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
                ...(can('issues') ? [{ section: secPannaGround, name: lang === 'hi' ? 'समस्या दर्ज करें' : 'Help/Issue', path: '/issues', icon: AlertTriangle }] : []),

                // 3. कार्य
                ...(can('tasks') ? [{ section: secPannaTask, name: lang === 'hi' ? 'मेरे कार्य' : 'Tasks', path: '/worker/tasks', icon: ListTodo }] : []),

                // 4. प्रोग्रेस
                ...(can('campaign_progress') ? [{ section: secPannaProgress, name: lang === 'hi' ? 'पन्ना प्रोग्रेस रिपोर्ट' : 'Page Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),

                // 5. सर्वे, ईवीएम व मतदान दिवस
                ...(can('surveys') ? [{ section: secPannaSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
                ...getEvmItems(secPannaSurveys),
                ...(can('poll_day') ? [{ section: secPannaSurveys, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),

                // 6. सेटिंग्स
                { section: secPannaSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
            ];
        }

        // FIELD WORKER / GROUND WORKER (Worker with type FIELD or GROUND)
        if (role === 'WORKER' && (workerType === 'FIELD' || workerType === 'GROUND')) {
            const secFieldVoter = lang === 'hi' ? 'मतदाता आधार' : 'Voter Base';
            const secFieldGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
            const secFieldTask = lang === 'hi' ? 'कार्य प्रबंधन' : 'Task Management';
            const secFieldProgress = lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report';
            const secFieldSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
            const secFieldSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

            return [
                // 1. मतदाता
                ...(can('dashboard') ? [{ section: secFieldVoter, name: lang === 'hi' ? 'वालंटियर डैशबोर्ड' : 'Ground Worker Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
                ...(can('voter_management') ? [{ section: secFieldVoter, name: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
                ...(can('eci_updates') ? [{ section: secFieldVoter, name: lang === 'hi' ? 'चुनाव आयोग अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),

                // 2. धरातल व जनसंपर्क
                ...(can('jansampark') ? [{ section: secFieldGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
                ...(can('events') ? [{ section: secFieldGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
                ...(can('issues') ? [{ section: secFieldGround, name: lang === 'hi' ? 'समस्या दर्ज करें' : 'Report Issue', path: '/issues', icon: AlertTriangle }] : []),

                // 3. कार्य
                ...(can('tasks') ? [{ section: secFieldTask, name: lang === 'hi' ? 'मेरे कार्य' : 'My Tasks', path: '/worker/tasks', icon: ListTodo }] : []),

                // 4. प्रोग्रेस
                ...(can('campaign_progress') ? [{ section: secFieldProgress, name: lang === 'hi' ? 'ग्राउंड प्रोग्रेस रिपोर्ट' : 'Ground Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),

                // 5. सर्वे, ईवीएम व मतदान दिवस
                ...(can('surveys') ? [{ section: secFieldSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
                ...getEvmItems(secFieldSurveys),
                ...(can('poll_day') ? [{ section: secFieldSurveys, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),

                // 6. सेटिंग्स
                { section: secFieldSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
            ];
        }

        // Generic fallback for WORKER (if no workerType)
        if (role === 'WORKER') {
            const secGenVoter = lang === 'hi' ? 'मतदाता आधार' : 'Voter Base';
            const secGenGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
            const secGenTask = lang === 'hi' ? 'कार्य प्रबंधन' : 'Task Management';
            const secGenProgress = lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report';
            const secGenSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
            const secGenSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

            return [
                // 1. मतदाता
                ...(can('dashboard') ? [{ section: secGenVoter, name: lang === 'hi' ? 'वालंटियर डैशबोर्ड' : 'Worker Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
                ...(can('voter_management') ? [{ section: secGenVoter, name: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
                ...(can('eci_updates') ? [{ section: secGenVoter, name: lang === 'hi' ? 'चुनाव आयोग अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),

                // 2. धरातल व जनसंपर्क
                ...(can('jansampark') ? [{ section: secGenGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
                ...(can('events') ? [{ section: secGenGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
                ...(can('issues') ? [{ section: secGenGround, name: lang === 'hi' ? 'समस्या दर्ज करें' : 'Report Issue', path: '/issues', icon: AlertTriangle }] : []),

                // 3. कार्य
                ...(can('tasks') ? [{ section: secGenTask, name: lang === 'hi' ? 'मेरे कार्य' : 'My Tasks', path: '/worker/tasks', icon: ListTodo }] : []),

                // 4. प्रोग्रेस
                ...(can('campaign_progress') ? [{ section: secGenProgress, name: lang === 'hi' ? 'ग्राउंड प्रोग्रेस रिपोर्ट' : 'Ground Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),

                // 5. सर्वे, ईवीएम व मतदान दिवस
                ...(can('surveys') ? [{ section: secGenSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
                ...getEvmItems(secGenSurveys),
                ...(can('poll_day') ? [{ section: secGenSurveys, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),

                // 6. सेटिंग्स
                { section: secGenSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
            ];
        }

        return [];
    };

    const searchParams = useSearchParams();
    const { isSidebarOpen, isSidebarCollapsed: layoutCollapsed, toggleCollapse, toggleSidebar, closeSidebar } = useLayout();
    const currentMenu = getMenuItems();

    // On mobile, never treat it as collapsed internally (always show branding/text when open)
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth <= 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const isSidebarCollapsed = isMobile ? !isSidebarOpen : layoutCollapsed;
    // SuperAdmin and Admin in global view (or anyone without a selected party) strictly use #0F172A (Black)
    const isSuperAdminOrAdmin = isGlobal || (!isSimulatingActive && (role === 'SUPERADMIN' || role === 'ADMIN'));
    const activePartyColor = isSuperAdminOrAdmin 
        ? '#0F172A' 
        : (liveThemeColor || partyThemeColor || '#0F172A');
    const hasPartyColor = !isSuperAdminOrAdmin && Boolean(liveThemeColor || partyThemeColor);

    return (
        <>
            {/* Mobile Backdrop */}
            <div
                className={`sidebar-backdrop ${isSidebarOpen ? 'visible' : ''}`}
                onClick={closeSidebar}
            />

            <div className={`sidebar ${isSidebarOpen ? 'mobile-open' : ''} ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
                {/* Collapse Toggle Button (Desktop Only) */}
                {!isMobile && (
                    <button
                        onClick={() => toggleCollapse()}
                        style={{
                            position: 'absolute',
                            right: '-12px',
                            top: '40px',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'white',
                            border: '1px solid #E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
                            zIndex: 101,
                            color: '#64748B'
                        }}
                    >
                        {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                    </button>
                )}
                {/* Mobile Close Button - Shown when drawer is open */}
                {isMobile && isSidebarOpen && (
                    <div style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10000 }} className="mobile-close-btn">
                        <button onClick={closeSidebar} style={{ background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer', padding: '4px' }}>
                            <X size={24} />
                        </button>
                    </div>
                )}
                <style jsx>{`
                    .sidebar-collapsed .mobile-close-btn {
                        display: none !important;
                    }
                    @media (max-width: 768px) {
                        .sidebar-collapsed .mobile-close-btn { 
                            display: none !important; 
                        }
                    }
                `}</style>

                {/* Clean Header Area with Candidate Photo & Party Branding */}
                {isSidebarCollapsed ? (
                    <div style={{ padding: '16px 0 12px', display: 'flex', justifyContent: 'center' }}>
                        <div style={{
                            position: 'relative',
                            width: '42px',
                            height: '42px',
                            borderRadius: '12px',
                            background: hasPartyColor ? `${activePartyColor}15` : '#F1F5F9',
                            border: `1.5px solid ${hasPartyColor ? `${activePartyColor}35` : '#E2E8F0'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: hasPartyColor ? `0 4px 10px ${activePartyColor}25` : '0 2px 6px rgba(15, 23, 42, 0.06)'
                        }}>
                            {userImage ? (
                                <img
                                    src={userImage}
                                    alt={userName}
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        borderRadius: '10px',
                                        objectFit: 'cover'
                                    }}
                                />
                            ) : (
                                <User size={22} color={hasPartyColor ? activePartyColor : '#475569'} strokeWidth={2} />
                            )}
                            {hasPartyColor && (
                                <div style={{
                                    position: 'absolute',
                                    bottom: '-2px',
                                    right: '-2px',
                                    width: '10px',
                                    height: '10px',
                                    borderRadius: '50%',
                                    background: activePartyColor,
                                    border: '2px solid white',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                }} />
                            )}
                        </div>
                    </div>
                ) : (
                    <div style={{
                        padding: '16px 14px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
                        marginBottom: '8px'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                            <div style={{
                                position: 'relative',
                                width: '42px',
                                height: '42px',
                                borderRadius: '12px',
                                background: hasPartyColor ? `${activePartyColor}15` : '#F1F5F9',
                                border: `1.5px solid ${hasPartyColor ? `${activePartyColor}35` : '#E2E8F0'}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: hasPartyColor ? `0 4px 10px ${activePartyColor}25` : '0 2px 6px rgba(15, 23, 42, 0.06)'
                            }}>
                                {userImage ? (
                                    <img
                                        src={userImage}
                                        alt={userName}
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            borderRadius: '10px',
                                            objectFit: 'cover'
                                        }}
                                    />
                                ) : (
                                    <User size={22} color={hasPartyColor ? activePartyColor : '#475569'} strokeWidth={2} />
                                )}
                                {hasPartyColor && (
                                    <div style={{
                                        position: 'absolute',
                                        bottom: '-2px',
                                        right: '-2px',
                                        width: '10px',
                                        height: '10px',
                                        borderRadius: '50%',
                                        background: activePartyColor,
                                        border: '2px solid white',
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                    }} />
                                )}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                <span style={{
                                    fontSize: '14px',
                                    fontWeight: '850',
                                    color: '#0F172A',
                                    letterSpacing: '-0.02em',
                                    lineHeight: 1.2,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}>
                                    {userName || 'राहुल कुमार वर्मा'}
                                </span>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: hasPartyColor ? activePartyColor : '#64748B',
                                    marginTop: '2px',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}>
                                    {isGlobal ? 'सिस्टम एडमिन' : (role === 'WORKER' ? (workerType === 'POLLING_STATION_INCHARGE' ? 'पोलिंग स्टेशन प्रभारी' : (workerType === 'BOOTH_MANAGER' ? 'बूथ इंचार्ज' : (workerType === 'PANNA_PRAMUKH' ? 'पन्ना प्रमुख' : 'कार्यकर्ता'))) : 'कैंडिडेट')}
                                </span>
                            </div>
                        </div>
                        <span style={{
                            fontSize: '10px',
                            fontWeight: '800',
                            color: '#EA580C',
                            background: '#FFF7ED',
                            border: '1px solid #FED7AA',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            flexShrink: 0
                        }}>
                            डेमो
                        </span>
                    </div>
                )}

                <div className="sidebar-menu" style={{ padding: isSidebarCollapsed ? '4px 6px' : '6px 10px' }}>
                    {currentMenu.map((item, index) => {
                        const Icon = item.icon as any;
                        const prevSection = index > 0 ? currentMenu[index - 1]?.section : null;
                        const isNewSection = !!item.section && item.section !== prevSection;

                        // Better Active Logic:
                        let isActive = false;
                        if (item.path.includes('?')) {
                            const [p, q] = item.path.split('?');
                            const params = new URLSearchParams(q);
                            const filterParam = params.get('filter');
                            isActive = pathname === p && searchParams.get('filter') === filterParam;
                        } else {
                            if (item.path === '/admin/candidates') {
                                isActive = pathname.startsWith('/admin/candidates') ||
                                    (pathname === '/admin/users' && !!searchParams.get('assembly'));
                            } else if (item.path === '/admin/users') {
                                isActive = pathname === '/admin/users' && !searchParams.get('assembly');
                            } else if (item.path === '/admin') {
                                isActive = pathname === '/admin';
                            } else if (item.path === '/dashboard') {
                                isActive = pathname === '/dashboard';
                            } else {
                                const isBasePath = pathname === item.path;
                                const isSubPath = item.path !== '/' && pathname.startsWith(item.path + '/');
                                if (item.path === '/voters') {
                                    isActive = isBasePath && !searchParams.get('filter');
                                } else {
                                    isActive = isBasePath || isSubPath;
                                }
                            }
                        }

                        return (
                            <React.Fragment key={`${item.path}-${item.name}`}>
                                {isNewSection && (
                                    <>
                                        {isSidebarCollapsed ? (
                                            index !== 0 && (
                                                <div
                                                    style={{
                                                        height: '1px',
                                                        background: 'rgba(226, 232, 240, 0.8)',
                                                        margin: '8px 6px',
                                                    }}
                                                />
                                            )
                                        ) : (
                                            <div
                                                style={{
                                                    fontSize: '10.5px',
                                                    fontWeight: '800',
                                                    color: '#94A3B8',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em',
                                                    padding: index === 0 ? '4px 10px 4px' : '14px 10px 4px',
                                                    userSelect: 'none',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between'
                                                }}
                                            >
                                                <span>{item.section}</span>
                                            </div>
                                        )}
                                    </>
                                )}
                                <Link
                                    href={item.path}
                                    prefetch={true}
                                    className={`menu-item ${isActive ? 'active' : ''}`}
                                    title={isSidebarCollapsed ? item.name : ''}
                                    onClick={() => {
                                        if (isMobile) {
                                            closeSidebar();
                                        }
                                    }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: isSidebarCollapsed ? '0' : '11px',
                                        justifyContent: isSidebarCollapsed ? 'center' : 'flex-start',
                                        padding: isSidebarCollapsed ? '3px 0' : '9px 12px',
                                        borderRadius: isSidebarCollapsed ? '9999px' : '12px',
                                        textDecoration: 'none',
                                        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                        background: !isSidebarCollapsed && isActive ? activePartyColor : 'transparent',
                                        boxShadow: !isSidebarCollapsed && isActive ? `0 4px 14px ${activePartyColor}40` : 'none',
                                    }}
                                >
                                    {isSidebarCollapsed ? (
                                        <div
                                            style={{
                                                width: '42px',
                                                height: '42px',
                                                borderRadius: '9999px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                background: isActive ? activePartyColor : 'transparent',
                                                color: isActive ? '#FFFFFF' : '#64748B',
                                                boxShadow: isActive ? `0 0 0 2.5px #16A34A, 0 4px 12px ${activePartyColor}50` : 'none',
                                                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                            }}
                                        >
                                            <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} color={isActive ? '#FFFFFF' : '#64748B'} />
                                        </div>
                                    ) : (
                                        <>
                                            <Icon
                                                size={18}
                                                strokeWidth={isActive ? 2.2 : 1.8}
                                                style={{
                                                    color: isActive ? '#FFFFFF' : '#64748B',
                                                    flexShrink: 0,
                                                    transition: 'color 0.2s'
                                                }}
                                            />
                                            <span style={{
                                                fontSize: '13.5px',
                                                fontWeight: isActive ? '800' : '600',
                                                color: isActive ? '#FFFFFF' : '#334155',
                                                letterSpacing: '-0.01em',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis'
                                            }}>
                                                {item.name}
                                            </span>
                                        </>
                                    )}
                                </Link>
                            </React.Fragment>
                        );
                    })}
                </div>

                {/* Footer Controls (View Switcher & Language) */}
                {!isSidebarCollapsed && (
                    <div style={{ padding: '16px', borderTop: '1px solid #E2E8F0', marginTop: 'auto' }}>
                        {/* Language Toggle */}
                        <div style={{ display: 'flex', marginBottom: '16px', justifyContent: 'center' }}>
                            <div style={{ display: 'flex', background: '#F1F5F9', padding: '4px', borderRadius: '10px' }}>
                                <button
                                    suppressHydrationWarning
                                    onClick={() => {
                                        localStorage.setItem('app_lang', 'hi');
                                        setLang('hi');
                                        window.location.reload();
                                    }}
                                    style={{
                                        padding: '6px 16px',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        borderRadius: '8px',
                                        border: 'none',
                                        cursor: 'pointer',
                                        background: (mounted && lang !== 'en') ? 'white' : 'transparent',
                                        color: (mounted && lang !== 'en') ? '#1E293B' : '#64748B',
                                        boxShadow: (mounted && lang !== 'en') ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'
                                    }}
                                >हिंदी</button>
                                <button
                                    suppressHydrationWarning
                                    onClick={() => {
                                        localStorage.setItem('app_lang', 'en');
                                        setLang('en');
                                        window.location.reload();
                                    }}
                                    style={{
                                        padding: '6px 16px',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        borderRadius: '8px',
                                        border: 'none',
                                        cursor: 'pointer',
                                        background: (mounted && lang === 'en') ? 'white' : 'transparent',
                                        color: (mounted && lang === 'en') ? '#1E293B' : '#64748B',
                                        boxShadow: (mounted && lang === 'en') ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'
                                    }}
                                >English</button>
                            </div>
                        </div>

                        {/* View Switching UI removed as it is now in a global floating button for Super Admins */}
                    </div>
                )}
            </div >
        </>
    );
};


export default Sidebar;
