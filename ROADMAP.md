# NaviEU Product Roadmap

> **Last Updated:** 2026-12-15
> **Status:** V1 Released (v0.1.0) — V2 Released (v0.2.0) — V2.x Released (v0.2.1) — V2.x Patch (v0.2.2) — V3 In Progress (governed AI layer shipped in v0.3.0)

This roadmap outlines NaviEU's development trajectory. It is a living document — priorities evolve based on community feedback, contributor availability, and technical discovery.

---

## 🎯 Strategic Pillars

Every feature in NaviEU maps to one of four strategic pillars:

| Pillar | Description | Status |
|--------|-------------|--------|
| **Reliability** | Navigation that never fails, anywhere, under any condition | 🟢 Active |
| **Intelligence** | AI-powered features that enhance exploration without compromising privacy | 🟢 Active |
| **Community** | Tools for sharing, collaboration, and decentralized map improvement | 🔵 Future |
| **Freedom** | True independence from infrastructure, subscriptions, and surveillance | 🟢 Active |

---

## ✅ V1 — Foundation (Released: v0.1.0)

*Goal: Establish rock-solid offline navigation that works everywhere in Europe.*

- [x] Offline vector map rendering (MapLibre GL)
- [x] Turn-by-turn navigation with voice guidance
- [x] Multi-modal routing (car, bike, pedestrian)
- [x] Regional map downloads (country & custom)
- [x] OpenStreetMap data integration
- [x] Basic POI search (offline geocoding)
- [x] GPX import/export
- [x] Multiple map themes (default, outdoor, dark)
- [x] Android & iOS platform support
- [x] Privacy-first architecture (zero telemetry)
- [x] Local SQLite storage
- [x] Clean Architecture codebase

---

## ✅ V2 — Exploration Intelligence (Released: v0.2.0)

*Goal: Transform NaviEU from a navigation tool into an exploration companion.*

### 🗻 3D Terrain Visualization
- [x] Real-time 3D terrain rendering with MapLibre GL (Terrarium DEM)
- [x] Pitch & rotate controls for immersive exploration
- [x] Adjustable height exaggeration (1× / 1.5× / 2× / 3×)
- [x] Hillshading with dynamic sunlight simulation
- [x] 3D building extrusion for city exploration
- [x] Atmospheric sky rendering
- [x] Live elevation readout at cursor
- [x] Lazy-loaded performance (code-splitting)

### 🥾 Trail Memory System (Signature Feature)
- [x] Coverage tracking (fog of war) with configurable precision
- [x] Coverage visualization — dynamically revealed areas on map
- [x] Loop detection with completion achievements
- [x] Adaptive GPS sampling (battery-aware)
- [x] Douglas-Peucker path compression
- [x] Auto-save sessions to IndexedDB
- [x] Exploration statistics (distance, duration, elevation, area, speed)
- [x] Achievement system with unlockable badges
- [x] Color-coded trail heatmaps (speed/elevation)
- [x] Session management (browse, rename, delete, replay)
- [x] Return-to-start navigation

### 👤 User Profiles
- [x] Persistent user profiles with localStorage
- [x] Avatar selection (themed explorers)
- [x] Explorer stats dashboard (lifetime stats)
- [x] Privacy-first local-only storage

### 🗺️ Map & UX Improvements
- [x] Dual map engine (Leaflet 2D + MapLibre GL 3D)
- [x] Seamless 2D/3D mode switching
- [x] Search bar redesign (fixed overlap issues)
- [x] CartoDB tile layers (Voyager light + Dark Matter)
- [x] Smoother map pan/zoom interactions
- [x] GPS tracking stability improvements
- [x] Progressive Web App (PWA) support
- [x] Onboarding flow for first-time users
- [x] Settings menu with customizable preferences
- [x] NaviBot assistant for guidance

---

## ✅ V2.x — Maintenance & Public Transport (Released: v0.2.1)

### 🗻 3D Terrain Fixes
- [x] Fixed raster tile loading ({s} → explicit subdomains)
- [x] Removed invalid {r} retina placeholder
- [x] Added error boundary with retry UI
- [x] Added dark mode toggle for 3D maps
- [x] Graceful building layer fallback

