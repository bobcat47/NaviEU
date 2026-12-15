import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router';
import {
  Route,
  Map,
  Database,
  Zap,
  Shield,
  ChevronDown,
  Brain,
  Smartphone,
  Star,
  Share2,
} from 'lucide-react';
import PwaInstallIcon from '@/components/icons/PwaInstallIcon';
import OfflineSyncIcon from '@/components/icons/OfflineSyncIcon';
import AiRoutingIcon from '@/components/icons/AiRoutingIcon';
import UkCoverageIcon from '@/components/icons/UkCoverageIcon';

/* ------------------------------------------------------------------ */
/*  Easing / timing helpers                                            */
/* ------------------------------------------------------------------ */
const easeOutExpo = 'cubic-bezier(0.16, 1, 0.3, 1)';

/* ------------------------------------------------------------------ */
/*  useInView – IntersectionObserver hook                              */
/* ------------------------------------------------------------------ */
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

/* ------------------------------------------------------------------ */
/*  Primary / Secondary buttons                                        */
/* ------------------------------------------------------------------ */
function PrimaryButton({
  children,
  to,
  onClick,
  large = false,
}: {
  children: React.ReactNode;
  to?: string;
  onClick?: () => void;
  large?: boolean;
}) {
  const className = `
    inline-flex items-center justify-center rounded-full font-semibold text-white
    transition-all duration-200 hover:brightness-110 active:scale-[0.97]
    ${large ? 'px-10 py-4 text-lg' : 'px-7 py-3 text-base'}
  `;
  const style = {
    background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
    boxShadow: '0 0 20px rgba(56,189,248,0.3)',
  };

  if (to) {
    return (
      <Link to={to} className={className} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button onClick={onClick} className={className} style={style}>
      {children}
    </button>
  );
}

function SecondaryButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center justify-center px-6 py-3 rounded-full text-base font-medium
        text-white border border-[rgba(255,255,255,0.2)] bg-transparent
        hover:bg-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.3)]
        transition-all duration-200"
    >
      {children}
    </button>
  );
}

