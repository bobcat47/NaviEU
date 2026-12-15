import { useState } from 'react';
import { MapPin, Download, Navigation, ChevronRight, SkipForward } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
}

const STEPS = [
  {
    icon: <MapPin size={48} className="text-[#38BDF8]" />,
    title: 'Welcome to NaviEU',
    text: 'Complete Europe & UK maps with AI-powered navigation. No internet required after download.',
    color: '#38BDF8',
  },
  {
    icon: <Download size={48} className="text-[#34D399]" />,
    title: 'Download for Offline',
    text: 'Download maps over Wi-Fi. Then navigate anywhere in Europe — even with no signal.',
    color: '#34D399',
  },
  {
    icon: <Navigation size={48} className="text-[#FBBF24]" />,
    title: "You're Ready",
    text: 'Search any place, get directions, and explore. Tap the route button to get started.',
    color: '#FBBF24',
  },
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      localStorage.setItem('naviuk_onboarding_complete', 'true');
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem('naviuk_onboarding_complete', 'true');
    onComplete();
  };

  const currentStep = STEPS[step];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(11,15,25,0.95)' }}
    >
      <div
        className="w-full max-w-[400px] text-center"
        style={{ animation: 'fadeIn 400ms ease-out' }}
      >
        {/* Animated icon */}
        <div
          className="w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: `${currentStep.color}15`,
            border: `1px solid ${currentStep.color}30`,
            animation: 'float 3s ease-in-out infinite',
          }}
        >
          {currentStep.icon}
        </div>

        {/* Title */}
        <h2
          key={`title-${step}`}
          className="font-display font-bold text-2xl text-[#F8FAFC] mb-3"
          style={{ animation: 'slideIn 300ms ease-out' }}
        >
          {currentStep.title}
        </h2>

        {/* Description */}
        <p
          key={`text-${step}`}
          className="text-sm text-[#94A3B8] leading-relaxed mb-8"
          style={{ animation: 'slideIn 400ms ease-out' }}
        >
          {currentStep.text}
        </p>

        {/* Pagination dots */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: i === step ? 24 : 8,
                backgroundColor: i === step ? '#38BDF8' : '#3B4A65',
              }}
            />
          ))}
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-3">
          <button
            onClick={handleNext}
            className="w-full h-12 rounded-full text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 active:scale-[0.97] flex items-center justify-center gap-2"
            style={{
              background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
              boxShadow: '0 0 20px rgba(56,189,248,0.3)',
              animation: step === STEPS.length - 1 ? 'pulse 2s ease-in-out infinite' : 'none',
            }}
          >
            {step === STEPS.length - 1 ? 'Get Started' : 'Next'}
            <ChevronRight size={18} />
          </button>
          {step < STEPS.length - 1 && (
            <button
              onClick={handleSkip}
              className="flex items-center justify-center gap-1 text-xs text-[#64748B] hover:text-[#94A3B8] transition-colors"
            >
              <SkipForward size={14} /> Skip
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(56,189,248,0.3); }
          50% { box-shadow: 0 0 30px rgba(56,189,248,0.5); }
        }
      `}</style>
    </div>
  );
}
