# Graph Report - PingPong  (2026-11-30)

## Corpus Check
- 38 files · ~10,951 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .conf 1)

## Summary
- 291 nodes · 613 edges · 22 communities (15 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App.tsx
- cn
- server/package.json
- mockStore.ts
- types/index.ts
- backend
- compilerOptions
- dependencies
- devDependencies
- compilerOptions
- client/package.json
- HomePage
- PingPong — Production Server Incident Copilot Plan
- vite.config.ts
- main.tsx
- scripts
- class-variance-authority
- @radix-ui/react-separator
- @radix-ui/react-slot

## God Nodes (most connected - your core abstractions)
1. `cn()` - 31 edges
2. `react` - 20 edges
3. `Badge()` - 19 edges
4. `Button` - 15 edges
5. `HomePage()` - 15 edges
6. `compilerOptions` - 15 edges
7. `ConnectionsStatusPage()` - 14 edges
8. `ProfileTeamPage()` - 14 edges
9. `lucide-react` - 12 edges
10. `ConnectModal()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `App()` --calls--> `ConnectModal()`  [EXTRACTED]
  client/src/App.tsx → client/src/components/ConnectModal.tsx
- `App()` --calls--> `Sidebar()`  [EXTRACTED]
  client/src/App.tsx → client/src/components/Sidebar.tsx
- `App()` --calls--> `HomePage()`  [EXTRACTED]
  client/src/App.tsx → client/src/pages/HomePage.tsx
- `ConnectModal()` --calls--> `Badge()`  [EXTRACTED]
  client/src/components/ConnectModal.tsx → client/src/components/ui/badge.tsx
- `ConnectModal()` --calls--> `Button`  [EXTRACTED]
  client/src/components/ConnectModal.tsx → client/src/components/ui/button.tsx

## Import Cycles
- None detected.

## Communities (22 total, 7 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.20
Nodes (27): App(), FileTree(), Avatar, AvatarFallback, Badge(), Button, ButtonProps, buttonVariants (+19 more)

### Community 1 - "cn"
Cohesion: 0.15
Nodes (20): ConnectModal(), ConnectModalProps, FileTreeProps, TreeNode(), Sidebar(), navLinkClass(), SidebarProps, BadgeProps (+12 more)

### Community 2 - "server/package.json"
Cohesion: 0.09
Nodes (28): cors, dotenv, express, tsx, @types/cors, @types/express, @types/node, dependencies (+20 more)

### Community 3 - "mockStore.ts"
Cohesion: 0.10
Nodes (25): ConnectedRepo, EdgeRelation, FileTreeItem, GraphLink, GraphNode, HumanHistoryItem, initialFileTree, initialLinks (+17 more)

### Community 4 - "types/index.ts"
Cohesion: 0.11
Nodes (21): TwinEyeAvatar(), TwinEyeAvatarProps, fallbackGraphifyData, HomePageProps, SpeechRecognitionEventLike, SpeechRecognitionLike, AgentState, ConnectedRepo (+13 more)

### Community 5 - "backend"
Cohesion: 0.09
Nodes (22): build, condition, container_name, environment, healthcheck, ports, restart, context (+14 more)

### Community 6 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, baseUrl, isolatedModules, jsx, lib, module, moduleDetection (+8 more)

### Community 7 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, clsx@^2.1.1, lucide-react@^0.468.0, @radix-ui/react-dialog@^1.1.4, @radix-ui/react-scroll-area@^1.2.2, @radix-ui/react-tabs@^1.1.2, @radix-ui/react-tooltip@^1.1.6, react@^18.3.1 (+8 more)

### Community 8 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, tailwindcss@^3.4.17, tailwindcss-animate@^1.0.7, @types/react@^18.3.18, @types/react-dom@^18.3.5, typescript@^5.7.2 (+7 more)

### Community 9 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, outDir, resolveJsonModule, rootDir (+4 more)

### Community 10 - "client/package.json"
Cohesion: 0.18
Nodes (10): agentation@^3.1.2, @radix-ui/react-avatar@^1.1.2, react-router-dom@^7.1.1, name, private, type, version, agentation (+2 more)

### Community 11 - "HomePage"
Cohesion: 0.40
Nodes (8): HomePage(), clearSilenceTimer(), finalizeVoiceInput(), handleFormSubmit(), scheduleSilenceAutoSend(), speakText(), submitQuestion(), toggleListening()

### Community 12 - "PingPong — Production Server Incident Copilot Plan"
Cohesion: 0.25
Nodes (7): 1. Overview, 2. Architecture & Directory Separation, 3. Visual Theme & Design System, 4. Layout & Pages, 5. Backend API Endpoints (`server/`), 6. Docker Setup, PingPong — Production Server Incident Copilot Plan

### Community 13 - "vite.config.ts"
Cohesion: 0.33
Nodes (4): vite@^6.0.6, @vitejs/plugin-react@^4.3.4, vite, @vitejs/plugin-react

### Community 15 - "scripts"
Cohesion: 0.50
Nodes (4): scripts, build, dev, preview

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `cn` to `App.tsx`, `types/index.ts`, `dependencies`, `client/package.json`, `main.tsx`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `server/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0896551724137931 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `dependencies` to `App.tsx`, `cn`, `client/package.json`, `types/index.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `mockStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10052910052910052 - nodes in this community are weakly interconnected._
- **Why does `HomePage()` connect `HomePage` to `App.tsx`, `types/index.ts`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `types/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `backend` be split into smaller, more focused modules?**
  _Cohesion score 0.09486166007905138 - nodes in this community are weakly interconnected._