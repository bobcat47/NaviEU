import type { SVGProps } from 'react';

export default function OfflineSyncIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <rect width="400" height="400" rx="20" fill="#0B0F19" />
      <rect x="110" y="60" width="180" height="280" rx="20" fill="#1A2235" stroke="#3B4A65" strokeWidth="2" />
      <rect x="125" y="90" width="150" height="200" rx="8" fill="#111827" />
      <path d="M160 140 C160 130, 170 120, 200 120 C230 120, 240 130, 240 140" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M150 165 C150 150, 170 140, 200 140 C230 140, 250 150, 250 165" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d="M165 190 C165 175, 180 165, 200 165 C220 165, 235 175, 235 190" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.5" />
      <circle cx="200" cy="220" r="18" fill="#34D399" opacity="0.2" />
      <path d="M192 220 L198 226 L210 214" stroke="#34D399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M200 260 L200 280" stroke="#3B4A65" strokeWidth="2" strokeLinecap="round" />
      <circle cx="200" cy="300" r="8" fill="#243049" />
      <circle cx="80" cy="200" r="30" fill="none" stroke="#38BDF8" strokeWidth="2" strokeDasharray="8 4" opacity="0.6">
        <animateTransform attributeName="transform" type="rotate" from="0 80 200" to="360 80 200" dur="8s" repeatCount="indefinite" />
      </circle>
      <circle cx="320" cy="200" r="30" fill="none" stroke="#38BDF8" strokeWidth="2" strokeDasharray="8 4" opacity="0.6">
        <animateTransform attributeName="transform" type="rotate" from="360 320 200" to="0 320 200" dur="8s" repeatCount="indefinite" />
      </circle>
      <path d="M110 200 L90 200" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      <path d="M290 200 L310 200" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      <path d="M80 170 L80 150" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      <path d="M320 170 L320 150" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}
