import React from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';

export default function Footer() {
  const footerLinks = {
    'Exam Practice': [
      { name: 'Speaking & Oral Fluency', href: '/dashboard?tab=speaking' },
      { name: 'Writing & Essay Grader', href: '/dashboard?tab=writing' },
      { name: 'Reading Fill in the Blanks', href: '/dashboard?tab=reading' },
      { name: 'Listening & Dictation (WFD)', href: '/dashboard?tab=listening' },
      { name: '30 Timed Mock Exams', href: '/dashboard/mock-test' },
    ],
    'Portals & Resources': [
      { name: 'Student Sign In', href: '/login' },
      { name: '15-Min Baseline Diagnostic', href: '/dashboard/diagnostic' },
      { name: 'Consultancy Branch Portal', href: '/admin' },
      { name: 'Staff & Admin Gate', href: '/admin-login' },
      { name: 'High-Score Templates', href: '/dashboard?tab=templates' },
    ],
    'Support & Plans': [
      { name: 'Nepal Pricing (NPR)', href: '/#pricing' },
      { name: 'Create Student Account', href: '/signup' },
      { name: 'Consultancy Partnerships', href: '/contact' },
      { name: 'Contact Support Desk', href: '/contact' },
    ],
  };

  return (
    <footer className="bg-[#0b1120] text-slate-300 pt-14 sm:pt-18 pb-24 sm:pb-14 border-t border-slate-800/90 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-slate-800/80">
          {/* Brand & Contact */}
          <div className="lg:col-span-5 space-y-5">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="2.5" y="8" width="2.2" height="6" rx="1.1" fill="currentColor" opacity="0.65" />
                  <rect x="6.5" y="4.5" width="2.2" height="11" rx="1.1" fill="currentColor" />
                  <rect x="10.5" y="2.5" width="2.2" height="15" rx="1.1" fill="#60A5FA" />
                  <rect x="14.5" y="6.5" width="2.2" height="8" rx="1.1" fill="currentColor" opacity="0.85" />
                </svg>
              </div>
              <span className="text-lg font-extrabold tracking-[-0.02em] text-white font-satoshi">
                MasterPTE
              </span>
            </Link>

            <p className="text-slate-400 text-xs sm:text-[13px] leading-relaxed max-w-sm">
              Pearson PTE Academic practice simulator built for test-takers and coaching institutes across Nepal. Strict GSE 10–90 rubrics, cross-module scoring, and full-length mock tests.
            </p>

            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Kohalpur, Banke, Nepal · Serving Kathmandu, Pokhara &amp; Chitwan</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <a href="https://wa.me/9779763876490" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  +977 976-3876490 (WhatsApp Support, 7 AM – 9 PM NPT)
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="break-all">support@masterpteai.com</span>
              </div>
            </div>
          </div>

          {/* Links Columns */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h4 className="text-[11px] font-bold tracking-wider uppercase mb-4 text-slate-200">{title}</h4>
                <ul className="flex flex-col gap-2.5">
                  {links.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        className="text-slate-400 hover:text-white text-xs transition-colors"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between pt-7 gap-4 text-center md:text-left">
          <p className="text-slate-500 text-xs">
            © {new Date().getFullYear()} MasterPTE Nepal · Built by Subash Bhandari &amp; Rohan Aacharya. Pearson PTE® is a registered trademark of Pearson PLC; this platform is an independent exam preparation tool.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 shrink-0">
            <Link href="/privacy" className="text-slate-400 hover:text-white text-xs transition-colors">Privacy</Link>
            <Link href="/terms" className="text-slate-400 hover:text-white text-xs transition-colors">Terms</Link>
            <Link href="/admin-login" className="text-slate-300 hover:text-white text-xs font-semibold transition-colors">Staff Sign In</Link>
          </div>
        </div>
      </div>

      {/* Subtle WhatsApp Support Button */}
      <a
        href="https://wa.me/9779763876490"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 px-3.5 sm:px-4 py-2.5 rounded-full bg-[#0b1120] hover:bg-slate-800 text-white border border-slate-700/80 font-semibold text-xs shadow-lg flex items-center gap-2 transition-all"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>Support Desk</span>
      </a>
    </footer>
  );
}
