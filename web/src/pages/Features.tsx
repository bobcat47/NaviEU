import { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  Database,
  Brain,
  Smartphone,
  Map,
  Zap,
  Check,
  ArrowRight,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

/* ────────────────────────────────
   Sub-components
   ──────────────────────────────── */

function PillBadge({ children, icon: Icon }: { children: React.ReactNode; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider"
      style={{
        background: 'rgba(56,189,248,0.12)',
        border: '1px solid rgba(56,189,248,0.25)',
        color: '#38BDF8',
      }}
    >
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {children}
    </span>
  );
}

function ProgressBar({ target, color = '#38BDF8', delay = 0 }: { target: number; color?: string; delay?: number }) {
  const barRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!barRef.current || !containerRef.current) return;
    gsap.set(barRef.current, { width: '0%' });

    ScrollTrigger.create({
      trigger: containerRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(barRef.current, {
          width: `${target}%`,
          duration: 0.8,
          ease: 'power2.out',
          delay,
        });
      },
    });
  }, { scope: containerRef });

  return (
    <div ref={containerRef} className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#243049' }}>
      <div ref={barRef} className="h-full rounded-full" style={{ background: color, width: '0%' }} />
    </div>
  );
}

function AnimatedCounter({ target, suffix = '', duration = 2 }: { target: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useGSAP(() => {
    if (!triggerRef.current || !ref.current) return;

    ScrollTrigger.create({
      trigger: triggerRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        if (hasAnimated) return;
        setHasAnimated(true);
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration,
          ease: 'power2.out',
          onUpdate: () => {
            if (ref.current) {
              const formatted = obj.val >= 1000000
                ? `${(obj.val / 1000000).toFixed(1)}M`
                : obj.val >= 1000
                  ? `${Math.round(obj.val).toLocaleString()}`
                  : Math.round(obj.val).toLocaleString();
              ref.current.textContent = formatted + suffix;
            }
          },
        });
      },
    });
  }, { scope: triggerRef });

  return <span ref={triggerRef}><span ref={ref}>0{suffix}</span></span>;
}

/* ────────────────────────────────
   Section 1: Page Header
   ──────────────────────────────── */

