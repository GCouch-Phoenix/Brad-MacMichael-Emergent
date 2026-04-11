import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const navLinks = [
  { to: '/about', label: 'About Brad' },
  { to: '/blog', label: 'Blog' },
  { to: '/events', label: 'Events' },
  { to: '/resources', label: 'Resources' },
  { to: '/photos', label: 'Photos' },
  { to: '/contact', label: 'Contact Brad' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <nav data-testid="main-navbar" className="sticky top-0 z-50 backdrop-blur-xl bg-[#F5F5F7]/80 border-b border-[#D1D1D6]/50">
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16">
        <div className="flex items-center justify-between h-16 md:h-20">
          <Link to="/" data-testid="logo-link" className="font-heading text-xl md:text-2xl font-semibold text-brand-text tracking-tight hover:text-brand-purple transition-colors" onClick={() => window.scrollTo(0, 0)}>
            Councilman Brad MacMichael
          </Link>
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                data-testid={`nav-${link.to.slice(1)}`}
                className={`font-body text-sm tracking-wide transition-colors duration-200 ${
                  location.pathname === link.to || location.pathname.startsWith(link.to + '/')
                    ? 'text-brand-purple font-medium'
                    : 'text-brand-text-muted hover:text-brand-purple'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <button
            data-testid="mobile-menu-toggle"
            className="lg:hidden p-2 text-brand-text hover:text-brand-purple transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div data-testid="mobile-menu" className="lg:hidden bg-white/95 backdrop-blur-xl border-b border-[#D1D1D6]/50 animate-fade-in">
          <div className="px-6 py-4 flex flex-col gap-3">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`font-body text-base py-2 transition-colors ${
                  location.pathname === link.to ? 'text-brand-purple font-medium' : 'text-brand-text-muted hover:text-brand-purple'
                }`}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
