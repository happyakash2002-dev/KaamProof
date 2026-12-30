import React from 'react';
import {
  ShieldCheck,
  Briefcase,
  ClipboardCheck,
  Calendar,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { ASSETS } from '../types/kaamproof';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice?: string | null;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  isSigningIn,
  notice,
}) => {
  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#142B4A] flex flex-col">
      {/* Strict 3-zone top bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="text-xl font-extrabold tracking-tight text-[#142B4A] whitespace-nowrap shrink-0">
            KaamProof
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how" className="hover:text-[#142B4A] transition-colors whitespace-nowrap shrink-0">How It Works</a>
            <a href="#portals" className="hover:text-[#142B4A] transition-colors whitespace-nowrap shrink-0">Portals</a>
            <a href="#pricing" className="hover:text-[#142B4A] transition-colors whitespace-nowrap shrink-0">Employer Plans</a>
            <a href="#trust" className="hover:text-[#142B4A] transition-colors whitespace-nowrap shrink-0">Fair Hiring</a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton compact />
            <button
              onClick={onSignIn}
              disabled={isSigningIn}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#142B4A] text-white text-xs font-semibold hover:bg-[#1E3A5F] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isSigningIn ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-5 md:px-8 pt-10 pb-12 md:pt-16 md:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#0D9488] mb-3">
                India-first skill-based recruitment platform
              </p>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#142B4A] [text-wrap:balance]">
                Verified Skills. Better Hiring. Real Careers.
              </h1>
              <p className="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-xl">
                Move beyond CV guesswork. KaamProof connects candidates, verified employers, training partners, and evaluators through practical assessments, transparent skill passports, and Google Calendar interview scheduling.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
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
                    <span>{isSigningIn ? 'Connecting with Google...' : 'Sign in with Google'}</span>
                  </div>
                </button>
                <a
                  href="#how"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-blue-800 px-2 py-2"
                >
                  Explore workflow
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <p className="mt-4 text-xs text-slate-500 max-w-md leading-relaxed">
                Signing in unlocks your role portal and connects Google Calendar, with your permission, strictly to schedule and manage recruitment interviews in Asia/Kolkata time. Basic candidate registration and job applications are free.
              </p>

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
                  alt="Indian hiring managers reviewing verified skill evidence together in a modern Mumbai office"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#142B4A]/85 via-[#142B4A]/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                  <p className="text-xs text-teal-200 font-medium">Evidence-based hiring in India</p>
                  <p className="mt-1 text-lg font-bold leading-snug">
                    Practical Field Sales assessments paired with human evaluator review and transparent matching weights.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 pt-8">
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">4</p>
              <p className="mt-1 text-sm text-slate-600">Connected role portals with strict access controls</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">5 Parts</p>
              <p className="mt-1 text-sm text-slate-600">Structured Field Sales Executive scoring blueprint</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">₹0</p>
              <p className="mt-1 text-sm text-slate-600">Free candidate registration, skill profile & job applications</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">30 / 60 / 90</p>
              <p className="mt-1 text-sm text-slate-600">Day post-hiring feedback with employee response rights</p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-5 md:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-bold text-[#142B4A]">
                From application to 90-day onboarding
              </h2>
              <p className="mt-2 text-sm md:text-base text-slate-600">
                Every decision stays human-reviewed, explainable, and auditable.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#142B4A]/5 text-[#142B4A] flex items-center justify-center mb-4">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#142B4A]">01. Practical assessment</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Candidates complete timed multiple-choice, situational judgement, written negotiation, and communication tasks aligned to real daily work.
                </p>
              </div>
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#142B4A]">02. Transparent skill passport</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Each credential clearly distinguishes self-reported, auto-scored, and human-reviewed evidence with reassessment dates and DPDP privacy controls.
                </p>
              </div>
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center mb-4">
                  <Calendar className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#142B4A]">03. Verified hiring & Google Calendar</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Verified employers inspect matching factor explanations, shortlist candidates, sync interviews straight to Google Calendar (IST), and record joining.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Four Portals */}
        <section id="portals" className="max-w-7xl mx-auto px-5 md:px-8 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-[#142B4A]">Built for all four stakeholders</h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: ShieldCheck, title: 'Candidate', desc: 'Free skill passport, assessment centre, transparent job matching, training recommendations, and interview scheduling.' },
              { icon: Briefcase, title: 'Employer', desc: 'Business verification gate, custom matching weights, candidate evidence discovery, full hiring pipeline, and INR billing.' },
              { icon: GraduationCap, title: 'Training Partner', desc: 'Module publishing, gap-based enrolments, completion tracking, and retest readiness without modifying verified scores.' },
              { icon: ClipboardCheck, title: 'Evaluator & Admin', desc: 'Rubric grading queues, employer approvals, job moderation, DPDP requests, refund oversight, and immutable audit logs.' },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-6">
                <item.icon className="w-5 h-5 text-[#2563EB] mb-3" />
                <h3 className="text-base font-bold text-[#142B4A]">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Employer Plans */}
        <section id="pricing" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-5 md:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-[#142B4A]">Employer subscription plans (INR)</h2>
            <p className="mt-2 text-sm text-slate-600">Candidates never pay for registration or basic job applications.</p>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'Starter', price: '₹1,999', sub: 'per month · up to 5 active jobs', items: ['Verified employer listing', 'Transparent matching breakdown', 'Google Calendar interview sync'] },
                { name: 'Growth', price: '₹4,999', sub: 'per month · up to 25 active jobs', items: ['Custom role matching weights', 'Unlimited skill passport views', 'AI-assisted JD & question drafts'] },
                { name: 'Enterprise', price: 'Custom', sub: 'tailored SLA · unlimited openings', items: ['Dedicated evaluator capacity', 'Custom assessment blueprints', 'GST invoicing & procurement'] },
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

        {/* Fair Hiring & Trust */}
        <section id="trust" className="max-w-7xl mx-auto px-5 md:px-8 py-14">
          <div className="max-w-3xl">
            <h2 className="text-xl font-bold text-[#142B4A]">DPDP-aligned privacy & responsible hiring</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Candidate phone numbers, email addresses, and resume files are isolated from public discovery profiles. KaamProof never uses facial emotion detection or infers caste, religion, gender, or personality traits. All AI-assisted drafts require human approval before publication or consequential evaluation.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-5 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>KaamProof · Verified Skills. Better Hiring. Real Careers.</span>
          <span>All timestamps shown in Asia/Kolkata (IST)</span>
        </div>
      </footer>
    </div>
  );
};
