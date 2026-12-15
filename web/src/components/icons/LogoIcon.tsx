import type { SVGProps } from 'react';

export default function LogoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M14 2C10.5 2 7.5 4.5 7.5 8.5C7.5 12.5 14 24 14 24C14 24 20.5 12.5 20.5 8.5C20.5 4.5 17.5 2 14 2Z" fill="#38BDF8" />
      <circle cx="14" cy="8.5" r="3" fill="#0B0F19" />
      <path d="M14 24C14 24 8 16 6 13" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      <path d="M14 24C14 24 20 16 22 13" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}
