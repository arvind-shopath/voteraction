import {
    Activity, Flag, Tent, ShieldCheck, Star, Vote, LayoutDashboard,
    Share2, Handshake, Settings, Megaphone, BarChart3, ListTodo, AlertTriangle,
    Zap, Calendar, TrendingUp, Wallet, Coins, Bot, Ticket, UploadCloud,
    HardDrive, MapPin, Users, MessageSquare, Truck, Building2
} from 'lucide-react';
import { isFeatureEnabled } from '@/lib/features';

export interface AppMenuItem {
    name: string;
    path: string;
    icon: any;
    section?: string;
}

interface GetMenuParams {
    role: string;
    realRole: string;
    workerType?: string;
    isSimulatingActive?: boolean;
    isGlobal?: boolean;
    rawFeatures?: any;
    lang?: string;
}

export function getAppMenuItems({
    role,
    realRole,
    workerType,
    isSimulatingActive = false,
    isGlobal = false,
    rawFeatures,
    lang = 'hi'
}: GetMenuParams): AppMenuItem[] {
    const can = (featureKey: string) => isFeatureEnabled({ enabledFeatures: rawFeatures }, featureKey);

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

    const getEvmItems = (secName: string): AppMenuItem[] => {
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

    // 1. Core Admin / SuperAdmin View
    if (role === 'SUPERADMIN' || role === 'ADMIN') {
        return [
            // स्वतंत्र शीर्ष डैशबोर्ड
            { name: lang === 'hi' ? 'कंट्रोल' : 'Control', path: '/admin', icon: Activity },

            // चुनाव व मतदाता डेटा
            { section: secAdminData, name: lang === 'hi' ? 'विधानसभा' : 'Assemblies', path: '/admin/assemblies', icon: Tent },
            { section: secAdminData, name: lang === 'hi' ? 'मतदाता' : 'Voters', path: '/admin/voters', icon: Vote },
            { section: secAdminData, name: lang === 'hi' ? 'फाइलें' : 'Files', path: '/admin/cloud-files', icon: HardDrive },
            { section: secAdminData, name: lang === 'hi' ? 'पार्टी' : 'Parties', path: '/admin/parties', icon: Flag },

            // प्रत्याशी व यूजर मैनेजमेंट
            { section: secAdminUsers, name: lang === 'hi' ? 'प्रत्याशी' : 'Candidates', path: '/admin/candidates', icon: Star },
            { section: secAdminUsers, name: lang === 'hi' ? 'यूजर्स' : 'Users', path: '/admin/users', icon: Users },
            { section: secAdminUsers, name: lang === 'hi' ? 'लॉगइन डेटा' : 'Login Data', path: '/admin/logins', icon: ShieldCheck },

            // चुनावी टूल्स व वॉर रूम
            { section: secAdminTools, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 },
            { section: secAdminTools, name: lang === 'hi' ? 'ईवीएम' : 'EVM', path: '/evm', icon: Vote },
            { section: secAdminTools, name: lang === 'hi' ? 'वॉर रूम' : 'War Room', path: '/poll-day', icon: Zap },

            // बिजनेस, लीड्स व सपोर्ट
            { section: secAdminBiz, name: lang === 'hi' ? 'लीड्स' : 'Leads', path: '/admin/leads', icon: MessageSquare },
            { section: secAdminBiz, name: lang === 'hi' ? 'टिकट' : 'Tickets', path: '/admin/tickets', icon: Ticket },
            { section: secAdminBiz, name: lang === 'hi' ? 'AI चैट' : 'AI Chats', path: '/admin/ai-chats', icon: Bot },
            { section: secAdminBiz, name: lang === 'hi' ? 'अकाउंट्स' : 'Accounts', path: '/admin/finance', icon: Coins },

            // सिस्टम व सेटिंग्स
            ...(realRole === 'SUPERADMIN' && !isSimulatingActive ? [{ section: secAdminSystem, name: lang === 'hi' ? 'डेटा लॉग्स' : 'Data Logs', path: '/admin/logs', icon: Activity }] : []),
            { section: secAdminSystem, name: lang === 'hi' ? 'सेटिंग' : 'Settings', path: '/profile', icon: Settings },
        ];
    }

    // 2. CANDIDATE / CAMPAIGN MANAGER
    if (role === 'CANDIDATE' || role === 'ELECTION_MANAGER' || role === 'CAMPAIGN_MANAGER') {
        return [
            // 1. मतदाता व बूथ आधार
            ...(can('dashboard') ? [{ section: secCandVoter, name: lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
            ...(can('voter_management') ? [{ section: secCandVoter, name: lang === 'hi' ? 'मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
            ...(can('eci_updates') ? [{ section: secCandVoter, name: lang === 'hi' ? 'ECI अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
            ...(can('booth_management') ? [{ section: secCandVoter, name: lang === 'hi' ? 'बूथ' : 'Booths', path: '/booths', icon: Tent }] : []),
            ...(can('village_ward') || can('booth_management') ? [{ section: secCandVoter, name: lang === 'hi' ? 'गांव/वार्ड' : 'Villages/Wards', path: '/village-ward', icon: MapPin }] : []),
            ...(can('transport') ? [{ section: secCandVoter, name: lang === 'hi' ? 'ट्रांसपोर्ट' : 'Transport', path: '/transport', icon: Truck }] : []),

            // 2. धरातल व जनसंपर्क
            ...(can('jansampark') ? [{ section: secCandGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
            ...(can('events') ? [{ section: secCandGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
            ...(can('issues') ? [{ section: secCandGround, name: lang === 'hi' ? 'समस्याएं' : 'Issues', path: '/issues', icon: AlertTriangle }] : []),

            // 3. संगठन व कार्य
            ...(can('worker_management') ? [{ section: secCandTeam, name: lang === 'hi' ? 'टीम' : 'My Team', path: '/workers', icon: Users }] : []),
            ...(can('tasks') ? [{ section: secCandTeam, name: lang === 'hi' ? 'कार्य' : 'Tasks', path: '/tasks', icon: ListTodo }] : []),

            // 4. प्रचार व सामग्री
            ...(can('posters_reels') ? [{ section: secCandMedia, name: lang === 'hi' ? 'पोस्टर व रील' : 'Posters & Reels', path: '/social/posters-reels', icon: Megaphone }] : []),
            ...(can('campaign_progress') ? [{ section: secCandMedia, name: lang === 'hi' ? 'कैंपेन प्रोग्रेस' : 'Campaign Progress', path: '/campaign-progress', icon: TrendingUp }] : []),

            // 5. सर्वे, ईवीएम व मतदान दिवस
            ...(can('surveys') ? [{ section: secCandSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
            ...getEvmItems(secCandSurveys),
            ...(can('poll_day') ? [{ section: secCandSurveys, name: lang === 'hi' ? 'वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),

            // 6. खर्च, एडमिन संपर्क व सेटिंग्स
            ...(can('eci_expenses') ? [{ section: secCandFinance, name: lang === 'hi' ? 'खर्च' : 'Expenses', path: '/expenses', icon: Wallet }] : []),
            ...(can('file_upload_drive') ? [{ section: secCandFinance, name: lang === 'hi' ? 'फाइल अपलोड' : 'File Upload (Admin Drive)', path: '/uploads-manager', icon: UploadCloud }] : []),
            { section: secCandFinance, name: lang === 'hi' ? 'सेटिंग्स' : 'Settings', path: '/settings', icon: Settings },
        ];
    }

    // 3. SOCIAL MEDIA INCHARGE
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

    // 3.5 POLLING STATION INCHARGE
    if (role === 'WORKER' && workerType === 'POLLING_STATION_INCHARGE') {
        const secStationOps = lang === 'hi' ? 'पोलिंग स्टेशन व बूथ' : 'Station & Booths';
        const secStationGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Events';
        const secStationLive = lang === 'hi' ? 'सर्वे व वॉर रूम' : 'Surveys & War Room';
        const secStationSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

        return [
            { section: secStationOps, name: lang === 'hi' ? 'स्टेशन डैशबोर्ड' : 'Station Dashboard', path: '/dashboard', icon: LayoutDashboard },
            { section: secStationOps, name: lang === 'hi' ? 'पोलिंग स्टेशन' : 'Polling Station', path: '/booths', icon: Building2 },
            ...(can('voter_management') ? [{ section: secStationOps, name: lang === 'hi' ? 'संबद्ध मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
            ...(can('eci_updates') ? [{ section: secStationOps, name: lang === 'hi' ? 'ECI अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
            ...(can('jansampark') ? [{ section: secStationGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
            ...(can('events') ? [{ section: secStationGround, name: lang === 'hi' ? 'इवेंट' : 'Events', path: '/events', icon: Calendar }] : []),
            ...(can('issues') ? [{ section: secStationGround, name: lang === 'hi' ? 'समस्याएं' : 'Issues', path: '/issues', icon: AlertTriangle }] : []),
            ...(can('campaign_progress') ? [{ section: secStationGround, name: lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),
            ...(can('surveys') ? [{ section: secStationLive, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
            ...getEvmItems(secStationLive),
            ...(can('poll_day') ? [{ section: secStationLive, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),
            { section: secStationSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
        ];
    }

    // 3.6 TRANSPORT INCHARGE
    if (role === 'WORKER' && workerType === 'TRANSPORT_INCHARGE') {
        const secTransportOps = lang === 'hi' ? 'ट्रांसपोर्ट व वाहन प्रबंधन' : 'Transport Operations';
        const secTransportSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

        return [
            { section: secTransportOps, name: lang === 'hi' ? 'ट्रांसपोर्ट डैशबोर्ड' : 'Transport Dashboard', path: '/dashboard', icon: LayoutDashboard },
            { section: secTransportOps, name: lang === 'hi' ? 'ट्रांसपोर्ट' : 'Transport', path: '/transport', icon: Truck },
            { section: secTransportOps, name: lang === 'hi' ? 'बूथ सूची' : 'Booths', path: '/booths', icon: Tent },
            { section: secTransportSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
        ];
    }

    // 4. BOOTH MANAGER
    if (role === 'WORKER' && workerType === 'BOOTH_MANAGER') {
        const secBoothVoter = lang === 'hi' ? 'मतदाता व बूथ आधार' : 'Voter Base & Booths';
        const secBoothGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
        const secBoothTeam = lang === 'hi' ? 'संगठन व कार्य' : 'Team & Task Management';
        const secBoothProgress = lang === 'hi' ? 'प्रचार व प्रोग्रेस' : 'Campaign & Progress';
        const secBoothSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
        const secBoothSettings = lang === 'hi' ? 'खर्च, एडमिन संपर्क व सेटिंग्स' : 'Settings';

        return [
            ...(can('dashboard') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
            ...(can('voter_management') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
            ...(can('eci_updates') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'ECI अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
            ...(can('booth_management') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'बूथ' : 'Booth Management', path: '/booths', icon: Tent }] : []),
            ...(can('village_ward') || can('booth_management') ? [{ section: secBoothVoter, name: lang === 'hi' ? 'गांव/वार्ड' : 'Villages/Wards', path: '/village-ward', icon: MapPin }] : []),
            ...(can('jansampark') ? [{ section: secBoothGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
            ...(can('events') ? [{ section: secBoothGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
            ...(can('issues') ? [{ section: secBoothGround, name: lang === 'hi' ? 'समस्याएं' : 'Issues', path: '/issues', icon: AlertTriangle }] : []),
            ...(can('worker_management') ? [{ section: secBoothTeam, name: lang === 'hi' ? 'टीम' : 'Team', path: '/workers', icon: Users }] : []),
            ...(can('tasks') ? [{ section: secBoothTeam, name: lang === 'hi' ? 'कार्य' : 'Tasks', path: '/worker/tasks', icon: ListTodo }] : []),
            ...(can('campaign_progress') ? [{ section: secBoothProgress, name: lang === 'hi' ? 'कैंपेन प्रोग्रेस' : 'Campaign Progress', path: '/campaign-progress', icon: TrendingUp }] : []),
            ...(can('surveys') ? [{ section: secBoothSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
            ...getEvmItems(secBoothSurveys),
            ...(can('poll_day') ? [{ section: secBoothSurveys, name: lang === 'hi' ? 'वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),
            { section: secBoothSettings, name: lang === 'hi' ? 'सेटिंग' : 'Settings', path: '/profile', icon: Settings },
        ];
    }

    // 5. PANNA PRAMUKH
    if (role === 'WORKER' && workerType === 'PANNA_PRAMUKH') {
        const secPannaVoter = lang === 'hi' ? 'मतदाता आधार' : 'Voter Base';
        const secPannaGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
        const secPannaTask = lang === 'hi' ? 'कार्य प्रबंधन' : 'Task Management';
        const secPannaProgress = lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report';
        const secPannaSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
        const secPannaSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

        return [
            ...(can('dashboard') ? [{ section: secPannaVoter, name: lang === 'hi' ? 'पन्ना डैशबोर्ड' : 'Page Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
            ...(can('voter_management') ? [{ section: secPannaVoter, name: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
            ...(can('eci_updates') ? [{ section: secPannaVoter, name: lang === 'hi' ? 'चुनाव आयोग अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
            ...(can('jansampark') ? [{ section: secPannaGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
            ...(can('events') ? [{ section: secPannaGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
            ...(can('issues') ? [{ section: secPannaGround, name: lang === 'hi' ? 'समस्या दर्ज करें' : 'Help/Issue', path: '/issues', icon: AlertTriangle }] : []),
            ...(can('tasks') ? [{ section: secPannaTask, name: lang === 'hi' ? 'मेरे कार्य' : 'Tasks', path: '/worker/tasks', icon: ListTodo }] : []),
            ...(can('campaign_progress') ? [{ section: secPannaProgress, name: lang === 'hi' ? 'पन्ना प्रोग्रेस रिपोर्ट' : 'Page Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),
            ...(can('surveys') ? [{ section: secPannaSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
            ...getEvmItems(secPannaSurveys),
            ...(can('poll_day') ? [{ section: secPannaSurveys, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),
            { section: secPannaSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
        ];
    }

    // 6. FIELD WORKER / GROUND WORKER
    if (role === 'WORKER' && (workerType === 'FIELD' || workerType === 'GROUND')) {
        const secFieldVoter = lang === 'hi' ? 'मतदाता आधार' : 'Voter Base';
        const secFieldGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
        const secFieldTask = lang === 'hi' ? 'कार्य प्रबंधन' : 'Task Management';
        const secFieldProgress = lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report';
        const secFieldSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
        const secFieldSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

        return [
            ...(can('dashboard') ? [{ section: secFieldVoter, name: lang === 'hi' ? 'वालंटियर डैशबोर्ड' : 'Ground Worker Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
            ...(can('voter_management') ? [{ section: secFieldVoter, name: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
            ...(can('eci_updates') ? [{ section: secFieldVoter, name: lang === 'hi' ? 'चुनाव आयोग अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
            ...(can('jansampark') ? [{ section: secFieldGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
            ...(can('events') ? [{ section: secFieldGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
            ...(can('issues') ? [{ section: secFieldGround, name: lang === 'hi' ? 'समस्या दर्ज करें' : 'Report Issue', path: '/issues', icon: AlertTriangle }] : []),
            ...(can('tasks') ? [{ section: secFieldTask, name: lang === 'hi' ? 'मेरे कार्य' : 'My Tasks', path: '/worker/tasks', icon: ListTodo }] : []),
            ...(can('campaign_progress') ? [{ section: secFieldProgress, name: lang === 'hi' ? 'ग्राउंड प्रोग्रेस रिपोर्ट' : 'Ground Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),
            ...(can('surveys') ? [{ section: secFieldSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
            ...getEvmItems(secFieldSurveys),
            ...(can('poll_day') ? [{ section: secFieldSurveys, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),
            { section: secFieldSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
        ];
    }

    // 7. Generic fallback for WORKER
    if (role === 'WORKER') {
        const secGenVoter = lang === 'hi' ? 'मतदाता आधार' : 'Voter Base';
        const secGenGround = lang === 'hi' ? 'धरातल व जनसंपर्क' : 'Ground & Field Operations';
        const secGenTask = lang === 'hi' ? 'कार्य प्रबंधन' : 'Task Management';
        const secGenProgress = lang === 'hi' ? 'प्रोग्रेस रिपोर्ट' : 'Progress Report';
        const secGenSurveys = lang === 'hi' ? 'सर्वे, ईवीएम व मतदान दिवस' : 'Surveys, EVM & Poll Day';
        const secGenSettings = lang === 'hi' ? 'सेटिंग्स' : 'Settings';

        return [
            ...(can('dashboard') ? [{ section: secGenVoter, name: lang === 'hi' ? 'वालंटियर डैशबोर्ड' : 'Worker Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
            ...(can('voter_management') ? [{ section: secGenVoter, name: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters', path: '/voters', icon: Vote }] : []),
            ...(can('eci_updates') ? [{ section: secGenVoter, name: lang === 'hi' ? 'चुनाव आयोग अपडेट' : 'ECI Updates', path: '/eci-updates', icon: ShieldCheck }] : []),
            ...(can('jansampark') ? [{ section: secGenGround, name: lang === 'hi' ? 'जनसंपर्क' : 'Jansampark', path: '/jansampark', icon: Handshake }] : []),
            ...(can('events') ? [{ section: secGenGround, name: lang === 'hi' ? 'इवेंट' : 'Events & Meetings', path: '/events', icon: Calendar }] : []),
            ...(can('issues') ? [{ section: secGenGround, name: lang === 'hi' ? 'समस्या दर्ज करें' : 'Report Issue', path: '/issues', icon: AlertTriangle }] : []),
            ...(can('tasks') ? [{ section: secGenTask, name: lang === 'hi' ? 'मेरे कार्य' : 'My Tasks', path: '/worker/tasks', icon: ListTodo }] : []),
            ...(can('campaign_progress') ? [{ section: secGenProgress, name: lang === 'hi' ? 'ग्राउंड प्रोग्रेस रिपोर्ट' : 'Ground Progress Report', path: '/campaign-progress', icon: TrendingUp }] : []),
            ...(can('surveys') ? [{ section: secGenSurveys, name: lang === 'hi' ? 'जनमत सर्वे' : 'Janmat Survey', path: '/surveys', icon: BarChart3 }] : []),
            ...getEvmItems(secGenSurveys),
            ...(can('poll_day') ? [{ section: secGenSurveys, name: lang === 'hi' ? 'मतदान वॉर रूम (LIVE)' : 'War Room (LIVE)', path: '/poll-day', icon: Zap }] : []),
            { section: secGenSettings, name: lang === 'hi' ? 'प्रोफाइल सेटिंग' : 'Profile Settings', path: '/profile', icon: Settings },
        ];
    }

    return [];
}