### 🚆 Public Transport Live Arrivals
- [x] TfL Unified API integration (UK / London) — Tube, bus, DLR, Overground, Elizabeth line, tram
- [x] v6.db.transport.rest integration (Czech Republic / EU trains)
- [x] Auto-detect region from GPS coordinates
- [x] Manual region override (UK / Czech / Auto)
- [x] Nearby stops discovery
- [x] Live arrival countdowns with auto-refresh
- [x] Line status overview for UK
- [x] Platform & delay info for Czech/EU
- [x] Colour-coded line badges

### 🛡️ Privacy Enhancements
- [x] "Auto-clear after use" toggle
- [x] One-switch data destruction after search / navigation / trail
- [x] Wipes trails, explored cells, achievements, history, profile, routes

---

## 🔧 V2.x Patch — Public Transport API Fix (Released: v0.2.2)

*Goal: Fix "API key required" errors caused by upstream API changes.*

### 🚆 Transit Backend Replacement
- [x] Diagnosed root causes: `v6.db.transport.rest` shutdown (DNS NXDOMAIN) + TfL anonymous API blocked by Cloudflare (HTTP 403)
- [x] **Transitous integration** (`api.transitous.org`) — community-run MOTIS instance, no API key, CORS-enabled, live real-time data for all of Europe
- [x] Transitous is now the default backend for UK, Czech Republic, and all of Europe
- [x] **Prague PID city coverage** — full trams, buses, and metro via Transitous (previously trains-only)
- [x] **TfL optional API key** — Settings → API Keys → free `app_key` from api-portal.tfl.gov.uk unlocks native TfL line colours + Tube status; automatic Transitous fallback without a key
- [x] Friendly fallback notice with link to key settings
- [x] Removed dead `db-rest-api.ts` client

---

## ✅ V3 — Governed AI Layer (Released: v0.3.0, 2026-12-15)

*Goal: Every AI call in NaviEU passes through one governed door — policy, guardrails, audit — adapted from the architecture of off-grid-ai/OGAC and re-implemented on-device.*

### 🤖 Governed AI Gateway (`src/og/`)
- [x] **Single gateway for all model calls** — route → guard → execute → judge → audit flow
- [x] **Egress leash** — per-data-class decisions (precise GPS / routes / personal / chat / public): On-device default, Cloud opt-in, Blocked tightening-only
- [x] **Hard org floor** — precise_location can never leave the device, enforced in code, not just policy
- [x] **Regex PII floor** — emails, phones, UK postcodes, IPs, card/SSN-like numbers redacted before any egress; always on
- [x] **ML scanner hook** — optional LLM-Guard-compatible endpoint, fail-closed when unreachable
- [x] **Three pipelines** — NaviBot Q&A, Trip Planning, Translation (model + guardrails + evals bound per use case)
- [x] **NaviBot rewired through the gateway** — every answer policy-resolved, masked, judged, and audited
- [x] **Append-only signed audit log** — hash-chained records in IndexedDB with device HMAC signature; one-tap chain verification
- [x] **Observability** — per-pipeline calls / blocks / cloud egress / latency / estimated cost
- [x] **Gateway console UI** — Settings → AI Gateway: policy editor, guardrail status, pipeline test runs, cloud provider config, audit viewer
- [x] **Honest cloud provider model** — no default endpoint; fail-closed with clear explanation when policy allows cloud but nothing is configured

---

## 🚧 V3 — Exploration Intelligence v2

*Goal: Enhanced navigation with route sharing, multi-stop planning, and deeper exploration tools.*

