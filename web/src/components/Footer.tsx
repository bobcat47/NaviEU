import { Link } from 'react-router';
import LogoIcon from './icons/LogoIcon';

export default function Footer() {
  return (
    <footer className="bg-navy-900 border-t border-[rgba(255,255,255,0.06)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-16">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <LogoIcon className="w-7 h-7" />
              <span className="font-display font-semibold text-base text-white">NaviEU</span>
            </Link>
            <p className="text-sm text-white-muted leading-relaxed max-w-xs">
              Complete offline GPS for Europe and the UK. Every street, every city — no internet needed.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="font-display font-semibold text-sm text-white uppercase tracking-wider">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Map', path: '/map' },
                { label: 'Features', path: '/features' },
                { label: 'Technology', path: '/technology' },
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-white-muted hover:text-sky-400 transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="font-display font-semibold text-sm text-white uppercase tracking-wider">
              Attribution
            </h4>
            <p className="text-sm text-white-muted leading-relaxed">
              Powered by{' '}
              <a
                href="https://www.openstreetmap.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-400 hover:text-sky-300 transition-colors"
              >
                OpenStreetMap
              </a>{' '}
              data. Built as a Progressive Web App.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[rgba(255,255,255,0.06)] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white-faint">
            &copy; 2025 NaviEU. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span className="text-xs text-white-faint hover:text-white-muted cursor-pointer transition-colors">
              Privacy
            </span>
            <span className="text-xs text-white-faint hover:text-white-muted cursor-pointer transition-colors">
              Terms
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
