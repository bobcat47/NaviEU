import type { SVGProps } from 'react';

export default function AiRoutingIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <rect width="400" height="400" rx="20" fill="#0B0F19" />
      <circle cx="120" cy="100" r="8" fill="#38BDF8" opacity="0.8" />
      <circle cx="200" cy="80" r="6" fill="#38BDF8" opacity="0.6" />
      <circle cx="280" cy="100" r="8" fill="#38BDF8" opacity="0.8" />
      <circle cx="100" cy="180" r="6" fill="#38BDF8" opacity="0.5" />
      <circle cx="300" cy="180" r="6" fill="#38BDF8" opacity="0.5" />
      <circle cx="120" cy="260" r="8" fill="#38BDF8" opacity="0.8" />
      <circle cx="200" cy="280" r="6" fill="#38BDF8" opacity="0.6" />
      <circle cx="280" cy="260" r="8" fill="#38BDF8" opacity="0.8" />
      <circle cx="200" cy="180" r="24" fill="#38BDF8" opacity="0.15" />
      <circle cx="200" cy="180" r="12" fill="#38BDF8" opacity="0.4" />
      <path d="M120 100 L200 180 L280 100" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
      <path d="M120 260 L200 180 L280 260" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
      <path d="M100 180 L200 180 L300 180" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
      <path d="M200 80 L200 180 L200 280" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
      <path d="M150 320 L170 310 L190 320 L210 310 L230 320 L250 310" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <animate attributeName="stroke-dasharray" values="0 20;10 10;20 0" dur="2s" repeatCount="indefinite" />
      </path>
      <circle cx="150" cy="340" r="4" fill="#34D399" opacity="0.8" />
      <circle cx="200" cy="340" r="4" fill="#34D399" opacity="0.8" />
      <circle cx="250" cy="340" r="4" fill="#34D399" opacity="0.8" />
      <rect x="130" y="130" width="50" height="20" rx="4" fill="#1A2235" stroke="#243049" strokeWidth="1" />
      <rect x="220" y="140" width="50" height="20" rx="4" fill="#1A2235" stroke="#243049" strokeWidth="1" />
      <rect x="140" y="210" width="50" height="20" rx="4" fill="#1A2235" stroke="#243049" strokeWidth="1" />
    </svg>
  );
}