**Status:** In progress — [Help wanted](https://github.com/bobcat47/NaviEU/labels/help%20wanted)

### Enhanced Navigation
- [ ] **Multi-stop Route Planning** — Up to 10 waypoints with optimal ordering
- [ ] **Route Comparison** — Side-by-side comparison of alternative routes
- [ ] **Custom Route Preferences** — User-defined weights for speed, scenery, elevation, surface
- [ ] **Route Sharing** — Share routes via QR code, local network (no internet), or file export
- [ ] **Route Collections** — Save and organize favorite routes into folders
- [ ] **Breadcrumb Navigation** — Drop waypoints and navigate back without a planned route

### Public Transport v2
- [ ] **Journey Planner** — Plan A-to-B trips combining walking + public transport
- [x] **Czech PID City Transport** — Prague tram/bus/metro coverage via Transitous (v0.2.2; Golemio no longer required)
- [ ] **More European Cities** — Berlin (BVG), Vienna (Wiener Linien), Paris (RATP), Amsterdam (GVB)
- [ ] **Saved PT Stops** — Bookmark frequently used stops for instant arrival checks
- [ ] **Service Alert Notifications** — Push alerts for delays on favourite lines

### Exploration Mode
- [ ] **Wander Mode UI** — Map-centric interface optimized for destination-free exploration
- [ ] **Discovery Auto-Logging** — Automatically record interesting points encountered
- [ ] **Landmark-Based Directions** — "Turn left at the church" instead of "Turn left in 200m"
- [ ] **Scenic Route Discovery** — Community and AI-suggested beautiful paths
- [ ] **Exploration Goals** — "Visit 80% of Paris 4th arrondissement" with progress tracking

### Enhanced POI System
- [ ] **European POI Database** — Curated points of interest across all European countries
- [ ] **Local Scoring Algorithm** — On-device ranking of POIs by relevance and quality
- [ ] **POI Collections** — Themed collections: "Best viewpoints in the Alps", "Roman ruins in France"
- [ ] **User POI Notes** — Add personal notes and photos to any POI (stored locally)
- [x] **POI Detail Cards** — Rich information with photos and community reviews (v0.3.0)

### Platform & Performance
- [ ] **Background Navigation** — Improved background location handling
- [ ] **Battery Optimization v2** — Enhanced sensor fusion and adaptive GPS polling
- [ ] **Map Data Delta Updates** — Incremental map updates instead of full re-downloads
- [ ] **Faster Map Downloads** — Parallel chunk downloading, resumable transfers

**Target Release:** Q1 2026
**Milestone:** [V3 Tracking Issue](https://github.com/bobcat47/NaviEU/milestone/3)

---

## 🔮 V4 — Local AI Guide

*Goal: On-device intelligence that personalizes navigation without compromising privacy.*

**Status:** Foundation laid — governed gateway + pipelines shipped in v0.3.0; model work continues

### Governed AI (shipped, v0.3.0)
- [x] **AI Gateway** — one governed door for all model calls (OGAC-adapted architecture)
- [x] **Egress policy engine** — per-data-class local/cloud/blocked with org floors
- [x] **PII guardrails + judge** — regex floor always on, heuristic groundedness judging
- [x] **Signed audit log** — append-only, hash-chained, device-signed, verifiable in-app

### On-Device AI Engine
- [ ] **Route Preference Learning** — Local ML model learns routing preferences from user behavior
- [ ] **Smart Exploration Suggestions** — Context-aware recommendations for nearby unvisited places
- [ ] **Predictive Map Pre-fetching** — AI predicts which map regions to cache before you need them
- [ ] **Natural Language Route Queries** — "Show me a scenic 10km loop near here" processed locally
- [ ] **Adaptive ETA Prediction** — Context-aware arrival times based on terrain, weather patterns, personal pace
- [ ] **WebLLM / local LLM runtime** — true on-device LLM inference wired into the gateway's local provider slot

### Enhanced Exploration Intelligence
- [ ] **Trail Completion System** — Track completion of hiking trails, cycling routes, city walks
- [ ] **Personal Exploration Stats** — Lifetime distance, countries visited, unique trails completed
- [ ] **Seasonal Recommendations** — Local AI suggests activities based on season and location
- [ ] **Trail Difficulty Estimation** — AI-calculated difficulty based on elevation, surface, and user fitness

### European Integration
- [ ] **European Long-Distance Trails** — E-paths (E1, E2, E3...), GR routes, national cycle networks
- [ ] **Country-Specific Features** — Alpine routing, fjord navigation, Mediterranean coastal paths
- [ ] **Regulatory Compliance** — GDPR-native design, accessibility standards (EN 301 549)
- [ ] **European Language Support** — Voice guidance and UI in 20+ European languages

### Advanced Features
- [ ] **Offline Satellite Imagery** — Cached satellite views for key regions
- [ ] **Indoor Navigation** — Transit hub and airport indoor maps where available
- [ ] **Wearable Support** — Companion app for Wear OS and watchOS
- [ ] **Integration with External Sensors** — Heart rate, cadence, temperature for activity tracking

**Target Release:** Q2 2026
**Depends on:** V3 stable release, TensorFlow Lite integration

---

## 🔮 V5 — Mesh Navigation Layer

*Goal: Decentralized navigation infrastructure that works when all else fails.*

**Status:** Vision phase — architectural exploration, RFCs welcome

> V5 represents NaviEU's most ambitious vision: a navigation network that functions entirely through peer-to-peer mesh communication, enabling coordination, safety, and shared intelligence without any central infrastructure.

### Reticulum Protocol Integration
- [ ] **Reticulum Stack** — Integrate [Reticulum](https://github.com/markqvist/Reticulum) for cryptographic mesh networking
- [ ] **Mesh Bootstrap** — Automatic mesh network formation between nearby NaviEU devices
- [ ] **Encrypted Messaging** — Direct and group messaging between users without internet
- [ ] **Identity System** — Cryptographic identities for mesh participants (no phone/email required)

### Peer-to-Peer Navigation
- [ ] **Live Position Sharing** — Share real-time location with trusted contacts over mesh
- [ ] **Shared Waypoints** — Broadcast points of interest to nearby mesh participants
- [ ] **Team Navigation** — Coordinate group movements with shared routes and rendezvous points
- [ ] **Route Propagation** — Share route conditions and updates through the mesh

### Emergency & Safety
- [ ] **Emergency Beacon** — Broadcast distress signals with location to all nearby devices
- [ ] **Check-in System** — Scheduled safety check-ins with automatic alerts
- [ ] **Rescue Coordination** — Mesh-based coordination for search and rescue operations
- [ ] **Offline SOS** — Emergency communication even in complete infrastructure blackout

### Decentralized Intelligence
- [ ] **Community Map Updates** — Share map corrections and POI additions via mesh
- [ ] **Local AI Coordination** — Federated learning of route preferences across mesh nodes
- [ ] **Decentralized POI Ranking** — Community-driven POI quality scoring without central servers
- [ ] **Mesh Map Relay** — Propagate map data through the mesh to newly joined nodes

### Mesh Discovery
- [ ] **Node Discovery** — Automatic detection and connection to nearby mesh participants
- [ ] **Multi-hop Routing** — Messages relay through intermediate nodes for extended range
- [ ] **Store-and-Forward** — Delayed message delivery when recipients are temporarily out of range
- [ ] **Mesh Density Mapping** — Visualize mesh coverage and node density

**Target Release:** 2027
**Depends on:** Reticulum maturity, hardware availability, V4 stable

---

## 📊 Cross-Cutting Initiatives

These efforts run continuously across all versions:

### Accessibility
- [ ] Screen reader optimization (TalkBack, VoiceOver)
- [ ] High contrast map themes
- [ ] Adjustable font sizes throughout UI
- [ ] Voice-first navigation mode
- [ ] Motor impairment-friendly gesture alternatives

### Internationalization
- [ ] UI translations: German, French, Spanish, Italian, Polish, Dutch, Portuguese, Swedish, Czech, Hungarian, Romanian, Greek, Croatian, Bulgarian, Slovak, Slovenian, Lithuanian, Latvian, Estonian, Finnish, Danish, Irish, Maltese
- [ ] Right-to-left (RTL) layout support
- [ ] Voice guidance in all supported languages
- [ ] Regional terminology adaptation

### Performance
- [ ] Target: 60fps map rendering on mid-range devices
- [ ] Target: <2s cold start to interactive map
- [ ] Target: <5s route calculation for 500km routes
- [ ] Target: <8% battery per hour of active navigation
- [ ] Target: <500MB storage for full country maps

### Testing & Quality
- [ ] 80%+ code coverage
- [ ] Integration tests for all navigation flows
- [ ] Performance benchmarks in CI
- [ ] Device farm testing (100+ device models)
- [ ] Automated accessibility audits

---

## 🗳️ How Priorities Are Set

1. **Community Demand** — Most-requested features via GitHub issues and discussions
2. **Strategic Fit** — Alignment with NaviEU's core mission (privacy, offline, European)
3. **Technical Feasibility** — Available contributors and technical readiness
4. **Resource Availability** — Contributing developer capacity
5. **Milestone Dependencies** — Logical sequencing of features

### Influence the Roadmap

- 👍 **Vote on issues** — GitHub reactions help us gauge demand
- 💬 **Join discussions** — Share your use cases in [GitHub Discussions](https://github.com/bobcat47/NaviEU/discussions)
- 📝 **Submit RFCs** — Propose architectural changes via GitHub Issues
- 🔧 **Contribute** — Implementation is the strongest vote of priority

---

*This roadmap is a commitment to direction, not a guarantee of timeline. We move as fast as our community enables us to move.*
