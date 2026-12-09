# 🏛️ Voteraction Architecture & System Map

## 1. Tech Stack Summary
- **Frontend Framework:** Next.js 16 (App Router & Turbopack), React 19, TypeScript 5
- **Styling & UI:** Tailwind CSS, Lucide Icons, Vanilla inline theme styles for high-performance offline rendering
- **Database & ORM:** PostgreSQL (Production VPS), SQLite (Fallback/Dev), Prisma ORM 5.11+
- **Authentication & Authorization:** NextAuth.js (Auth.js v5) with JWT & Cookie Session isolation
- **Offline & Local-First Engine:** Service Worker (`sw.js` v7), IndexedDB (Dexie/native wrapper `voter-store.ts`), Chunk Streaming Engine (`/api/offline-sync`)
- **Desktop & Native Packaging:** Electron (Windows NSIS in-place auto-update installer), Capacitor (Android APK)
- **Deployment & Infra:** Linux VPS (`/var/www/voteraction`), Nginx reverse proxy with byte-range static delivery, PM2 process management (`voteraction` process 0)

---

## 2. Folder Structure & Module Map

```
voteraction/
├── .antigravity/                   # System rules & agent execution protocols
│   └── rules.md
├── android/                        # Capacitor Android native project (Gradle build, assets, mipmaps)
├── electron/                       # Electron desktop application shell
│   ├── main.js                     # Electron main process (browser window, splash, local/remote routing)
│   ├── preload.js                  # IPC bridges
│   ├── splash.html                 # Startup splash screen
│   └── icon.ico                    # Windows application icon
├── prisma/                         # Database schema & migrations
│   └── schema.prisma               # Prisma models (User, Candidate, Assembly, Booth, Voter, Worker, Task, etc.)
├── public/                         # Static assets served by Next.js & Nginx
│   ├── apps/                       # Downloadable application installers (voteraction_setup.exe, voteraction.apk)
│   ├── brand-logo.png              # Horizontal official branding with typography
│   ├── brand-vertical.png          # Stacked brand emblem + VoterAction typography
│   ├── brand-icon.png / icon.png   # 512x512 square high-res application icons
│   ├── favicon.ico / icon.ico      # Multi-size binary icon containers
│   ├── manifest.json               # Progressive Web App (PWA) manifest
│   └── sw.js                       # Service worker with offline route cache & asset fallback
├── src/
│   ├── app/                        # Next.js App Router root
│   │   ├── (app)/                  # Authenticated application shell layout & pages
│   │   │   ├── admin/              # SuperAdmin & Admin control panels (Assemblies, Users, Parties, Master Data)
│   │   │   ├── apps/               # App download portal (Windows / Android)
│   │   │   ├── booths/             # Booth management & analytics
│   │   │   ├── dashboard/          # Candidate & campaign executive dashboards
│   │   │   ├── households/         # Household clustering & family mapping
│   │   │   ├── survey/             # Voter survey builder & real-time analytics
│   │   │   ├── voters/             # Voter list, live search, advanced filters & offline data views
│   │   │   └── workers/            # Worker & Panna Pramukh assignments
│   │   ├── actions/                # Server Actions (auth, admin, voters, workers, notifications, leads)
│   │   ├── api/                    # API Route Handlers
│   │   │   ├── auth/               # NextAuth session routes
│   │   │   ├── offline-sync/       # High-speed chunked voter data sync (chunk 0 metadata, 1..N voter batches)
│   │   │   ├── assembly/           # Assembly PDF queueing and Form 20 imports
│   │   │   └── voters/             # Data import, queue processing, and voter mutations
│   │   ├── login/                  # User authentication page
│   │   ├── layout.tsx              # Root Layout, fonts, themes, metadata & ServiceWorker registration
│   │   ├── page.tsx                # Public landing page & lead generation
│   │   └── middleware.ts           # Authentication gatekeeper & static asset bypass
│   ├── components/                 # React UI Components
│   │   ├── offline/
│   │   │   └── OfflineManager.tsx  # Background voter downloader, indexedDB chunk stream & auto-sync engine
│   │   ├── Header.tsx              # Application header, notification counter, manual sync & profile actions
│   │   ├── Sidebar.tsx             # Collapsible dynamic navigation bar with role-based routing
│   │   ├── TopSyncProgressBar.tsx  # Viewport top live sync progress bar with auto-hide completion
│   │   └── OfflineSyncManager.tsx  # Layout container combining OfflineManager & TopSyncProgressBar
│   ├── context/                    # React Contexts (ViewContext, LayoutContext)
│   └── lib/                        # Core utilities & domain engines
│       ├── prisma.ts               # Global Prisma client singleton
│       ├── voter-store.ts          # Client IndexedDB store (100% offline querying, search & filter engine)
│       ├── offline-sync-engine.ts  # Mutation sync queue (offline writes to online server flush)
│       └── features.ts             # Feature flag manager
├── ARCHITECTURE.md                 # Architecture documentation (this file)
└── package.json                    # Dependencies, scripts, and Electron builder configuration
```

---

## 3. Core Workflows & Data Flow Patterns

### A. Offline-First Voter Sync Architecture
```
[User Device (Browser / Android / Windows)]
       │
       ├──► 1. App Launches -> ServiceWorker ('sw.js') serves shell instantly
       ├──► 2. OfflineManager checks IndexedDB count vs Server count
       │         └── If count < Server Total:
       │               ├── GET /api/offline-sync?chunk=0 (Booths, Workers, Total Chunks)
       │               ├── Displays <TopSyncProgressBar /> (e.g., "🔄 12% (44,000 / 3,66,000 मतदाता)")
       │               └── Streams Chunks 1..N (2,500 voters/chunk) into IndexedDB
       │               └── On 100%: Shows "✓ पूरा डेटा ऑफलाइन तैयार है!" and auto-hides
       │
       └──► 3. Offline Operations (No Internet):
                 ├── Search & Filter queries run directly against IndexedDB (voter-store.ts)
                 └── Support status / tag updates are saved locally and queued in localStorage queue
                 └── When network reconnects ('online' event), write queue is flushed to server
```

### B. Deployment & VPS Sync
- **Local Machine:** `c:\Users\creatiAV\Projects\voteraction`
- **VPS Target Directory:** `/var/www/voteraction` (Running under PM2 process ID 0 `voteraction`)
- **Static Assets Routing:** Nginx serves `/apps/` directly for fast resume-capable EXE & APK downloads. All static files (`.png`, `.ico`, `.js`, `.css`) bypass NextAuth middleware directly.
