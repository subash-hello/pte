'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { clsx } from 'clsx';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'How Scoring Works', href: '/#scoring' },
    { name: '20 Task Syllabus', href: '/#syllabus' },
    { name: 'Score Reports', href: '/#results' },
    { name: 'Pricing (NPR)', href: '/#pricing' },
    { name: 'Consultancies', href: '/#consultancies' },
    { name: 'FAQ', href: '/#faq' },
    { name: 'Contact', href: '/contact' },
  ];

  return (
    <header className="sticky top-0 left-0 right-0 z-50 bg-white/92 backdrop-blur-md border-b border-slate-200/80">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Custom Geometric Acoustic Brand Mark (Zero AI Sparkles) */}
          <Link className="flex items-center gap-2.5 group shrink-0" href="/">
            <div className="w-8 h-8 rounded-lg bg-[#0b1120] flex items-center justify-center text-white shadow-2xs group-hover:bg-blue-700 transition-colors">
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <rect x="2.5" y="8" width="2.2" height="6" rx="1.1" fill="currentColor" opacity="0.65" />
                <rect x="6.5" y="4.5" width="2.2" height="11" rx="1.1" fill="currentColor" />
                <rect x="10.5" y="2.5" width="2.2" height="15" rx="1.1" fill="#60A5FA" />
                <rect x="14.5" y="6.5" width="2.2" height="8" rx="1.1" fill="currentColor" opacity="0.85" />
              </svg>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-[17px] font-extrabold tracking-[-0.02em] text-slate-950 font-satoshi">
                MasterPTE
              </span>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 rounded">
                GSE 90
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="text-[13px] font-semibold text-slate-600 hover:text-slate-950 transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Right Action Buttons & Tablet/Mobile Menu Hamburger */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="hidden md:flex items-center gap-2">
              <a
                href="https://wa.me/9779763876490"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 text-xs font-semibold rounded-lg text-slate-700 hover:text-slate-950 hover:bg-slate-100 border border-slate-200/90 transition-colors flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>WhatsApp Desk</span>
              </a>
              <Link
                href="/login"
                className="text-xs font-semibold text-slate-700 hover:text-slate-950 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0b1120] hover:bg-blue-700 text-white transition-colors flex items-center gap-1 shadow-2xs"
              >
                <span>Start Free Practice</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Mobile & Tablet Menu Hamburger */}
            <button
              className="lg:hidden text-slate-900 p-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Navigation"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile & Tablet Menu Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 top-16 bg-slate-900/25 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile & Tablet Menu Overlay */}
      <div
        className={clsx(
          'fixed inset-x-0 top-16 max-h-[calc(100dvh-64px)] overflow-y-auto bg-white border-b border-slate-200 z-40 lg:hidden transition-all duration-200 ease-out p-5 sm:p-6 shadow-lg',
          mobileMenuOpen ? 'opacity-100 pointer-events-auto translate-y-0' : 'opacity-0 pointer-events-none -translate-y-2 hidden'
        )}
      >
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 mb-5">
          {navLinks.map((link) => (
            <li key={link.name}>
              <Link
                href={link.href}
                className="text-sm font-semibold text-slate-800 hover:text-blue-700 hover:bg-slate-50 px-3 py-2.5 rounded-lg transition-colors block"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-col sm:flex-row md:hidden gap-2.5 pt-4 border-t border-slate-100">
          <Link
            href="/login"
            className="w-full text-center text-xs font-semibold text-slate-800 py-3 rounded-lg border border-slate-200 hover:bg-slate-50"
            onClick={() => setMobileMenuOpen(false)}
          >
            Log in
          </Link>
          <a
            href="https://wa.me/9779763876490"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full text-center text-xs font-semibold text-slate-800 py-3 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-2"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>WhatsApp Support</span>
          </a>
          <Link
            href="/signup"
            className="w-full text-center text-xs font-bold text-white py-3 rounded-lg bg-[#0b1120] hover:bg-blue-700"
            onClick={() => setMobileMenuOpen(false)}
          >
            Start Free Practice →
          </Link>
        </div>
      </div>
    </header>
  );
}