function PillBadge({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider"
      style={{
        background: 'rgba(56,189,248,0.12)',
        border: '1px solid rgba(56,189,248,0.25)',
        color: '#38BDF8',
      }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 1 – Hero                                                   */
/* ------------------------------------------------------------------ */
function HeroSection() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const scrollToHowItWorks = useCallback(() => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const scrollToInstall = useCallback(() => {
    const el = document.getElementById('install');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <section
      className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 30% 50%, #1E3A5F 0%, #0B0F19 70%)',
      }}
    >
      {/* Background image */}
      <div
        className="absolute inset-0 opacity-40 bg-cover bg-center transition-transform duration-[8000ms]"
        style={{
          backgroundImage: 'url(/hero-map-bg.jpg)',
          transform: loaded ? 'scale(1)' : 'scale(1.05)',
        }}
      />

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-[rgba(11,15,25,0.5)]" />

      {/* Content */}
      <div className="relative z-10 max-w-3xl mx-auto px-4 text-center">
        {/* Trust badge */}
        <div
          className="mb-8 transition-all duration-500"
          style={{
            opacity: loaded ? 1 : 0,
            transitionDelay: '900ms',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          <PillBadge>
            <Shield size={14} className="text-emerald-400" />
            Free • Works Offline • No Download Required
          </PillBadge>
        </div>

        {/* Headline */}
        <h1
          className="font-display font-bold text-[32px] sm:text-[40px] lg:text-[56px] leading-[1.05] tracking-[-0.03em] text-white"
          style={{
            opacity: loaded ? 1 : 0,
            transform: loaded ? 'translateY(0)' : 'translateY(40px)',
            transition: `all 600ms ${easeOutExpo}`,
            transitionDelay: '200ms',
          }}
        >
          All of Europe. Offline. In Your Pocket.
        </h1>

        {/* Subtitle */}
        <p
          className="mt-6 mx-auto max-w-xl text-[15px] sm:text-lg font-medium leading-relaxed text-white-muted"
          style={{
            opacity: loaded ? 1 : 0,
            transform: loaded ? 'translateY(0)' : 'translateY(20px)',
            transition: `all 500ms ${easeOutExpo}`,
            transitionDelay: '400ms',
          }}
        >
          Every street. Every city. Every village. Complete with AI-powered
          turn-by-turn routing — all without an internet connection or app store
          download. Just add to your home screen and go.
        </p>

        {/* CTAs */}
        <div
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          style={{
            opacity: loaded ? 1 : 0,
            transform: loaded ? 'translateY(0)' : 'translateY(16px)',
            transition: `all 400ms ${easeOutExpo}`,
            transitionDelay: '700ms',
          }}
        >
          <PrimaryButton to="/map">Launch Map</PrimaryButton>
          <SecondaryButton onClick={scrollToHowItWorks}>
            See How It Works
          </SecondaryButton>
        </div>

        {/* Tertiary link */}
        <div
          className="mt-5"
          style={{
            opacity: loaded ? 1 : 0,
            transition: `opacity 400ms ${easeOutExpo}`,
            transitionDelay: '900ms',
          }}
        >
          <button
            onClick={scrollToInstall}
            className="text-sm font-medium text-sky-400 hover:text-sky-300 transition-colors"
          >
            Install to Home Screen →
          </button>
        </div>
      </div>

      {/* Scroll indicator */}
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        style={{
          opacity: loaded ? 1 : 0,
          transition: `opacity 400ms ease`,
          transitionDelay: '1200ms',
        }}
      >
        <ChevronDown
          size={20}
          className="text-white-faint animate-bounce"
        />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 2 – Live Stats Strip                                       */
/* ------------------------------------------------------------------ */
function AnimatedCounter({
  target,
  suffix = '',
  prefix = '',
  duration = 1500,
  type = 'number',
}: {
  target: string;
  suffix?: string;
  prefix?: string;
  duration?: number;
  type?: 'number' | 'percent' | 'decimal' | 'text';
}) {
  const { ref, visible } = useInView(0.2);
  const [display, setDisplay] = useState('0');

  useEffect(() => {
    if (!visible) return;

    if (type === 'text') {
      const chars = '< 2s'.split('');
      let i = 0;
      const interval = setInterval(() => {
        i++;
        setDisplay(chars.slice(0, i).join(''));
        if (i >= chars.length) clearInterval(interval);
      }, 200);
      return () => clearInterval(interval);
    }

    const numericValue = parseFloat(target);
    if (isNaN(numericValue)) {
      setDisplay(target);
      return;
    }

    const startTime = performance.now();
    let raf: number;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * numericValue;

      if (type === 'percent') {
        setDisplay(`${Math.round(current)}%`);
      } else if (type === 'decimal') {
        setDisplay(`${current.toFixed(1)}`);
      } else {
        if (numericValue >= 1000000) {
          setDisplay(`${(current / 1000000).toFixed(1)}M`);
        } else {
          setDisplay(`${Math.round(current).toLocaleString()}`);
        }
      }

      if (progress < 1) {
        raf = requestAnimationFrame(animate);
      }
    };

    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [visible, target, duration, type]);

  return (
    <span ref={ref}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

function StatsSection() {
  const { ref, visible } = useInView(0.2);

  const stats = [
    {
      icon: <Route size={20} className="text-white-faint" />,
      value: '2800000',
      display: '2.8M+',
      label: 'Roads Mapped',
      color: 'text-sky-400',
      type: 'number' as const,
      suffix: '+',
    },
    {
      icon: <Map size={20} className="text-white-faint" />,
      value: '100',
      display: '100%',
      label: 'UK Coverage',
      color: 'text-emerald-400',
      type: 'percent' as const,
    },
    {
      icon: <Database size={20} className="text-white-faint" />,
      value: '2.3',
      display: '2.3 GB',
      label: 'Total Download Size',
      color: 'text-amber-400',
      type: 'decimal' as const,
    },
    {
      icon: <Zap size={20} className="text-white-faint" />,
      value: '< 2s',
      display: '< 2s',
      label: 'Route Calculation',
      color: 'text-sky-400',
      type: 'text' as const,
    },
  ];

  return (
    <section
      ref={ref}
      className="relative bg-navy-800 border-y border-[rgba(255,255,255,0.06)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className="text-center transition-all duration-500"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(24px)',
                transitionDelay: `${i * 100}ms`,
                transitionTimingFunction: easeOutExpo,
              }}
            >
              <div className="flex justify-center mb-2">{stat.icon}</div>
              <div
                className={`font-display font-bold text-[28px] leading-[1.2] tracking-[-0.01em] ${stat.color}`}
              >
                {stat.type === 'text' ? (
                  <AnimatedCounter
                    target="< 2s"
                    type="text"
                  />
                ) : (
                  <AnimatedCounter
                    target={stat.value}
                    type={stat.type}
                    suffix={stat.suffix || ''}
                  />
                )}
              </div>
              <div className="mt-1 text-sm text-white-muted">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 3 – How It Works                                           */
/* ------------------------------------------------------------------ */
function HowItWorksSection() {
  const { ref: headerRef, visible: headerVisible } = useInView(0.15);
  const { ref: cardsRef, visible: cardsVisible } = useInView(0.15);

  const steps = [
    {
      num: '01',
      title: 'Add to Your Home Screen',
      desc: "Open NaviEU in your browser and tap 'Add to Home Screen.' It installs like a native app — no App Store, no Play Store, no APK download. Works on iPhone, iPad, and Android instantly.",
      Icon: PwaInstallIcon,
    },
    {
      num: '02',
      title: 'Download Europe in One Tap',
      desc: "With Wi-Fi, download the complete UK map — all 2.3GB of streets, motorways, A-roads, B-roads, footpaths, and points of interest. Store it locally on your device. Never need data again.",
      Icon: OfflineSyncIcon,
    },
    {
      num: '03',
      title: 'Navigate with AI Routing',
      desc: 'Get turn-by-turn directions powered by on-device AI. Search any address, postcode, or place name. Route around traffic, find the fastest path, and explore — all completely offline, even in airplane mode.',
      Icon: AiRoutingIcon,
    },
  ];

  return (
    <section id="how-it-works" className="relative bg-navy-900 py-16 sm:py-20 lg:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div
          ref={headerRef}
          className="mb-10 lg:mb-14 text-center transition-all duration-500"
          style={{
            opacity: headerVisible ? 1 : 0,
            transform: headerVisible ? 'translateY(0)' : 'translateY(24px)',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          <PillBadge>HOW IT WORKS</PillBadge>
          <h2 className="mt-5 font-display font-bold text-2xl sm:text-[32px] lg:text-[40px] leading-[1.1] tracking-[-0.02em] text-white">
            Three Steps to Offline Freedom
          </h2>
        </div>

        {/* Cards */}
        <div
          ref={cardsRef}
          className="relative grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {/* Connecting lines (desktop) */}
          <div className="hidden lg:block absolute top-[120px] left-[calc(33.33%+20px)] right-[calc(33.33%+20px)] h-[2px]">
            <svg className="w-full h-full" preserveAspectRatio="none">
              <line
                x1="0"
                y1="1"
                x2="100%"
                y2="1"
                stroke="#3B4A65"
                strokeWidth="2"
                strokeDasharray="8 4"
                style={{
                  strokeDashoffset: cardsVisible ? 0 : 1000,
                  transition: 'stroke-dashoffset 800ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </svg>
          </div>

          {steps.map((step, i) => (
            <div
              key={step.num}
              className="relative text-center transition-all duration-500"
              style={{
                opacity: cardsVisible ? 1 : 0,
                transform: cardsVisible ? 'translateY(0)' : 'translateY(32px)',
                transitionDelay: `${i * 150}ms`,
                transitionTimingFunction: easeOutExpo,
              }}
            >
              <div
                className="mx-auto w-[200px] mb-5"
                style={{
                  animation: cardsVisible
                    ? 'float 4s ease-in-out infinite'
                    : 'none',
                  animationDelay: `${i * 500}ms`,
                }}
              >
                <step.Icon className="w-full h-auto" />
              </div>
              <span className="font-mono font-medium text-xs text-sky-400 tracking-wider">
                {step.num}
              </span>
              <h3 className="mt-2 font-display font-bold text-xl sm:text-[22px] text-white leading-tight">
                {step.title}
              </h3>
              <p className="mt-3 text-base text-white-muted leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
      `}</style>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 4 – Feature Preview                                        */
/* ------------------------------------------------------------------ */
function FeaturePreviewSection() {
  const { ref: headerRef, visible: headerVisible } = useInView(0.15);
  const { ref: cardsRef, visible: cardsVisible } = useInView(0.15);

  const features = [
    {
      icon: <Map size={28} className="text-sky-400" />,
      title: 'Complete UK Coverage',
      desc: "Every road from Land's End to John o' Groats. Motorways, A-roads, B-roads, residential streets, footpaths, and cycle lanes.",
      link: '/features#maps',
      bgIcon: 'uk-coverage',
    },
    {
      icon: <Brain size={28} className="text-emerald-400" />,
      title: 'AI Turn-by-Turn Routing',
      desc: 'On-device AI calculates optimal routes in under 2 seconds. Avoids congestion, finds scenic alternatives, and adapts to your preferences.',
      link: '/features#routing',
      bgImage: '/route-demo.png',
    },
    {
      icon: <Smartphone size={28} className="text-amber-400" />,
      title: 'No App Store Required',
      desc: 'Installs directly from your browser. Updates automatically. Takes seconds to set up and seconds to remove. Full native-app feel.',
      link: '/features#pwa',
      bgIcon: 'pwa',
    },
  ];

  return (
    <section className="relative bg-navy-800 py-16 sm:py-20 lg:py-24 overflow-hidden">
      {/* Glow effect */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div
          ref={headerRef}
          className="mb-10 lg:mb-14 text-center"
        >
          <div
            className="transition-all duration-500"
            style={{
              opacity: headerVisible ? 1 : 0,
              transitionTimingFunction: easeOutExpo,
            }}
          >
            <PillBadge>FEATURES</PillBadge>
          </div>
          <h2
            className="mt-5 font-display font-bold text-2xl sm:text-[32px] lg:text-[40px] leading-[1.1] tracking-[-0.02em] text-white transition-all duration-500"
            style={{
              opacity: headerVisible ? 1 : 0,
              transform: headerVisible ? 'translateY(0)' : 'translateY(20px)',
              transitionDelay: '100ms',
              transitionTimingFunction: easeOutExpo,
            }}
          >
            Built for the Real World
          </h2>
          <p
            className="mt-3 text-lg text-white-muted font-medium transition-all duration-500"
            style={{
              opacity: headerVisible ? 1 : 0,
              transform: headerVisible ? 'translateY(0)' : 'translateY(16px)',
              transitionDelay: '200ms',
              transitionTimingFunction: easeOutExpo,
            }}
          >
            No signal? No problem.
          </p>
        </div>

        {/* Cards */}
        <div
          ref={cardsRef}
          className="grid grid-cols-1 lg:grid-cols-3 gap-5"
        >
          {features.map((feat, i) => (
            <Link
              key={feat.title}
              to={feat.link}
              className="group relative overflow-hidden rounded-[10px] border border-[rgba(255,255,255,0.06)]
                transition-all duration-200 hover:border-sky-400 hover:shadow-lg hover:-translate-y-0.5"
              style={{
                opacity: cardsVisible ? 1 : 0,
                transform: cardsVisible ? 'translateY(0)' : 'translateY(40px)',
                transitionDelay: `${i * 150}ms`,
                transitionTimingFunction: easeOutExpo,
                transitionProperty: 'opacity, transform, border-color, box-shadow',
              }}
            >
              {/* Card gradient background */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
                }}
              />

              {/* Background image/icon */}
              {feat.bgImage && (
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-25 group-hover:opacity-40 transition-opacity duration-200"
                  style={{ backgroundImage: `url(${feat.bgImage})` }}
                />
              )}
              {feat.bgIcon === 'uk-coverage' && (
                <div className="absolute inset-0 flex items-center justify-center opacity-30 group-hover:opacity-40 transition-opacity duration-200">
                  <UkCoverageIcon className="w-full h-auto scale-125" />
                </div>
              )}
              {feat.bgIcon === 'pwa' && (
                <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:opacity-30 transition-opacity duration-200">
                  <PwaInstallIcon className="w-full h-auto scale-125" />
                </div>
              )}

              {/* Content */}
              <div className="relative z-10 p-6 sm:p-8 min-h-[320px] flex flex-col justify-end">
                <div className="mb-3">{feat.icon}</div>
                <h3 className="font-display font-bold text-xl text-white leading-tight">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm text-white-muted leading-relaxed">
                  {feat.desc}
                </p>
                <span className="mt-3 inline-flex items-center text-sm text-sky-400 font-medium group-hover:text-sky-300 transition-colors">
                  Learn more →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 5 – Install CTA                                            */
/* ------------------------------------------------------------------ */
function InstallSection() {
  const { ref: headerRef, visible: headerVisible } = useInView(0.15);
  const { ref: cardsRef, visible: cardsVisible } = useInView(0.15);

  return (
    <section id="install" className="relative bg-navy-900 py-16 sm:py-20 lg:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div
          ref={headerRef}
          className="mb-10 lg:mb-14 text-center transition-all duration-500"
          style={{
            opacity: headerVisible ? 1 : 0,
            transform: headerVisible ? 'translateY(0)' : 'translateY(24px)',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          <h2 className="font-display font-bold text-2xl sm:text-[32px] lg:text-[40px] leading-[1.1] tracking-[-0.02em] text-white">
            Ready When You Are
          </h2>
          <p className="mt-3 text-lg text-white-muted font-medium">
            Two taps. Zero downloads. Full GPS.
          </p>
        </div>

        {/* Platform cards */}
        <div
          ref={cardsRef}
          className="grid grid-cols-1 sm:grid-cols-2 gap-6"
        >
          {/* iOS Card */}
          <div
            className="rounded-[10px] border border-[rgba(255,255,255,0.06)] p-6 sm:p-8 transition-all duration-500"
            style={{
              background:
                'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
              opacity: cardsVisible ? 1 : 0,
              transform: cardsVisible ? 'translateY(0)' : 'translateY(32px)',
              transitionDelay: '0ms',
              transitionTimingFunction: easeOutExpo,
            }}
          >
            <Share2 size={40} className="text-white mb-4" />
            <h3 className="font-display font-bold text-xl text-white">
              iPhone &amp; iPad
            </h3>
            <ol className="mt-4 space-y-3 text-base text-white-muted">
              <li className="flex gap-3">
                <span className="text-sky-400 font-mono text-sm">1.</span>
                Open Safari and visit navi.uk
              </li>
              <li className="flex gap-3">
                <span className="text-sky-400 font-mono text-sm">2.</span>
                Tap the Share button
              </li>
              <li className="flex gap-3">
                <span className="text-sky-400 font-mono text-sm">3.</span>
                Tap &ldquo;Add to Home Screen&rdquo;
              </li>
            </ol>
            <div className="mt-5">
              <PillBadge>iOS 15+ Supported</PillBadge>
            </div>
          </div>

          {/* Android Card */}
          <div
            className="rounded-[10px] border border-[rgba(255,255,255,0.06)] p-6 sm:p-8 transition-all duration-500"
            style={{
              background:
                'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
              opacity: cardsVisible ? 1 : 0,
              transform: cardsVisible ? 'translateY(0)' : 'translateY(32px)',
              transitionDelay: '150ms',
              transitionTimingFunction: easeOutExpo,
            }}
          >
            <Smartphone size={40} className="text-emerald-400 mb-4" />
            <h3 className="font-display font-bold text-xl text-white">
              Android
            </h3>
            <ol className="mt-4 space-y-3 text-base text-white-muted">
              <li className="flex gap-3">
                <span className="text-sky-400 font-mono text-sm">1.</span>
                Open Chrome and visit navi.uk
              </li>
              <li className="flex gap-3">
                <span className="text-sky-400 font-mono text-sm">2.</span>
                Tap the menu (⋮)
              </li>
              <li className="flex gap-3">
                <span className="text-sky-400 font-mono text-sm">3.</span>
                Tap &ldquo;Install app&rdquo; or &ldquo;Add to Home Screen&rdquo;
              </li>
            </ol>
            <div className="mt-5">
              <PillBadge>Chrome 90+ Supported</PillBadge>
            </div>
          </div>
        </div>

        {/* Launch button */}
        <div
          className="mt-10 text-center transition-all duration-500"
          style={{
            opacity: cardsVisible ? 1 : 0,
            transform: cardsVisible ? 'scale(1)' : 'scale(0.9)',
            transitionDelay: '400ms',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          <PrimaryButton to="/map" large>
            Launch NaviEU Now
          </PrimaryButton>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 6 – Social Proof / Testimonials                            */
/* ------------------------------------------------------------------ */
function TestimonialsSection() {
  const { ref: headerRef, visible: headerVisible } = useInView(0.15);
  const { ref: cardsRef, visible: cardsVisible } = useInView(0.15);

  const testimonials = [
    {
      quote:
        'Drove from London to Edinburgh with zero signal for hours. NaviEU never missed a turn. Absolute game-changer.',
      author: 'Sarah M., Campervan Traveller',
    },
    {
      quote:
        'I deliver parcels across rural Wales where there\'s no data. This app replaced my £200 sat nav. The AI routing is faster too.',
      author: 'James T., Delivery Driver',
    },
    {
      quote:
        'Cycled the NC500 in Scotland. Offline maps, bike-friendly routes, and it barely used any battery. Incredible piece of tech.',
      author: 'Priya K., Cycling Enthusiast',
    },
  ];

  return (
    <section
      className="relative bg-navy-800 py-16 sm:py-20 lg:py-24 overflow-hidden"
    >
      {/* Background UK map */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
        <UkCoverageIcon className="w-[60%] h-auto" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div
          ref={headerRef}
          className="mb-10 lg:mb-14 text-center transition-all duration-500"
          style={{
            opacity: headerVisible ? 1 : 0,
            transform: headerVisible ? 'translateY(0)' : 'translateY(24px)',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          <PillBadge>TRUSTED BY EXPLORERS</PillBadge>
          <h2 className="mt-5 font-display font-bold text-2xl sm:text-[32px] lg:text-[40px] leading-[1.1] tracking-[-0.02em] text-white">
            From Cornwall to the Highlands
          </h2>
        </div>

        {/* Quote cards */}
        <div
          ref={cardsRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {testimonials.map((t, i) => (
            <div
              key={i}
              className="rounded-[10px] border border-[rgba(255,255,255,0.06)] p-6 transition-all duration-500"
              style={{
                background:
                  'linear-gradient(180deg, rgba(26,34,53,0.9) 0%, rgba(17,24,39,0.95) 100%)',
                opacity: cardsVisible ? 1 : 0,
                transform: cardsVisible ? 'translateY(0)' : 'translateY(28px)',
                transitionDelay: `${i * 120}ms`,
                transitionTimingFunction: easeOutExpo,
              }}
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star
                    key={j}
                    size={14}
                    className="text-amber-400 fill-amber-400"
                    style={{
                      opacity: cardsVisible ? 1 : 0,
                      transform: cardsVisible ? 'scale(1)' : 'scale(0)',
                      transition: `all 200ms ${easeOutExpo}`,
                      transitionDelay: `${i * 120 + j * 50 + 300}ms`,
                    }}
                  />
                ))}
              </div>

              <p className="text-base text-white italic leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>
              <p className="mt-4 text-sm text-white-faint">— {t.author}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Section 7 – Final CTA (with particle mesh)                         */
/* ------------------------------------------------------------------ */
function ParticleMesh() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w: number;
    let h: number;
    let animationId: number;
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
    }[] = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      w = rect.width;
      h = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.scale(dpr, dpr);
    };

    const init = () => {
      resize();
      particles.length = 0;
      const count = 60;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      // Update and draw particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56,189,248,0.4)';
        ctx.fill();
      }

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(56,189,248,${0.15 * (1 - dist / 100)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animationId = requestAnimationFrame(draw);
    };

    init();
    draw();

    window.addEventListener('resize', () => {
      resize();
    });

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 1,
      }}
    />
  );
}

function FinalCTASection() {
  const { ref, visible } = useInView(0.15);

  return (
    <section
      ref={ref}
      className="relative min-h-[80dvh] flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse at 30% 50%, #1E3A5F 0%, #0B0F19 70%)',
      }}
    >
      <ParticleMesh />

      <div className="absolute inset-0 bg-[rgba(11,15,25,0.4)] z-[2]" />

      <div className="relative z-10 max-w-2xl mx-auto px-4 text-center">
        <h2
          className="font-display font-bold text-[32px] sm:text-[40px] lg:text-[56px] leading-[1.05] tracking-[-0.03em] text-white transition-all duration-700"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(30px)',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          Never Get Lost Again
        </h2>

        <p
          className="mt-6 text-[15px] sm:text-lg font-medium leading-relaxed text-white-muted transition-all duration-600"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(20px)',
            transitionDelay: '300ms',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          All of Europe and the UK — every street, every path, every
          destination. Offline. Free. Forever.
        </p>

        <div
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 transition-all duration-500"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(16px)',
            transitionDelay: '500ms',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          <PrimaryButton to="/map">Launch Map</PrimaryButton>
          <Link
            to="/technology"
            className="text-base font-medium text-sky-400 hover:text-sky-300 transition-colors"
          >
            Learn the Tech →
          </Link>
        </div>

        <p
          className="mt-8 text-xs text-white-faint tracking-wider transition-all duration-400"
          style={{
            opacity: visible ? 1 : 0,
            transitionDelay: '700ms',
            transitionTimingFunction: easeOutExpo,
          }}
        >
          No account. No subscription. No data plan required.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Home Page                                                          */
/* ------------------------------------------------------------------ */
export default function Home() {
  return (
    <div>
      <HeroSection />
      <StatsSection />
      <HowItWorksSection />
      <FeaturePreviewSection />
      <InstallSection />
      <TestimonialsSection />
      <FinalCTASection />
    </div>
  );
}
