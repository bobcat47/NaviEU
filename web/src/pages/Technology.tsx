import { useRef, useEffect } from 'react';
import { Link } from 'react-router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { motion } from 'framer-motion';
import {
  Server,
  Layers,
  Wifi,
  Zap,
  Database,
  Shield,
  Map,
  ChevronRight,
  Map as MapIcon,
  Route,
  Code,
  FileCode,
} from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ */
/*  DATA                                                               */
/* ------------------------------------------------------------------ */

const architectureSteps = [
  {
    icon: Database,
    title: 'OpenStreetMap',
    description: 'Raw geospatial data from the OpenStreetMap project — the Wikipedia of maps. Updated quarterly.',
  },
  {
    icon: Server,
    title: 'ETL Pipeline',
    description: 'Data is filtered, validated, and structured into an optimised routing graph with UK-specific corrections.',
  },
  {
    icon: Layers,
    title: 'Vector Tiles',
    description: 'Map data is encoded as compact Protocol Buffer tiles. Each zoom level has pre-filtered detail — coastlines at z6, buildings at z16.',
  },
  {
    icon: Wifi,
    title: 'Service Worker',
    description: 'A Service Worker intercepts all map tile requests. Offline? Serves from IndexedDB cache. Online? Fetches and caches for later.',
  },
  {
    icon: Zap,
    title: 'WASM Routing',
    description: 'A WebAssembly-compiled A* pathfinding engine runs entirely in your browser. No server round-trips. Zero latency.',
  },
];

const storageData = [
  { component: 'Road Network', size: 890, format: 'Vector Tiles', description: 'All UK roads, classified' },
  { component: 'Buildings', size: 340, format: 'Vector Tiles', description: 'Major city footprints' },
  { component: 'POIs', size: 120, format: 'GeoJSON', description: '250K points of interest' },
  { component: 'Coastline', size: 95, format: 'Vector Tiles', description: 'Detailed shoreline' },
  { component: 'Place Names', size: 45, format: 'SQLite', description: 'Searchable text index' },
  { component: 'Routing Graph', size: 810, format: 'Custom', description: 'Pre-computed for CH' },
];

const maxStorage = 890;

const benchmarkData = [
  { routeType: 'Short (intra-city)', distance: '2-5 miles', time: '<100ms' },
  { routeType: 'Medium (city-to-city)', distance: '50-150 miles', time: '<500ms' },
  { routeType: 'Long (cross-country)', distance: '300-600 miles', time: '<2s' },
];

const openSourceStack = [
  { technology: 'OpenStreetMap', purpose: 'Map data', licence: 'ODbL' },
  { technology: 'MapLibre GL', purpose: 'Map rendering', licence: 'BSD-3' },
  { technology: 'Valhalla', purpose: 'Routing engine', licence: 'MIT' },
  { technology: 'Nominatim', purpose: 'Geocoding', licence: 'GPL-2.0' },
  { technology: 'React', purpose: 'UI framework', licence: 'MIT' },
  { technology: 'Tailwind CSS', purpose: 'Styling', licence: 'MIT' },
  { technology: 'Dexie.js', purpose: 'IndexedDB wrapper', licence: 'Apache-2.0' },
];

const techListItems = [
  { icon: MapIcon, name: 'MapLibre GL JS', purpose: 'Vector map rendering' },
  { icon: Route, name: 'Valhalla / OSRM', purpose: 'Routing graph generation' },
  { icon: Database, name: 'Protocol Buffers', purpose: 'Tile encoding' },
  { icon: Code, name: 'WebAssembly', purpose: 'On-device computation' },
  { icon: Shield, name: 'Service Worker API', purpose: 'Offline caching' },
  { icon: Server, name: 'IndexedDB', purpose: 'Local storage' },
];

