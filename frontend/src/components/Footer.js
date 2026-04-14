import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer data-testid="main-footer" className="bg-[#2E2E33] text-[#F5F5F7]">
      <div className="max-w-7xl mx-auto px-8 md:px-16 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16">
          <div>
            <h3 className="font-heading text-2xl md:text-3xl font-light mb-4 text-white">Let's Connect</h3>
            <p className="font-body text-sm text-[#D1D1D6] leading-relaxed">
              Councilman Brad MacMichael is committed to serving the citizens of Geneva, Ohio. Your voice matters.
            </p>
          </div>
          <div>
            <h4 className="font-heading text-lg font-medium mb-4 text-white">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {[
                { to: '/about', label: 'About Brad' },
                { to: '/blog', label: 'Blog' },
                { to: '/events', label: 'Events' },
                { to: '/resources', label: 'Resources' },
                { to: '/contact', label: 'Contact' },
              ].map(link => (
                <Link key={link.to} to={link.to} className="font-body text-sm text-[#D1D1D6] hover:text-brand-purple transition-colors duration-200">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-heading text-lg font-medium mb-4 text-white">Geneva, Ohio</h4>
            <p className="font-body text-sm text-[#D1D1D6] leading-relaxed">
              This is a personal website for Councilman Brad MacMichael and is not an official City of Geneva website.
            </p>
          </div>
        </div>
        <div className="border-t border-[#5C5C66]/30 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="font-body text-xs text-[#5C5C66]">&copy; {new Date().getFullYear()} Councilman Brad MacMichael. All rights reserved.</p>
          <Link to="/bridgett/login" className="font-body text-xs text-[#5C5C66] hover:text-[#D1D1D6] transition-colors">Admin</Link>
        </div>
      </div>
    </footer>
  );
}
