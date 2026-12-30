import React from 'react';
import {
  ShieldCheck,
  Briefcase,
  ClipboardCheck,
  ArrowRight,
  GraduationCap,
  AlertCircle,
  MapPin,
  QrCode,
  Building2,
} from 'lucide-react';
import { ASSETS, UTTARAKHAND_PILOT_CONFIG } from '../types/kaamproof';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  onOpenGovPage: () => void;
  onOpenVerify: () => void;
  onOpenSecurity: () => void;
  isSigningIn: boolean;
  notice?: string | null;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  onOpenGovPage,
  onOpenVerify,
  onOpenSecurity,
  isSigningIn,
  notice,
}) => {
  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#142B4A] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="text-xl font-extrabold tracking-tight text-[#142B4A] whitespace-nowrap shrink-0">
            KaamProof
          </a>

          <nav className="hidden xl:flex items-center gap-5 text-xs font-semibold text-slate-600">
            <a href="#top" className="hover:text-[#142B4A] whitespace-nowrap">Home</a>
            <a href="#about" className="hover:text-[#142B4A] whitespace-nowrap">About KaamProof</a>
            <a href="#portals" className="hover:text-[#142B4A] whitespace-nowrap">For Candidates</a>
            <a href="#pricing" className="hover:text-[#142B4A] whitespace-nowrap">For Employers</a>
            <a href="#portals" className="hover:text-[#142B4A] whitespace-nowrap">Training Partners</a>
            <button onClick={onOpenVerify} className="hover:text-[#142B4A] whitespace-nowrap cursor-pointer">Skill Verification</button>
            <button onClick={onOpenGovPage} className="hover:text-[#0D9488] text-[#0D9488] whitespace-nowrap cursor-pointer">Government Collaboration</button>
            <a href="#impact" className="hover:text-[#142B4A] whitespace-nowrap">Impact</a>
            <a href="#contact" className="hover:text-[#142B4A] whitespace-nowrap">Contact</a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenGovPage}
              className="xl:hidden hidden sm:inline-flex px-3 py-2 text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap cursor-pointer"
            >
              Collaboration
            </button>
            <PWAInstallButton compact />
            <button
              onClick={onSignIn}
              disabled={isSigningIn}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#142B4A] text-white text-xs font-semibold hover:bg-[#1E3A5F] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isSigningIn ? 'Signing in...' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Independent Platform Banner */}
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 text-center text-[11px] sm:text-xs text-amber-950">
          <strong>Independent Private-Sector Platform:</strong> KaamProof is not affiliated with, certified by, or endorsed by any government authority. Collaboration is displayed only after formal written approval.
        </div>

        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-12 md:pt-16 md:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#0D9488] mb-3">
                Verified Skills. Better Hiring. Real Careers.
              </p>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#142B4A] [text-wrap:balance]">
                Skills Deserve Proof. Talent Deserves Opportunity.
              </h1>
              <p className="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-xl">
                KaamProof connects practical skill assessment with real employment opportunities, helping candidates demonstrate what they can do and helping employers make evidence-based hiring decisions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button"
                  type="button"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      </svg>
                    </div>
                    <span>{isSigningIn ? 'Connecting with Google...' : 'Get Started with Google'}</span>
                  </div>
                </button>
                <button
                  onClick={onOpenGovPage}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#0D9488] text-sm font-semibold text-[#0D9488] hover:bg-teal-50 cursor-pointer"
                >
                  Partner With KaamProof
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                <button onClick={onOpenVerify} className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline cursor-pointer">
                  <QrCode className="w-3.5 h-3.5" /> Verify a Skill Passport
                </button>
                <button onClick={onOpenSecurity} className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#142B4A] hover:underline cursor-pointer">
                  <ShieldCheck className="w-3.5 h-3.5" /> Security & DPDP Readiness
                </button>
              </div>

              {notice && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 max-w-md">
                  {notice}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-[#142B4A]">
                <img
                  src={ASSETS.heroBanner}
                  alt="Indian hiring managers reviewing verified skill evidence together in a modern office"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#142B4A]/85 via-[#142B4A]/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                  <p className="text-xs text-teal-200 font-medium">Candidates → Training → Evaluators → Employers → Retention</p>
                  <p className="mt-1 text-lg font-bold leading-snug">
                    Practical assessments, 5-level internal verification evidence, transparent job matching, and 30/60/90-day retention feedback.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Honest architecture highlights (no fabricated user/placement stats) */}
          <div id="about" className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 pt-8">
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">4 + 1</p>
              <p className="mt-1 text-sm text-slate-600">Role portals plus dedicated human evaluator queue</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">L1 – L5</p>
              <p className="mt-1 text-sm text-slate-600">Internal verification levels clearly distinct from NCVET/NSQF</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">₹0</p>
              <p className="mt-1 text-sm text-slate-600">Free basic candidate access during initial pilot</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">30 / 60 / 90</p>
              <p className="mt-1 text-sm text-slate-600">Day post-placement review & retention checkpoints</p>
            </div>
          </div>
        </section>

        {/* How It Works & Journeys */}
        <section id="how" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-5 md:px-8 space-y-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-bold text-[#142B4A]">
                How KaamProof connects skills to real jobs
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Every stage separates factual evidence from advisory AI assistance, keeping humans accountable for hiring decisions.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-xl border border-slate-200 p-6 bg-[#F7F9FC]/50">
                <ClipboardCheck className="w-5 h-5 text-[#142B4A] mb-3" />
                <h3 className="text-base font-bold text-[#142B4A]">01. Practical assessment framework</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Field Sales Executive blueprint: Product Knowledge (20%), Communication (20%), Negotiation (25%), Market Understanding (20%), and Reporting & Discipline (15%).
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-6 bg-[#F7F9FC]/50">
                <QrCode className="w-5 h-5 text-[#0D9488] mb-3" />
                <h3 className="text-base font-bold text-[#142B4A]">02. Privacy-controlled Skill Passport</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Candidates generate revocable share links and QR codes backed by SHA-256 record hashes — proving record existence without exposing mobile numbers or resumes.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-6 bg-[#F7F9FC]/50">
                <Briefcase className="w-5 h-5 text-[#2563EB] mb-3" />
                <h3 className="text-base font-bold text-[#142B4A]">03. Explainable matching & retention</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Default transparent weights (40% skills, 25% assessment, 15% location, 10% experience, 10% salary) plus Google Calendar sync (IST) and post-joining reviews.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Four Portals */}
        <section id="portals" className="max-w-7xl mx-auto px-5 md:px-8 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-[#142B4A]">Built for every stakeholder in the ecosystem</h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: ShieldCheck, title: 'Candidate Portal', desc: 'Free registration, practical assessments, QR-verifiable Skill Passport, skill-gap training recommendations, and DPDP privacy controls.' },
              { icon: Briefcase, title: 'Employer Portal', desc: 'Business verification gate, custom matching weights, candidate evidence discovery, Calendar interview sync, joining confirmation & INR billing.' },
              { icon: GraduationCap, title: 'Training Partner Portal', desc: 'Course creation across 8 workplace categories, learner progress, and retest readiness — strictly separate from government certification.' },
              { icon: Building2, title: 'Institutional & Admin', desc: 'Aggregated Impact Dashboard (PDF/CSV), Uttarakhand pilot tracker, 14-document Documentation Centre, fraud reporting & immutable audit logs.' },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-6">
                <item.icon className="w-5 h-5 text-[#2563EB] mb-3" />
                <h3 className="text-base font-bold text-[#142B4A]">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Proposed Collaboration & Uttarakhand Pilot */}
        <section id="impact" className="bg-[#142B4A] text-white py-16">
          <div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-teal-300">Proposed State Pilot · Planning Targets Only</p>
              <h2 className="text-2xl md:text-3xl font-bold">
                Supporting India&apos;s Skill Development and Employment Ecosystem
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                KaamProof seeks exploratory institutional collaboration — including a proposed 6-month pilot focused on {UTTARAKHAND_PILOT_CONFIG.districts.join(', ')} in Uttarakhand. All figures shown are planning targets, not approved government commitments or funded mandates.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button onClick={onOpenGovPage} className="px-5 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-teal-600 cursor-pointer">
                  Read Collaboration Proposal
                </button>
                <button onClick={onOpenSecurity} className="px-5 py-2.5 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 cursor-pointer">
                  Security & Breach Plan
                </button>
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              {[
                { icon: MapPin, label: 'Pilot Hubs', val: '4 Districts' },
                { icon: ClipboardCheck, label: 'Target Candidates', val: '500 (Plan)' },
                { icon: Building2, label: 'Target Employers', val: '20 (Plan)' },
                { icon: Briefcase, label: 'Target Placements', val: '100 (Plan)' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-white/10 border border-white/10 p-4">
                  <s.icon className="w-4 h-4 text-teal-300 mb-2" />
                  <p className="text-lg font-extrabold font-mono">{s.val}</p>
                  <p className="text-xs text-slate-300">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Employer Plans */}
        <section id="pricing" className="bg-white border-b border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-5 md:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-[#142B4A]">Employer-led revenue model (INR)</h2>
            <p className="mt-2 text-sm text-slate-600">
              Basic candidate access is free during the initial pilot. Any government-funded pilot activities, if approved, are accounted for separately.
            </p>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'Starter', price: '₹1,999', sub: 'per month · proposed · up to 5 active jobs', items: ['Verified employer listing', 'Transparent matching breakdown', 'Google Calendar interview sync'] },
                { name: 'Growth', price: '₹4,999', sub: 'per month · proposed · up to 25 active jobs', items: ['Custom role matching weights', 'Unlimited skill passport views', 'AI-assisted JD & question drafts'] },
                { name: 'Enterprise', price: 'Custom', sub: 'tailored SLA · unlimited openings', items: ['Dedicated evaluator capacity', 'Custom assessment blueprints', 'GST invoicing & contracts'] },
              ].map((p) => (
                <div key={p.name} className="border border-slate-200 rounded-xl p-6 bg-[#F7F9FC]/60 flex flex-col">
                  <h3 className="text-base font-bold text-[#142B4A]">{p.name}</h3>
                  <p className="mt-2 text-3xl font-extrabold text-[#142B4A] font-mono tabular-nums">{p.price}</p>
                  <p className="mt-1 text-xs text-slate-500">{p.sub}</p>
                  <ul className="mt-5 space-y-2 text-sm text-slate-700 flex-1">
                    {p.items.map((it) => (
                      <li key={it}>· {it}</li>
                    ))}
                  </ul>
                  <button
                    onClick={onSignIn}
                    className="mt-6 w-full py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#142B4A] hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Get Started
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Disclaimer */}
        <section id="contact" className="max-w-7xl mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-xl font-bold text-[#142B4A]">DPDP-aligned privacy & responsible hiring</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Aadhaar numbers are not collected by default. Candidate phone numbers, email addresses, and resume files stay isolated from public discovery. KaamProof never uses facial emotion detection or discriminatory profiling.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-[#142B4A]">Institutional or Pilot Inquiries</p>
              <p className="text-xs text-slate-600 mt-1">
                Interested in reviewing KaamProof for employer partnerships, Sector Skill Council alignment, or the proposed Uttarakhand pilot?
              </p>
              <button onClick={onOpenGovPage} className="mt-3 text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer">
                Open Partnership Inquiry Form →
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-5 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>KaamProof · Independent Private-Sector Platform · Not an official government service</span>
          <div className="flex flex-wrap items-center gap-4">
            <button onClick={onOpenGovPage} className="hover:text-[#142B4A] cursor-pointer">Government Collaboration</button>
            <button onClick={onOpenVerify} className="hover:text-[#142B4A] cursor-pointer">Verify Record</button>
            <button onClick={onOpenSecurity} className="hover:text-[#142B4A] cursor-pointer">Security & DPDP</button>
            <span>IST (Asia/Kolkata)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