const faqItems = [
  {
    q: 'How does offline mapping work?',
    a: 'Service Worker caches vector tiles. Once visited, tiles are stored locally. Full UK can be pre-downloaded.',
  },
  {
    q: 'Does it drain my battery?',
    a: 'Less than streaming maps. No constant data connection needed. GPS is low-power.',
  },
  {
    q: 'How much storage do I need?',
    a: 'Full UK: 2.3 GB. London only: 180 MB. Just routes: <50 MB.',
  },
  {
    q: 'Is my location data private?',
    a: '100% private. No server logging. No tracking. No analytics. Location stays on your device.',
  },
  {
    q: 'How accurate is the routing?',
    a: 'Same data as commercial services. Updated weekly from OpenStreetMap.',
  },
  {
    q: 'Can I use it abroad?',
    a: 'Currently UK only. EU expansion planned.',
  },
  {
    q: 'How do I update the maps?',
    a: 'Automatic background updates when on WiFi. Manual update check in settings.',
  },
  {
    q: 'How does this compare to Google Maps?',
    a: 'Fully offline, no account required, no data collection, open source. Google requires constant connection and tracks you.',
  },
];

/* ------------------------------------------------------------------ */
/*  SECTION 1 — HERO (GSAP character-level animation)                  */
/* ------------------------------------------------------------------ */

function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);

  useGSAP(() => {
    if (!titleRef.current || !subtitleRef.current) return;

    const chars = titleRef.current.querySelectorAll('.char');
    gsap.set(chars, { opacity: 0, y: 30 });
    gsap.to(chars, {
      opacity: 1,
      y: 0,
      duration: 0.5,
      stagger: 0.015,
      ease: 'expo.out',
      delay: 0.2,
    });

    gsap.from(subtitleRef.current, {
      opacity: 0,
      y: 20,
      duration: 0.3,
      ease: 'expo.out',
      delay: 0.6,
    });
  }, { scope: containerRef });

  const titleText = 'The Tech Behind the Map';

  return (
    <section
      ref={containerRef}
      className="relative min-h-[45vh] flex items-center justify-center overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at 30% 50%, #1E3A5F 0%, #0B0F19 70%)',
      }}
    >
      {/* Animated mesh background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute w-[600px] h-[600px] rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.2) 0%, transparent 70%)',
            top: '10%',
            left: '20%',
          }}
        />
        <div
          className="absolute w-[400px] h-[400px] rounded-full opacity-10"
          style={{
            background: 'radial-gradient(circle, rgba(52,211,153,0.2) 0%, transparent 70%)',
            bottom: '5%',
            right: '15%',
          }}
        />
      </div>

      <div className="relative z-10 text-center px-4 max-w-[800px] mx-auto pt-20">
        {/* Eyebrow */}
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider mb-6"
          style={{
            background: 'rgba(56,189,248,0.12)',
            border: '1px solid rgba(56,189,248,0.25)',
            color: '#38BDF8',
          }}
        >
          <Server size={14} />
          TECHNOLOGY
        </div>

        {/* Title with character-level animation */}
        <h1
          ref={titleRef}
          className="font-display font-bold text-white leading-tight"
          style={{
            fontSize: 'clamp(32px, 5vw, 56px)',
            letterSpacing: '-0.03em',
          }}
        >
          {titleText.split('').map((char, i) => (
            <span key={i} className="char inline-block" style={{ whiteSpace: char === ' ' ? 'pre' : undefined }}>
              {char === ' ' ? '\u00A0' : char}
            </span>
          ))}
        </h1>

        {/* Subtitle */}
        <p
          ref={subtitleRef}
          className="text-[#94A3B8] font-medium mx-auto mt-4"
          style={{
            fontSize: 'clamp(15px, 2vw, 18px)',
            lineHeight: 1.6,
            maxWidth: 640,
          }}
        >
          Open data. Open source. Engineered for performance.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  SECTION 2 — ARCHITECTURE PIPELINE (GSAP ScrollTrigger)             */
/* ------------------------------------------------------------------ */

function ArchitectureSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const arrowsRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!stepsRef.current || !arrowsRef.current) return;

    const cards = stepsRef.current.querySelectorAll('.step-card');
    const arrows = arrowsRef.current.querySelectorAll('.arrow-connector');

    gsap.set(cards, { opacity: 0, y: 24 });
    gsap.set(arrows, { opacity: 0 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        const tl = gsap.timeline();

        cards.forEach((card, i) => {
          tl.to(card, {
            opacity: 1,
            y: 0,
            duration: 0.4,
            ease: 'expo.out',
          }, i * 0.1);

          if (i < arrows.length) {
            tl.to(arrows[i], {
              opacity: 1,
              duration: 0.3,
              ease: 'none',
            }, `-=0.2`);
          }
        });
      },
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="bg-[#111827] py-16 sm:py-20 lg:py-24">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider mb-4"
            style={{
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.25)',
              color: '#38BDF8',
            }}
          >
            ARCHITECTURE
          </div>
          <h2
            className="font-display font-bold text-white"
            style={{
              fontSize: 'clamp(24px, 3vw, 40px)',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            Architecture Pipeline
          </h2>
        </div>

        {/* Pipeline — desktop: row, mobile: horizontal scroll */}
        <div className="flex gap-2 lg:gap-3 items-stretch overflow-x-auto pb-4 lg:pb-0 lg:overflow-visible -mx-4 px-4 lg:mx-0 lg:px-0">
          <div ref={stepsRef} className="flex gap-2 lg:gap-3 items-stretch min-w-max lg:min-w-0 lg:w-full">
            {architectureSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={index} className="flex items-stretch gap-2 lg:gap-3">
                  {/* Card */}
                  <motion.div
                    className="step-card flex flex-col items-center text-center p-4 sm:p-5 rounded-[10px] w-[200px] sm:w-[220px] lg:flex-1 lg:w-auto"
                    style={{
                      background: 'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
                      border: '1px solid rgba(255,255,255,0.06)',
                    }}
                    whileHover={{
                      borderColor: 'rgba(56,189,248,0.4)',
                      y: -2,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                    }}
                    transition={{ duration: 0.2 }}
                  >
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center mb-3"
                      style={{ background: 'rgba(56,189,248,0.1)' }}
                    >
                      <Icon size={24} className={index === 3 ? 'text-[#34D399]' : index === 4 ? 'text-[#FBBF24]' : 'text-[#38BDF8]'} />
                    </div>
                    <h3 className="text-white font-semibold text-sm sm:text-base mb-1.5">
                      {step.title}
                    </h3>
                    <p className="text-[#94A3B8] text-xs sm:text-sm leading-relaxed">
                      {step.description}
                    </p>
                  </motion.div>

                  {/* Arrow connector (hidden on last item) */}
                  {index < architectureSteps.length - 1 && (
                    <div
                      className="arrow-connector hidden lg:flex items-center justify-center self-center"
                    >
                      <ChevronRight size={20} className="text-[#3B4A65]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile arrows ref (hidden, used for GSAP targeting) */}
        <div ref={arrowsRef} className="hidden">
          {architectureSteps.slice(0, -1).map((_, i) => (
            <span key={i} className="arrow-connector" />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  SECTION 3 — STORAGE STRATEGY (animated bar chart)                  */
/* ------------------------------------------------------------------ */

function StorageSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!barsRef.current) return;

    const bars = barsRef.current.querySelectorAll('.storage-bar');
    gsap.set(bars, { width: 0 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        bars.forEach((bar, i) => {
          const target = Number((bar as HTMLElement).dataset.width);
          gsap.to(bar, {
            width: `${target}%`,
            duration: 0.6,
            ease: 'expo.out',
            delay: i * 0.08,
          });
        });
      },
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="bg-[#0B0F19] py-16 sm:py-20 lg:py-24">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider mb-4"
            style={{
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.25)',
              color: '#38BDF8',
            }}
          >
            STORAGE
          </div>
          <h2
            className="font-display font-bold text-white"
            style={{
              fontSize: 'clamp(24px, 3vw, 40px)',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            How We Fit 2.3 GB in Your Pocket
          </h2>
        </div>

        {/* Bar Chart */}
        <div
          ref={barsRef}
          className="p-4 sm:p-6 rounded-[10px] mb-8"
          style={{
            background: 'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div className="space-y-4">
            {storageData.map((item, index) => (
              <div key={index} className="flex items-center gap-3 sm:gap-4">
                <span className="text-white text-xs sm:text-sm font-medium w-[120px] sm:w-[140px] shrink-0 text-right truncate">
                  {item.component}
                </span>
                <div className="flex-1 h-7 sm:h-8 rounded-md overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <div
                    className="storage-bar h-full rounded-md flex items-center px-3"
                    data-width={Math.round((item.size / maxStorage) * 100)}
                    style={{
                      background:
                        index === 0
                          ? 'linear-gradient(90deg, #38BDF8, #0EA5E9)'
                          : index === 5
                          ? 'linear-gradient(90deg, #34D399, #10B981)'
                          : 'linear-gradient(90deg, #3B4A65, #243049)',
                    }}
                  >
                    <span className="text-white text-xs font-mono font-medium whitespace-nowrap">
                      {item.size} MB
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Total bar */}
          <div className="mt-5 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="text-[#38BDF8] text-xs sm:text-sm font-semibold w-[120px] sm:w-[140px] shrink-0 text-right">
                Total
              </span>
              <div className="flex-1 h-8 sm:h-9 rounded-md overflow-hidden" style={{ background: 'rgba(56,189,248,0.08)' }}>
                <div
                  className="storage-bar h-full rounded-md flex items-center px-3"
                  data-width={100}
                  style={{ background: 'linear-gradient(90deg, #38BDF8, #0EA5E9)' }}
                >
                  <span className="text-white text-sm font-mono font-semibold">2.3 GB</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#1A2235' }}>
                <th className="text-left text-white font-semibold px-4 py-3 rounded-tl-[10px]">Component</th>
                <th className="text-right text-white font-semibold px-4 py-3 font-mono">Size</th>
                <th className="text-left text-white font-semibold px-4 py-3">Format</th>
                <th className="text-left text-white font-semibold px-4 py-3 rounded-tr-[10px]">Description</th>
              </tr>
            </thead>
            <tbody>
              {storageData.map((item, index) => (
                <tr
                  key={index}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
                  className="hover:bg-[rgba(255,255,255,0.02)] transition-colors duration-100"
                >
                  <td className="text-white px-4 py-3 font-medium">{item.component}</td>
                  <td className="text-[#38BDF8] px-4 py-3 text-right font-mono font-medium">{item.size} MB</td>
                  <td className="text-[#94A3B8] px-4 py-3">{item.format}</td>
                  <td className="text-[#94A3B8] px-4 py-3">{item.description}</td>
                </tr>
              ))}
              {/* Total row */}
              <tr style={{ borderTop: '2px solid #38BDF8' }}>
                <td className="text-[#38BDF8] px-4 py-3 font-semibold font-display">Total</td>
                <td className="text-[#38BDF8] px-4 py-3 text-right font-mono font-bold">2.3 GB</td>
                <td className="text-[#64748B] px-4 py-3">—</td>
                <td className="text-[#64748B] px-4 py-3">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  SECTION 4 — ROUTING ENGINE                                         */
/* ------------------------------------------------------------------ */

function RoutingSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useGSAP(() => {
    if (!svgRef.current) return;

    const path = svgRef.current.querySelector('.route-path');
    const nodes = svgRef.current.querySelectorAll('.route-node');
    const badge = svgRef.current.querySelector('.route-badge');

    if (path) {
      const length = (path as SVGPathElement).getTotalLength?.() || 300;
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
      gsap.set(nodes, { scale: 0, opacity: 0 });
      gsap.set(badge, { opacity: 0, scale: 0.5 });

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          const tl = gsap.timeline();

          // Nodes pulse in
          tl.to(nodes, {
            scale: 1,
            opacity: 1,
            duration: 0.4,
            stagger: 0.1,
            ease: 'back.out(2)',
          });

          // Path draws
          tl.to(path, {
            strokeDashoffset: 0,
            duration: 1.2,
            ease: 'expo.out',
          }, '-=0.2');

          // Badge pops in
          tl.to(badge, {
            opacity: 1,
            scale: 1,
            duration: 0.3,
            ease: 'back.out(3)',
          }, '-=0.3');
        },
      });
    }
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="bg-[#111827] py-16 sm:py-20 lg:py-24">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider mb-4"
            style={{
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.25)',
              color: '#38BDF8',
            }}
          >
            <Zap size={14} />
            ROUTING ENGINE
          </div>
          <h2
            className="font-display font-bold text-white"
            style={{
              fontSize: 'clamp(24px, 3vw, 40px)',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            Routing at the Speed of Thought
          </h2>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Left — Algorithm & Benchmarks */}
          <div className="space-y-6">
            {/* A* Pathfinding */}
            <div>
              <h3
                className="font-display font-bold text-white mb-3"
                style={{ fontSize: 'clamp(20px, 2vw, 28px)', letterSpacing: '-0.01em' }}
              >
                A* with Contraction Hierarchies
              </h3>
              <p className="text-[#94A3B8] text-base leading-relaxed">
                We use the A* search algorithm enhanced with Contraction Hierarchies — a technique that pre-computes &quot;shortcuts&quot; through the road network. The result: a route from London to Edinburgh calculates in ~1.2 seconds on a mid-range smartphone.
              </p>
            </div>

            {/* WebAssembly Performance */}
            <div>
              <h3
                className="font-display font-bold text-white mb-3"
                style={{ fontSize: 'clamp(20px, 2vw, 28px)', letterSpacing: '-0.01em' }}
              >
                WebAssembly Performance
              </h3>
              <p className="text-[#94A3B8] text-base leading-relaxed">
                The routing engine is compiled to WebAssembly, running at near-native speed in your browser. It&apos;s a 3 MB WASM module that loads once and stays in memory for instant route calculations.
              </p>
            </div>

            {/* Benchmarks Table */}
            <div
              className="p-4 sm:p-5 rounded-[10px]"
              style={{
                background: '#1A2235',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <h4 className="text-white font-semibold text-sm mb-4 font-mono">Performance Benchmarks</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <th className="text-left text-[#94A3B8] font-medium px-2 py-2 font-mono text-xs">Route Type</th>
                    <th className="text-right text-[#94A3B8] font-medium px-2 py-2 font-mono text-xs">Distance</th>
                    <th className="text-right text-[#94A3B8] font-medium px-2 py-2 font-mono text-xs">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {benchmarkData.map((item, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td className="text-white px-2 py-2.5 font-mono text-xs">{item.routeType}</td>
                      <td className="text-[#34D399] px-2 py-2.5 text-right font-mono text-xs font-medium">{item.distance}</td>
                      <td className="text-[#38BDF8] px-2 py-2.5 text-right font-mono text-xs font-bold">{item.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right — SVG Route Animation */}
          <div
            className="rounded-[10px] p-4 sm:p-6 flex items-center justify-center"
            style={{
              background: '#1A2235',
              border: '1px solid rgba(255,255,255,0.06)',
              aspectRatio: '4/3',
            }}
          >
            <svg
              ref={svgRef}
              viewBox="0 0 400 300"
              className="w-full h-full"
              style={{ maxWidth: 400, maxHeight: 300 }}
            >
              {/* Grid background */}
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                </pattern>
              </defs>
              <rect width="400" height="300" fill="url(#grid)" />

              {/* Simplified UK outline */}
              <path
                d="M120,60 L130,55 L145,58 L160,52 L170,55 L180,50 L190,55 L200,52 L210,58 L220,55 L230,60 L240,58 L250,62 L255,70 L260,80 L265,90 L270,100 L268,115 L270,130 L265,145 L260,155 L255,165 L250,175 L245,185 L240,195 L235,205 L230,215 L225,225 L220,235 L215,245 L210,250 L205,255 L200,260 L195,258 L190,255 L185,250 L180,245 L175,240 L170,235 L165,230 L160,225 L155,220 L150,215 L145,210 L140,200 L135,190 L130,180 L125,170 L120,160 L115,150 L110,140 L108,130 L105,120 L102,110 L100,100 L98,90 L100,80 L105,72 L110,65 L115,62 Z"
                fill="rgba(59,74,101,0.2)"
                stroke="rgba(59,74,101,0.4)"
                strokeWidth="1"
              />

              {/* Decorative road network lines */}
              <path
                d="M150,120 L200,100 L250,130 L230,170 M180,140 L220,160 L200,200"
                fill="none"
                stroke="rgba(59,74,101,0.3)"
                strokeWidth="1"
                strokeDasharray="4,4"
              />

              {/* Route path */}
              <path
                className="route-path"
                d="M160,140 L175,125 L190,115 L205,108 L220,110 L235,118 L245,130 L250,145 L245,160 L235,172 L225,182 L215,192 L205,200"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Start node */}
              <circle className="route-node" cx="160" cy="140" r="8" fill="#34D399" stroke="#111827" strokeWidth="2" />
              <text x="160" y="165" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="JetBrains Mono">A</text>

              {/* Intermediate nodes */}
              <circle className="route-node" cx="205" cy="108" r="4" fill="#38BDF8" stroke="#111827" strokeWidth="2" />
              <circle className="route-node" cx="245" cy="130" r="4" fill="#38BDF8" stroke="#111827" strokeWidth="2" />
              <circle className="route-node" cx="215" cy="192" r="4" fill="#38BDF8" stroke="#111827" strokeWidth="2" />

              {/* End node */}
              <circle className="route-node" cx="205" cy="200" r="8" fill="#FBBF24" stroke="#111827" strokeWidth="2" />
              <text x="205" y="225" textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="JetBrains Mono">B</text>

              {/* Route time badge */}
              <g className="route-badge" transform="translate(270, 100)">
                <rect x="0" y="0" width="80" height="30" rx="8" fill="#1A2235" stroke="#38BDF8" strokeWidth="1.5" />
                <text x="40" y="20" textAnchor="middle" fill="#38BDF8" fontSize="14" fontFamily="JetBrains Mono" fontWeight="bold">1.2s</text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  SECTION 5 — DATA SOURCES & ATTRIBUTION                             */
/* ------------------------------------------------------------------ */

function DataSourcesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!cardsRef.current) return;

    const cards = cardsRef.current.querySelectorAll('.source-card');
    gsap.set(cards, { opacity: 0, y: 24 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(cards, {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.15,
          ease: 'expo.out',
        });
      },
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="bg-[#0B0F19] py-16 sm:py-20 lg:py-24">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider mb-4"
            style={{
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.25)',
              color: '#38BDF8',
            }}
          >
            DATA &amp; LICENCES
          </div>
          <h2
            className="font-display font-bold text-white"
            style={{
              fontSize: 'clamp(24px, 3vw, 40px)',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            Open Data. Open Source.
          </h2>
        </div>

        <div ref={cardsRef} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* OpenStreetMap Card */}
          <motion.div
            className="source-card p-6 rounded-[10px]"
            style={{
              background: 'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
            whileHover={{ borderColor: 'rgba(56,189,248,0.25)' }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <Map size={24} className="text-[#38BDF8]" />
              <h3 className="font-display font-bold text-white text-xl">OpenStreetMap</h3>
            </div>
            <p className="text-[#94A3B8] text-sm leading-relaxed mb-4">
              All map data, road networks, place names, and points of interest are sourced from the OpenStreetMap project — a global community of mappers creating a free editable map of the world.
            </p>
            <div className="flex items-center gap-3">
              <span
                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium"
                style={{
                  background: 'rgba(56,189,248,0.12)',
                  border: '1px solid rgba(56,189,248,0.25)',
                  color: '#38BDF8',
                }}
              >
                ODbL 1.0
              </span>
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] text-sm hover:text-[#7DD3FC] transition-colors duration-200"
              >
                openstreetmap.org →
              </a>
            </div>
            <p className="text-[#64748B] text-xs mt-3">
              Map data © OpenStreetMap contributors, ODbL
            </p>
          </motion.div>

          {/* Open Source Stack Card */}
          <motion.div
            className="source-card p-6 rounded-[10px]"
            style={{
              background: 'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
            whileHover={{ borderColor: 'rgba(56,189,248,0.25)' }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <FileCode size={24} className="text-[#38BDF8]" />
              <h3 className="font-display font-bold text-white text-xl">Open Source Stack</h3>
            </div>
            <div className="space-y-2.5">
              {techListItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className="flex items-center gap-3">
                    <Icon size={16} className="text-[#38BDF8] shrink-0" />
                    <span className="text-white text-sm font-medium">{item.name}</span>
                    <span className="text-[#64748B] text-xs ml-auto">{item.purpose}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Open Source Stack Table */}
        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: '#1A2235' }}>
                <th className="text-left text-white font-semibold px-4 py-3 rounded-tl-[10px]">Technology</th>
                <th className="text-left text-white font-semibold px-4 py-3">Purpose</th>
                <th className="text-left text-white font-semibold px-4 py-3 rounded-tr-[10px]">Licence</th>
              </tr>
            </thead>
            <tbody>
              {openSourceStack.map((item, index) => (
                <tr
                  key={index}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
                  className="hover:bg-[rgba(255,255,255,0.02)] transition-colors duration-100"
                >
                  <td className="text-white px-4 py-3 font-medium">{item.technology}</td>
                  <td className="text-[#94A3B8] px-4 py-3">{item.purpose}</td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-mono"
                      style={{
                        background: 'rgba(56,189,248,0.12)',
                        color: '#38BDF8',
                      }}
                    >
                      {item.licence}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  SECTION 6 — FAQ (shadcn Accordion)                                 */
/* ------------------------------------------------------------------ */

function FAQSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;

    const items = sectionRef.current.querySelectorAll('.faq-item');
    gsap.set(items, { opacity: 0, y: 12 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(items, {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.1,
          ease: 'expo.out',
        });
      },
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="bg-[#111827] py-16 sm:py-20 lg:py-24">
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider mb-4"
            style={{
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.25)',
              color: '#38BDF8',
            }}
          >
            FAQ
          </div>
          <h2
            className="font-display font-bold text-white"
            style={{
              fontSize: 'clamp(24px, 3vw, 40px)',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            Frequently Asked Questions
          </h2>
        </div>

        {/* Accordion */}
        <Accordion type="single" collapsible className="w-full">
          {faqItems.map((item, index) => (
            <AccordionItem
              key={index}
              value={`faq-${index}`}
              className="faq-item border-b"
              style={{ borderColor: 'rgba(255,255,255,0.06)' }}
            >
              <AccordionTrigger className="text-white text-sm sm:text-base font-semibold py-4 hover:no-underline hover:bg-[rgba(255,255,255,0.02)] transition-colors duration-100 px-2 -mx-2 rounded-md">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-[#94A3B8] text-sm sm:text-base leading-relaxed pb-4 pt-1">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  SECTION 7 — FINAL CTA                                              */
/* ------------------------------------------------------------------ */

function CTASection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;

    const title = sectionRef.current.querySelector('.cta-title');
    const subtitle = sectionRef.current.querySelector('.cta-subtitle');
    const buttons = sectionRef.current.querySelector('.cta-buttons');

    gsap.set([title, subtitle, buttons], { opacity: 0, y: 24 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        const tl = gsap.timeline();
        tl.to(title, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out' })
          .to(subtitle, { opacity: 1, y: 0, duration: 0.4, ease: 'expo.out' }, '-=0.3')
          .to(buttons, { opacity: 1, y: 0, duration: 0.4, ease: 'expo.out' }, '-=0.2');
      },
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="bg-[#0B0F19] py-16 sm:py-20 lg:py-24">
      <div className="max-w-[600px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2
          className="cta-title font-display font-bold text-white"
          style={{
            fontSize: 'clamp(28px, 4vw, 48px)',
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
          }}
        >
          Ready to navigate without limits?
        </h2>
        <p className="cta-subtitle text-[#94A3B8] text-base sm:text-lg font-medium mt-4 leading-relaxed">
          The entire UK, offline, in your pocket. No downloads. No data. No limits.
        </p>
        <div className="cta-buttons flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
          <Link
            to="/map"
            className="inline-flex items-center justify-center px-7 py-3 rounded-full text-base font-semibold text-white transition-all duration-200 hover:brightness-110"
            style={{
              background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
              boxShadow: '0 0 20px rgba(56,189,248,0.3)',
            }}
          >
            Launch Map
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-7 py-3 rounded-full text-base font-medium text-white transition-all duration-200 hover:bg-[rgba(255,255,255,0.06)]"
            style={{
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  MAIN PAGE COMPONENT                                                */
/* ------------------------------------------------------------------ */

export default function Technology() {
  useEffect(() => {
    // Cleanup all ScrollTriggers on unmount
    return () => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  return (
    <div className="min-h-[100dvh]">
      <HeroSection />
      <ArchitectureSection />
      <StorageSection />
      <RoutingSection />
      <DataSourcesSection />
      <FAQSection />
      <CTASection />
    </div>
  );
}
