import type { SVGProps } from 'react';

export default function PwaInstallIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <rect width="400" height="400" rx="20" fill="#0B0F19" />
      <rect x="60" y="80" width="200" height="240" rx="16" fill="#1A2235" stroke="#3B4A65" strokeWidth="2" />
      <rect x="80" y="120" width="160" height="160" rx="8" fill="#111827" />
      <circle cx="160" cy="200" cx-arc={undefined as never} cy-arc={undefined as never} r="30" fill="#38BDF8" opacity="0.3" />
      <path d="M160 185 L160 215 M145 200 L175 200" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
      <rect x="220" y="160" width="80" height="80" rx="16" fill="#1A2235" stroke="#38BDF8" strokeWidth="2" />
      <path d="M260 180 L260 220 M240 200 L280 200" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      <path d="M290 140 L310 140 L310 160" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
      <path d="M310 140 L270 180" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
      <path d="M100 300 L220 300" stroke="#243049" strokeWidth="2" strokeLinecap="round" />
      <circle cx="90" cy="100" r="4" fill="#FB7185" />
      <circle cx="105" cy="100" r="4" fill="#FBBF24" />
      <circle cx="120" cy="100" r="4" fill="#34D399" />
      <path d="M80 320 L140 320" stroke="#3B4A65" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <path d="M180 320 L200 320" stroke="#3B4A65" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}
