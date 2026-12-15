import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router';
import { Menu, X } from 'lucide-react';
import LogoIcon from './icons/LogoIcon';

const NAV_LINKS = [
  { label: 'Map', path: '/map' },
  { label: 'Features', path: '/features' },
  { label: 'Technology', path: '/technology' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 60);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const handleNavClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (path.startsWith('/#')) {
      e.preventDefault();
      const id = path.slice(2);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
      setMenuOpen(false);
    }
  }, []);

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          backgroundColor: scrolled ? 'rgba(11, 15, 25, 0.95)' : 'rgba(11, 15, 25, 0.85)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <LogoIcon className="w-7 h-7" />
              <span className="font-display font-semibold text-base text-[#F8FAFC] tracking-tight">
                NaviEU
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className="text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors duration-200"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/map"
                className="px-6 py-2.5 rounded-full text-sm font-semibold text-white transition-all duration-200 hover:brightness-110"
                style={{
                  background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
                  boxShadow: '0 0 20px rgba(56,189,248,0.3)',
                }}
              >
                Launch Map
              </Link>
            </div>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-[#0B0F19] pt-16">
          <div className="flex flex-col items-center justify-center gap-8 h-full">
            {NAV_LINKS.map((link, i) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={(e) => handleNavClick(e, link.path)}
                className="text-2xl font-display font-semibold text-[#F8FAFC] hover:text-[#38BDF8] transition-colors duration-200"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/map"
              className="mt-4 px-8 py-3 rounded-full text-lg font-semibold text-white"
              style={{
                background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 50%, #38BDF8 100%)',
                boxShadow: '0 0 20px rgba(56,189,248,0.3)',
              }}
            >
              Launch Map
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