function PageHeader() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Particle background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const particles: { x: number; y: number; vx: number; vy: number; r: number; alpha: number }[] = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.4 + 0.1,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.offsetWidth;
        if (p.x > canvas.offsetWidth) p.x = 0;
        if (p.y < 0) p.y = canvas.offsetHeight;
        if (p.y > canvas.offsetHeight) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(56,189,248,${p.alpha})`;
        ctx.fill();
      });

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(56,189,248,${0.06 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useGSAP(() => {
    if (!titleRef.current || !subtitleRef.current) return;
    const words = titleRef.current.querySelectorAll('.word');
    gsap.set(words, { y: 30, opacity: 0 });
    gsap.set(subtitleRef.current, { y: 20, opacity: 0 });

    gsap.to(words, {
      y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'power3.out', delay: 0.2,
    });
    gsap.to(subtitleRef.current, {
      y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', delay: 0.5,
    });
  }, { scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[50dvh] flex items-center justify-center overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at 30% 50%, #1E3A5F 0%, #0B0F19 70%)',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
      />
      <div className="absolute inset-0 z-[2]" style={{ background: 'rgba(11,15,25,0.6)' }} />
      <div className="relative z-10 text-center px-4 max-w-[800px] mx-auto pt-16">
        <div className="mb-6">
          <PillBadge>Features</PillBadge>
        </div>
        <h1 ref={titleRef} className="font-display font-bold text-white leading-[1.05] tracking-tight" style={{ fontSize: 'clamp(32px, 5vw, 56px)', letterSpacing: '-0.03em' }}>
          <span className="word inline-block">Everything&nbsp;</span>
          <span className="word inline-block">You&nbsp;</span>
          <span className="word inline-block">Need.&nbsp;</span>
          <span className="word inline-block">Nothing&nbsp;</span>
          <span className="word inline-block">You&nbsp;</span>
          <span className="word inline-block">Don&apos;t.</span>
        </h1>
        <p ref={subtitleRef} className="mt-4 text-[#94A3B8] font-medium max-w-[600px] mx-auto" style={{ fontSize: 'clamp(15px, 1.5vw, 18px)', lineHeight: 1.6 }}>
          A complete GPS navigation system that lives in your browser. No app stores. No subscriptions. No compromises.
        </p>
      </div>
    </section>
  );
}

/* ────────────────────────────────
   Section 2: Complete Offline Maps
   ──────────────────────────────── */

function UKMapVisual() {
  return (
    <div
      className="relative rounded-[10px] border p-4 sm:p-6 overflow-hidden"
      style={{
        background: '#1A2235',
        borderColor: 'rgba(255,255,255,0.06)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      }}
    >
      {/* Stylized UK Map SVG */}
      <svg viewBox="0 0 300 360" className="w-full h-auto" style={{ maxHeight: 380 }} xmlns="http://www.w3.org/2000/svg">
        {/* Grid overlay pattern */}
        <defs>
          <pattern id="grid" width="15" height="15" patternUnits="userSpaceOnUse">
            <path d="M 15 0 L 0 0 0 15" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.5" />
          </pattern>
        </defs>

        {/* Scotland */}
        <g className="uk-region">
          <path
            d="M140 10 L150 5 L165 8 L175 20 L180 35 L178 50 L172 65 L168 80 L165 95 L160 110 L155 120 L148 125 L138 122 L130 115 L125 105 L122 90 L125 75 L130 60 L135 45 L138 30 Z"
            fill="#1A2235"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
          <text x="150" y="65" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="Inter">Scotland</text>
        </g>

        {/* England */}
        <g className="uk-region">
          <path
            d="M138 122 L148 125 L155 120 L158 130 L160 145 L162 160 L165 175 L168 190 L170 205 L172 220 L170 235 L165 248 L158 255 L150 258 L142 256 L135 250 L130 240 L128 225 L130 210 L132 195 L133 180 L134 165 L135 150 L135 135 Z"
            fill="#1A2235"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
          <text x="150" y="195" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="Inter">England</text>
        </g>

        {/* Wales */}
        <g className="uk-region">
          <path
            d="M128 225 L130 210 L132 195 L128 200 L120 210 L115 220 L112 230 L115 238 L120 240 L125 235 Z"
            fill="#1A2235"
            stroke="#34D399"
            strokeWidth="1.2"
          />
          <text x="122" y="225" textAnchor="middle" fill="#94A3B8" fontSize="6" fontFamily="Inter">Wales</text>
        </g>

        {/* Northern Ireland */}
        <g className="uk-region">
          <path
            d="M95 115 L105 112 L112 118 L115 128 L112 138 L105 142 L98 140 L93 132 L92 122 Z"
            fill="#1A2235"
            stroke="#FBBF24"
            strokeWidth="1.2"
          />
          <text x="103" y="130" textAnchor="middle" fill="##94A3B8" fontSize="5" fontFamily="Inter">NI</text>
        </g>

        {/* Grid overlay */}
        <rect x="0" y="0" width="300" height="360" fill="url(#grid)" />

        {/* Checkmarks over regions */}
        <g transform="translate(150, 65)">
          <circle r="8" fill="rgba(52,211,153,0.15)" stroke="#34D399" strokeWidth="1" />
          <path d="M-3 0 L-1 3 L4 -3" fill="none" stroke="#34D399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g transform="translate(150, 195)">
          <circle r="8" fill="rgba(52,211,153,0.15)" stroke="#34D399" strokeWidth="1" />
          <path d="M-3 0 L-1 3 L4 -3" fill="none" stroke="#34D399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g transform="translate(122, 220)">
          <circle r="6" fill="rgba(52,211,153,0.15)" stroke="#34D399" strokeWidth="1" />
          <path d="M-2.5 0 L-0.5 2.5 L3 -2.5" fill="none" stroke="#34D399" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g transform="translate(103, 130)">
          <circle r="6" fill="rgba(52,211,153,0.15)" stroke="#34D399" strokeWidth="1" />
          <path d="M-2.5 0 L-0.5 2.5 L3 -2.5" fill="none" stroke="#34D399" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>

      {/* Overlay stats */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-2">
        <span
          className="text-[10px] sm:text-xs font-medium text-white px-2.5 py-1 rounded-full"
          style={{ backdropFilter: 'blur(8px)', background: 'rgba(26,34,53,0.7)' }}
        >
          2.8M+ Roads
        </span>
      </div>
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
        <span
          className="text-[10px] sm:text-xs font-medium text-white px-2.5 py-1 rounded-full"
          style={{ backdropFilter: 'blur(8px)', background: 'rgba(26,34,53,0.7)' }}
        >
          500K+ POIs
        </span>
      </div>
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 sm:bottom-4">
        <span
          className="text-[10px] sm:text-xs font-medium text-white px-2.5 py-1 rounded-full"
          style={{ backdropFilter: 'blur(8px)', background: 'rgba(26,34,53,0.7)' }}
        >
          100% Coverage
        </span>
      </div>
    </div>
  );
}

function OfflineMapsSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;
    const els = sectionRef.current.querySelectorAll('.reveal-item');
    gsap.set(els, { y: 24, opacity: 0 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(els, {
          y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out',
        });
      },
    });

    const mapEl = sectionRef.current.querySelector('.map-visual');
    if (mapEl) {
      gsap.set(mapEl, { opacity: 0, scale: 0.95 });
      ScrollTrigger.create({
        trigger: mapEl,
        start: 'top 85%',
        once: true,
        onEnter: () => {
          gsap.to(mapEl, { opacity: 1, scale: 1, duration: 0.4, ease: 'power3.out', delay: 0.2 });
        },
      });
    }
  }, { scope: sectionRef });

  const features = [
    '2.8 million roads, streets, and paths',
    '500,000+ points of interest — restaurants, petrol stations, hotels',
    'Complete postcode coverage — every address searchable',
    'Terrain and elevation data for hiking and cycling',
    'Speed limits, one-way restrictions, turn data',
    'Coastal paths, footpaths, bridleways, and cycle routes',
    'Updates quarterly when you\'re back online',
  ];

  return (
    <section ref={sectionRef} className="py-16 sm:py-20 lg:py-24" style={{ background: '#0B0F19' }}>
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-center">
          {/* Left — Text */}
          <div className="space-y-4 sm:space-y-5">
            <div className="reveal-item">
              <PillBadge icon={Map}>Offline Maps</PillBadge>
            </div>
            <h2 className="reveal-item font-display font-bold text-white leading-tight" style={{ fontSize: 'clamp(24px, 3vw, 40px)', letterSpacing: '-0.02em' }}>
              The Whole UK. Stored Locally.
            </h2>
            <p className="reveal-item text-[#94A3B8] font-medium" style={{ fontSize: 'clamp(15px, 1.5vw, 18px)', lineHeight: 1.6 }}>
              From the Scottish Highlands to the Alps, every navigable path across Europe and the UK is stored on your device. Our vector-based map tiles compress the entire continent into just 2.3 GB — roughly the size of a 20-minute Netflix episode.
            </p>
            <ul className="space-y-2.5 pt-2">
              {features.map((f, i) => (
                <li key={i} className="reveal-item flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#34D399] mt-0.5 shrink-0" />
                  <span className="text-[#F8FAFC] text-sm sm:text-base">{f}</span>
                </li>
              ))}
            </ul>
            <div className="reveal-item pt-2">
              <Link to="/map" className="inline-flex items-center gap-1.5 text-[#38BDF8] font-medium hover:underline text-sm sm:text-base">
                Explore the Map <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right — Map Visual */}
          <div className="map-visual">
            <UKMapVisual />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────
   Section 3: AI-Powered Routing
   ──────────────────────────────── */

function RouteDemoVisual() {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useGSAP(() => {
    if (!pathRef.current || !dotRef.current || !svgRef.current) return;
    const path = pathRef.current;
    const length = path.getTotalLength();

    gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
    gsap.set(dotRef.current, { opacity: 0 });

    ScrollTrigger.create({
      trigger: svgRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.8,
          ease: 'power2.out',
        });
        gsap.to(dotRef.current, {
          opacity: 1,
          duration: 0.3,
          delay: 1.6,
        });
      },
    });
  }, { scope: svgRef });

  return (
    <div
      className="relative rounded-[10px] border p-4 sm:p-6 overflow-hidden"
      style={{
        background: '#1A2235',
        borderColor: 'rgba(255,255,255,0.06)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      }}
    >
      {/* Badge */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10">
        <span
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium"
          style={{
            background: 'rgba(52,211,153,0.15)',
            border: '1px solid rgba(52,211,153,0.3)',
            color: '#34D399',
          }}
        >
          <Zap className="w-3 h-3" />
          AI Route in 1.8s
        </span>
      </div>

      <svg ref={svgRef} viewBox="0 0 400 300" className="w-full h-auto" style={{ maxHeight: 320 }} xmlns="http://www.w3.org/2000/svg">
        {/* Simplified road network */}
        <defs>
          <pattern id="roadGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#roadGrid)" />

        {/* Background roads */}
        <line x1="0" y1="80" x2="400" y2="80" stroke="rgba(148,163,184,0.12)" strokeWidth="1.5" />
        <line x1="0" y1="180" x2="400" y2="180" stroke="rgba(148,163,184,0.12)" strokeWidth="1.5" />
        <line x1="100" y1="0" x2="100" y2="300" stroke="rgba(148,163,184,0.12)" strokeWidth="1.5" />
        <line x1="300" y1="0" x2="300" y2="300" stroke="rgba(148,163,184,0.12)" strokeWidth="1.5" />
        <line x1="0" y1="250" x2="400" y2="250" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
        <line x1="200" y1="0" x2="200" y2="300" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />

        {/* Start point */}
        <circle cx="60" cy="220" r="10" fill="rgba(56,189,248,0.15)" stroke="#38BDF8" strokeWidth="1.5" />
        <text x="60" y="224" textAnchor="middle" fill="#38BDF8" fontSize="8" fontWeight="600" fontFamily="Inter">A</text>

        {/* End point */}
        <circle cx="340" cy="60" r="10" fill="rgba(52,211,153,0.15)" stroke="#34D399" strokeWidth="1.5" />
        <text x="340" y="64" textAnchor="middle" fill="#34D399" fontSize="8" fontWeight="600" fontFamily="Inter">B</text>

        {/* Route path */}
        <path
          ref={pathRef}
          d="M60 220 L100 220 L100 180 L140 180 L200 140 L250 140 L300 100 L300 80 L340 60"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Traveling dot at end */}
        <circle ref={dotRef} cx="340" cy="60" r="5" fill="#38BDF8">
          <animate attributeName="r" values="4;7;4" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
        </circle>

        {/* Turn indicators */}
        <circle cx="100" cy="180" r="3" fill="#38BDF8" opacity="0.6" />
        <circle cx="200" cy="140" r="3" fill="#38BDF8" opacity="0.6" />
        <circle cx="300" cy="80" r="3" fill="#38BDF8" opacity="0.6" />
      </svg>
    </div>
  );
}

function AIRoutingSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;
    const textEls = sectionRef.current.querySelectorAll('.reveal-text');
    const stepEls = sectionRef.current.querySelectorAll('.reveal-step');
    const visual = sectionRef.current.querySelector('.route-visual');

    gsap.set(textEls, { y: 24, opacity: 0 });
    gsap.set(stepEls, { y: 16, opacity: 0 });
    if (visual) gsap.set(visual, { opacity: 0, scale: 0.95 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(textEls, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
        gsap.to(stepEls, { y: 0, opacity: 1, duration: 0.4, stagger: 0.12, ease: 'power3.out', delay: 0.3 });
        if (visual) gsap.to(visual, { opacity: 1, scale: 1, duration: 0.4, ease: 'power3.out', delay: 0.1 });
      },
    });
  }, { scope: sectionRef });

  const steps = [
    {
      icon: Database,
      title: 'Pre-computed Road Graph',
      text: 'The entire UK road network is pre-processed into an optimised graph structure, ready for instant pathfinding.',
    },
    {
      icon: Brain,
      title: 'A* Algorithm + Heuristics',
      text: 'Advanced pathfinding with real-world heuristics — distance, road class, speed limits, and historical patterns.',
    },
    {
      icon: Zap,
      title: 'Sub-2-Second Calculation',
      text: 'Routes compute faster than you can blink. No spinners, no loading screens, no frustration.',
    },
  ];

  return (
    <section
      ref={sectionRef}
      className="relative py-16 sm:py-20 lg:py-24"
      style={{ background: '#111827' }}
    >
      {/* Subtle glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.08) 0%, transparent 60%)' }}
      />

      <div className="relative max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[45%_55%] gap-8 lg:gap-12 items-center">
          {/* Left — Route Demo Visual */}
          <div className="route-visual order-2 lg:order-1">
            <RouteDemoVisual />
          </div>

          {/* Right — Text */}
          <div className="space-y-4 sm:space-y-5 order-1 lg:order-2">
            <div className="reveal-text">
              <PillBadge icon={Brain}>AI Routing</PillBadge>
            </div>
            <h2 className="reveal-text font-display font-bold text-white leading-tight" style={{ fontSize: 'clamp(24px, 3vw, 40px)', letterSpacing: '-0.02em' }}>
              Smart Routes. Zero Latency.
            </h2>
            <p className="reveal-text text-[#94A3B8] font-medium" style={{ fontSize: 'clamp(15px, 1.5vw, 18px)', lineHeight: 1.6 }}>
              Traditional GPS apps send your route request to a server, wait for a response, and pray you have signal. NaviEU runs a lightweight AI routing engine entirely on your device. It calculates optimal routes across Europe in under 2 seconds — with no internet, no servers, no waiting.
            </p>

            <div className="space-y-4 pt-3">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className="reveal-step flex items-start gap-3.5 p-3 rounded-[10px] transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    border: '1px solid rgba(255,255,255,0.06)',
                    background: 'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(56,189,248,0.4)';
                    (e.currentTarget as HTMLDivElement).style.boxShadow = '0 0 20px rgba(56,189,248,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.06)';
                    (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(56,189,248,0.12)' }}
                  >
                    <step.icon className="w-[18px] h-[18px] text-[#38BDF8]" />
                  </div>
                  <div>
                    <h4 className="text-[#F8FAFC] text-sm font-semibold">{step.title}</h4>
                    <p className="text-[#94A3B8] text-xs sm:text-sm mt-0.5 leading-relaxed">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="reveal-text pt-2">
              <Link to="/map" className="inline-flex items-center gap-1.5 text-[#38BDF8] font-medium hover:underline text-sm sm:text-base">
                Try AI Routing <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────
   Section 4: PWA Install
   ──────────────────────────────── */

function PWAVisual() {
  return (
    <div
      className="relative rounded-[10px] border p-6 sm:p-8 flex items-center justify-center min-h-[280px] sm:min-h-[340px]"
      style={{
        background: '#1A2235',
        borderColor: 'rgba(255,255,255,0.06)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      }}
    >
      {/* Central PWA install illustration */}
      <div className="relative w-32 h-32 sm:w-40 sm:h-40">
        {/* Browser window */}
        <div
          className="absolute inset-0 rounded-xl flex flex-col overflow-hidden"
          style={{
            background: '#243049',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {/* Browser chrome */}
          <div className="flex items-center gap-1.5 px-3 py-2" style={{ background: 'rgba(11,15,25,0.6)' }}>
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#FB7185' }} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#FBBF24' }} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#34D399' }} />
          </div>
          {/* Browser content — simplified map */}
          <div className="flex-1 relative p-2">
            <svg viewBox="0 0 100 80" className="w-full h-full opacity-40">
              <rect width="100" height="80" fill="#0F172A" />
              <line x1="0" y1="30" x2="100" y2="30" stroke="#94A3B8" strokeWidth="0.5" />
              <line x1="0" y1="55" x2="100" y2="55" stroke="#94A3B8" strokeWidth="0.5" />
              <line x1="35" y1="0" x2="35" y2="80" stroke="#94A3B8" strokeWidth="0.5" />
              <line x1="70" y1="0" x2="70" y2="80" stroke="#94A3B8" strokeWidth="0.5" />
              <path d="M20 60 L35 45 L50 50 L70 30 L85 20" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {/* Install arrow */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)',
                  boxShadow: '0 0 20px rgba(56,189,248,0.4)',
                }}
              >
                <Smartphone className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Orbiting dots */}
        <div className="absolute -inset-4 pointer-events-none">
          <div
            className="absolute w-2 h-2 rounded-full"
            style={{ background: '#34D399', top: '10%', left: '0%', boxShadow: '0 0 8px rgba(52,211,153,0.5)' }}
          />
          <div
            className="absolute w-2 h-2 rounded-full"
            style={{ background: '#38BDF8', top: '0%', right: '20%', boxShadow: '0 0 8px rgba(56,189,248,0.5)' }}
          />
          <div
            className="absolute w-2 h-2 rounded-full"
            style={{ background: '#FBBF24', bottom: '15%', right: '0%', boxShadow: '0 0 8px rgba(251,191,36,0.5)' }}
          />
          <div
            className="absolute w-2 h-2 rounded-full"
            style={{ background: '#34D399', bottom: '5%', left: '15%', boxShadow: '0 0 8px rgba(52,211,153,0.5)' }}
          />
        </div>
      </div>

      {/* Floating badges */}
      <div className="absolute top-4 left-4">
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', color: '#34D399' }}
        >
          iOS <Check className="w-2.5 h-2.5" />
        </span>
      </div>
      <div className="absolute top-4 right-4">
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', color: '#34D399' }}
        >
          Android <Check className="w-2.5 h-2.5" />
        </span>
      </div>
      <div className="absolute bottom-4 left-4">
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', color: '#34D399' }}
        >
          Updates Auto
        </span>
      </div>
      <div className="absolute bottom-4 right-4">
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', color: '#34D399' }}
        >
          Works Offline <Check className="w-2.5 h-2.5" />
        </span>
      </div>
    </div>
  );
}

function PWAInstallSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;
    const textEls = sectionRef.current.querySelectorAll('.reveal-text');
    const rowEls = sectionRef.current.querySelectorAll('.reveal-row');
    const visual = sectionRef.current.querySelector('.pwa-visual');

    gsap.set(textEls, { y: 24, opacity: 0 });
    gsap.set(rowEls, { y: 12, opacity: 0 });
    if (visual) gsap.set(visual, { opacity: 0, scale: 0.95 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(textEls, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
        gsap.to(rowEls, { y: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power3.out', delay: 0.2 });
        if (visual) gsap.to(visual, { opacity: 1, scale: 1, duration: 0.4, ease: 'power3.out', delay: 0.15 });
      },
    });
  }, { scope: sectionRef });

  const tableRows = [
    { feature: 'Download size', native: '50\u2013150 MB', pwa: '~2 MB (app shell)', highlight: true },
    { feature: 'Install method', native: 'App Store / APK', pwa: 'Browser \u2192 Home screen', highlight: false },
    { feature: 'Offline maps', native: 'Sometimes', pwa: 'Always', highlight: true },
    { feature: 'Updates', native: 'Manual / App Store', pwa: 'Automatic, instant', highlight: false },
    { feature: 'Permissions', native: 'Camera, contacts, etc.', pwa: 'Location only', highlight: false },
    { feature: 'Cross-platform', native: 'Separate iOS + Android builds', pwa: 'One app, all platforms', highlight: true },
  ];

  return (
    <section ref={sectionRef} className="py-16 sm:py-20 lg:py-24" style={{ background: '#0B0F19' }}>
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          {/* Left — Text + Table */}
          <div className="space-y-4 sm:space-y-5">
            <div className="reveal-text">
              <PillBadge icon={Smartphone}>PWA Install</PillBadge>
            </div>
            <h2 className="reveal-text font-display font-bold text-white leading-tight" style={{ fontSize: 'clamp(24px, 3vw, 40px)', letterSpacing: '-0.02em' }}>
              No App Store. No APK. No Problem.
            </h2>
            <p className="reveal-text text-[#94A3B8] font-medium" style={{ fontSize: 'clamp(15px, 1.5vw, 18px)', lineHeight: 1.6 }}>
              NaviEU is a Progressive Web App — the future of mobile software. It installs directly from your browser to your home screen, works offline, updates automatically, and feels just like a native app. The difference? No 100MB download from an app store. No permissions begging. No bloat.
            </p>

            {/* Comparison Table */}
            <div className="reveal-text overflow-x-auto -mx-2 px-2">
              <table className="w-full text-sm mt-2" style={{ minWidth: 400 }}>
                <thead>
                  <tr style={{ background: '#1A2235' }}>
                    <th className="text-left px-3 py-2.5 rounded-tl-[8px] text-[#94A3B8] font-medium text-xs">Feature</th>
                    <th className="text-left px-3 py-2.5 text-[#94A3B8] font-medium text-xs">Native Apps</th>
                    <th
                      className="text-left px-3 py-2.5 rounded-tr-[8px] text-[#38BDF8] font-semibold text-xs"
                      style={{ background: 'rgba(56,189,248,0.08)' }}
                    >
                      NaviEU PWA
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row, i) => (
                    <tr
                      key={i}
                      className="reveal-row transition-colors duration-150"
                      style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(17,24,39,0.5)' }}
                    >
                      <td className="px-3 py-2.5 text-[#F8FAFC] font-medium text-xs sm:text-sm">{row.feature}</td>
                      <td className="px-3 py-2.5 text-[#94A3B8] text-xs sm:text-sm">{row.native}</td>
                      <td
                        className="px-3 py-2.5 text-[#38BDF8] font-medium text-xs sm:text-sm"
                        style={{
                          background: row.highlight ? 'rgba(56,189,248,0.06)' : 'transparent',
                          borderLeft: '2px solid #38BDF8',
                        }}
                      >
                        {row.pwa}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="reveal-text pt-1">
              <button
                onClick={() => document.getElementById('coverage-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 text-[#38BDF8] font-medium hover:underline text-sm sm:text-base"
              >
                Install Now <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right — Visual */}
          <div className="pwa-visual lg:sticky lg:top-24">
            <PWAVisual />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────
   Section 5: Coverage Deep Dive
   ──────────────────────────────── */

function CoverageSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;
    const headerEls = sectionRef.current.querySelectorAll('.reveal-header');
    const cardEls = sectionRef.current.querySelectorAll('.region-card');
    const summaryEl = sectionRef.current.querySelector('.summary-bar');

    gsap.set(headerEls, { y: 24, opacity: 0 });
    gsap.set(cardEls, { y: 32, opacity: 0 });
    if (summaryEl) gsap.set(summaryEl, { opacity: 0, y: 16 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(headerEls, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: 'power3.out' });
        gsap.to(cardEls, {
          y: 0, opacity: 1, duration: 0.5, stagger: 0.1, ease: 'power3.out', delay: 0.15,
        });
        if (summaryEl) {
          gsap.to(summaryEl, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', delay: 0.6 });
        }
      },
    });
  }, { scope: sectionRef });

  const regions = [
    {
      name: 'England',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 8 L28 6 L32 12 L30 22 L34 30 L32 40 L24 42 L18 38 L16 28 L14 18 Z" fill="none" stroke="#38BDF8" strokeWidth="1.5" />
        </svg>
      ),
      roads: '1,450,000+',
      pois: '300,000+',
      cities: 'London, Birmingham, Manchester, Leeds, Liverpool, Newcastle, Bristol',
      progress: 62,
      color: '#38BDF8',
    },
    {
      name: 'Scotland',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M22 6 L28 4 L34 10 L32 20 L36 28 L30 36 L24 38 L18 32 L16 22 L18 12 Z" fill="none" stroke="#38BDF8" strokeWidth="1.5" />
        </svg>
      ),
      roads: '520,000+',
      pois: '85,000+',
      cities: 'Edinburgh, Glasgow, Aberdeen, Inverness, Highlands coverage',
      progress: 22,
      color: '#38BDF8',
    },
    {
      name: 'Wales',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 12 L26 10 L30 18 L28 28 L32 36 L26 40 L20 36 L14 28 L16 18 Z" fill="none" stroke="#34D399" strokeWidth="1.5" />
        </svg>
      ),
      roads: '180,000+',
      pois: '40,000+',
      cities: 'Cardiff, Swansea, Snowdonia, Brecon Beacons',
      progress: 8,
      color: '#34D399',
    },
    {
      name: 'Northern Ireland',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 14 L26 12 L32 18 L30 28 L34 34 L26 38 L18 34 L14 24 Z" fill="none" stroke="#FBBF24" strokeWidth="1.5" />
        </svg>
      ),
      roads: '150,000+',
      pois: '35,000+',
      cities: 'Belfast, Derry, Causeway Coast, all six counties',
      progress: 7,
      color: '#FBBF24',
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="coverage-section"
      className="py-16 sm:py-20 lg:py-24"
      style={{ background: '#111827' }}
    >
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-12">
          <div className="reveal-header mb-4">
            <PillBadge>Coverage</PillBadge>
          </div>
          <h2 className="reveal-header font-display font-bold text-white leading-tight" style={{ fontSize: 'clamp(24px, 3vw, 40px)', letterSpacing: '-0.02em' }}>
            Every Corner of the Kingdom
          </h2>
          <p className="reveal-header mt-3 text-[#94A3B8] font-medium max-w-lg mx-auto" style={{ fontSize: 'clamp(15px, 1.5vw, 18px)', lineHeight: 1.6 }}>
            Four nations. One download. Complete coverage.
          </p>
        </div>

        {/* Region Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {regions.map((region, i) => (
            <div
              key={region.name}
              className="region-card rounded-[10px] p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5"
              style={{
                background: 'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = `${region.color}40`;
                (e.currentTarget as HTMLDivElement).style.boxShadow = `0 4px 16px rgba(0,0,0,0.4), 0 0 20px ${region.color}15`;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.06)';
                (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
              }}
            >
              {/* Colored accent bar */}
              <div className="flex items-center gap-3 sm:gap-4 mb-4">
                <div className="relative">
                  {region.icon}
                  <div
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full"
                    style={{ background: region.color }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-[#F8FAFC] text-lg sm:text-xl">{region.name}</h3>
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(52,211,153,0.15)' }}
                  >
                    <Check className="w-3 h-3 text-[#34D399]" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 mb-4">
                <p className="text-[#F8FAFC] text-sm font-semibold">{region.roads} roads</p>
                <p className="text-[#94A3B8] text-xs sm:text-sm">{region.pois} POIs</p>
                <p className="text-[#64748B] text-xs leading-relaxed">{region.cities}</p>
              </div>

              <ProgressBar target={region.progress} color={region.color} delay={i * 0.1} />
              <div className="flex justify-between mt-1.5">
                <span className="text-[10px] text-[#64748B]">Coverage</span>
                <span className="text-[10px] font-medium" style={{ color: region.color }}>{region.progress}%</span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Bar */}
        <div
          className="summary-bar mt-6 rounded-[10px] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
          style={{ background: '#1A2235', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div className="flex items-center gap-2 text-[#F8FAFC] text-sm font-medium">
            <span className="text-base">🇬🇧</span>
            <span>Total: <AnimatedCounter target={2300000} suffix="+" /> roads &bull; <AnimatedCounter target={460000} suffix="+" /> POIs &bull; 2.3 GB</span>
          </div>
          {/* Segmented progress bar */}
          <div className="w-full sm:w-48 h-2 rounded-full overflow-hidden flex">
            <div className="h-full" style={{ width: '62%', background: '#38BDF8' }} />
            <div className="h-full" style={{ width: '22%', background: '#38BDF8', opacity: 0.7 }} />
            <div className="h-full" style={{ width: '8%', background: '#34D399' }} />
            <div className="h-full" style={{ width: '7%', background: '#FBBF24' }} />
            <div className="h-full flex-1" style={{ background: '#243049' }} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────
   Section 6: Final CTA
   ──────────────────────────────── */

function FinalCTA() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useGSAP(() => {
    if (!sectionRef.current || !titleRef.current) return;
    const words = titleRef.current.querySelectorAll('.word');
    const els = sectionRef.current.querySelectorAll('.reveal-item');

    gsap.set(words, { y: 30, opacity: 0 });
    gsap.set(els, { y: 16, opacity: 0 });

    ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(words, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'power3.out' });
        gsap.to(els, { y: 0, opacity: 1, duration: 0.4, stagger: 0.1, ease: 'power3.out', delay: 0.3 });
      },
    });
  }, { scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      className="relative py-16 sm:py-20 lg:py-24 overflow-hidden"
      style={{ background: '#0B0F19' }}
    >
      {/* Subtle glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.1) 0%, transparent 60%)' }}
      />

      <div className="relative max-w-[600px] mx-auto px-4 sm:px-6 text-center">
        <h2
          ref={titleRef}
          className="font-display font-bold text-white leading-[1.05]"
          style={{ fontSize: 'clamp(32px, 5vw, 56px)', letterSpacing: '-0.03em' }}
        >
          <span className="word inline-block">Ready&nbsp;</span>
          <span className="word inline-block">to&nbsp;</span>
          <span className="word inline-block">Explore?</span>
        </h2>
        <p className="reveal-item mt-4 text-[#94A3B8] font-medium" style={{ fontSize: 'clamp(15px, 1.5vw, 18px)', lineHeight: 1.6 }}>
          All of Europe is waiting. Install in seconds. Navigate forever.
        </p>

        <div className="reveal-item flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mt-8 sm:mt-10">
          <Link
            to="/map"
            className="px-7 py-3 rounded-full text-sm sm:text-base font-semibold text-white transition-all duration-200 hover:brightness-110 hover:scale-[0.98] active:scale-[0.97]"
            style={{
              background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
              boxShadow: '0 0 20px rgba(56,189,248,0.3)',
            }}
          >
            Launch Map
          </Link>
          <Link
            to="/#how-it-works"
            className="px-6 py-3 rounded-full text-sm sm:text-base font-medium text-[#F8FAFC] transition-all duration-200 hover:bg-[rgba(255,255,255,0.06)]"
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            How It Works
          </Link>
        </div>

        <p className="reveal-item mt-6 text-xs text-[#64748B] font-medium">
          Free forever. No account required. No data plan needed.
        </p>
      </div>
    </section>
  );
}

/* ────────────────────────────────
   Main Features Page
   ──────────────────────────────── */

export default function Features() {
  // Cleanup all ScrollTriggers on unmount
  useEffect(() => {
    return () => {
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  return (
    <main className="min-h-[100dvh]">
      <PageHeader />
      <OfflineMapsSection />
      <AIRoutingSection />
      <PWAInstallSection />
      <CoverageSection />
      <FinalCTA />
    </main>
  );
}
