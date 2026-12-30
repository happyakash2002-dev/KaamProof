import React, { useState } from 'react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft,
  ShieldCheck,
  Building2,
  ClipboardCheck,
  MapPin,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  Send,
  Scale,
} from 'lucide-react';
import { db, makeSafeId } from '../lib/firebase';
import { INDIAN_STATES, UTTARAKHAND_PILOT_CONFIG } from '../types/kaamproof';

interface GovernmentPartnershipPageProps {
  onBack: () => void;
  onOpenSecurity: () => void;
  onOpenVerify: () => void;
  onSignIn: () => void;
}

const ALIGNMENT_AREAS = [
  {
    title: '1. Skill Assessment',
    desc: 'Practical role-specific tasks (MCQ, situational judgement, written negotiation, communication) designed around real frontline workplace scenarios.',
  },
  {
    title: '2. Skill Evidence',
    desc: 'Tamper-evident Skill Passports backed by SHA-256 record hashes, human evaluator rubrics, and revocable QR verification links.',
  },
  {
    title: '3. Employment Linkage',
    desc: 'Connects verified competencies directly to vacancies from admin-verified employers with transparent, explainable matching weights.',
  },
  {
    title: '4. Industry Partnerships',
    desc: 'Employers define required competencies, review practical evidence, and verify joining outcomes — reducing CV guesswork.',
  },
  {
    title: '5. Training Provider Coordination',
    desc: 'Approved training partners deliver targeted remediation modules mapped directly to identified assessment skill gaps.',
  },
  {
    title: '6. Employer Demand Mapping',
    desc: 'Aggregated competency demand signals show which skills employers actually prioritise across roles and districts.',
  },
  {
    title: '7. Placement Tracking',
    desc: 'Strictly distinguishes self-reported employment, employer-confirmed joining, and independently verified placements.',
  },
  {
    title: '8. Retention Measurement',
    desc: 'Structured 30/60/90-day post-placement reviews capture real workplace continuity with employee correction rights.',
  },
  {
    title: '9. Regional Skill Gap Analysis',
    desc: 'Configurable district- and state-level breakdowns starting with the proposed Uttarakhand pilot hubs.',
  },
];

const PROPOSED_COLLABORATIONS = [
  'NSDC partnership exploration (non-affiliated discussion stage)',
  'Skill India Digital Hub interoperability exploration (subject to formal authorisation)',
  'Sector Skill Council rubric alignment for frontline sales and customer service',
  'Training provider coordination for gap-based retraining',
  'Industry-led practical assessment development',
  'Employer recruitment partnerships with business verification',
  'Anonymised, aggregated employment outcome reporting',
];

export const GovernmentPartnershipPage: React.FC<GovernmentPartnershipPageProps> = ({
  onBack,
  onOpenSecurity,
  onOpenVerify,
  onSignIn,
}) => {
  const [form, setForm] = useState({
    organisation: '',
    contactName: '',
    email: '',
    phone: '',
    state: 'Uttarakhand',
    category: 'government_institution' as const,
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await setDoc(doc(db, 'partnership_inquiries', makeSafeId('inq')), {
        organisation: form.organisation.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        state: form.state,
        category: form.category,
        message: form.message.trim(),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setForm({
        organisation: '',
        contactName: '',
        email: '',
        phone: '',
        state: 'Uttarakhand',
        category: 'government_institution',
        message: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#142B4A] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#142B4A] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" /> Home
            </button>
            <span className="text-slate-300">|</span>
            <span className="text-base font-extrabold tracking-tight text-[#142B4A] truncate">KaamProof</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenVerify}
              className="hidden sm:inline-flex px-3 py-2 text-xs font-semibold text-[#142B4A] hover:text-[#2563EB] cursor-pointer whitespace-nowrap"
            >
              Verify Passport
            </button>
            <button
              onClick={onOpenSecurity}
              className="hidden sm:inline-flex px-3 py-2 text-xs font-semibold text-[#142B4A] hover:text-[#2563EB] cursor-pointer whitespace-nowrap"
            >
              Security & DPDP
            </button>
            <button
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-[#142B4A] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer whitespace-nowrap"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-5 md:px-8 py-10 space-y-12">
        {/* Mandatory Independent Platform Disclaimer */}
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 md:p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-950 leading-relaxed">
            <p className="font-bold">Independent Private-Sector Platform Disclaimer</p>
            <p className="mt-1">
              KaamProof is an independent platform. Any government collaboration, affiliation, recognition, integration or certification will be displayed only after formal approval from the relevant authority. No official government logos or endorsements are displayed on this platform.
            </p>
          </div>
        </div>

        {/* Title Hero */}
        <section className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold tracking-wide text-[#0D9488]">
            Institutional Collaboration Proposal · /government-partnership
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#142B4A] leading-tight">
            Supporting India&apos;s Skill Development and Employment Ecosystem
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            KaamProof is an independent technology platform seeking institutional collaboration to strengthen the connection between practical skills, industry requirements and employment opportunities.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Our workflow links <strong>Candidates → Training Providers → Assessment Professionals → Employers → Recruitment → Employment</strong> — focusing on verifiable capability and post-placement retention rather than raw registration counts.
          </p>
        </section>

        {/* Proposed Areas of Collaboration */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <div className="flex items-center gap-2.5 mb-5">
            <Scale className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-xl font-bold text-[#142B4A]">Proposed areas of collaboration</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {PROPOSED_COLLABORATIONS.map((item) => (
              <div key={item} className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F7F9FC] border border-slate-100">
                <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700">{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 9 Skill India Alignment Areas */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-[#142B4A]">Nine ecosystem alignment areas</h2>
            <p className="text-sm text-slate-600 mt-1">
              Designed to complement existing Indian skilling infrastructure without claiming statutory authority or duplicating national registries.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {ALIGNMENT_AREAS.map((area) => (
              <div key={area.title} className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-sm font-bold text-[#142B4A]">{area.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{area.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Proposed Uttarakhand Pilot Summary */}
        <section className="bg-[#142B4A] text-white rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-teal-300">Proposed State Pilot · Planning Targets Only</p>
              <h2 className="mt-1 text-2xl font-bold">{UTTARAKHAND_PILOT_CONFIG.name}</h2>
              <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                {UTTARAKHAND_PILOT_CONFIG.disclaimer}
              </p>
            </div>
            <span className="px-3 py-1 rounded-md border border-teal-300/40 bg-teal-400/10 text-xs font-semibold text-teal-200 whitespace-nowrap">
              {UTTARAKHAND_PILOT_CONFIG.durationMonths}-Month Proposed Duration
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Target Candidates', value: UTTARAKHAND_PILOT_CONFIG.targets.candidates },
              { label: 'Target Employers', value: UTTARAKHAND_PILOT_CONFIG.targets.employers },
              { label: 'Target Roles', value: '3–5' },
              { label: 'Training Partners', value: '3–5' },
              { label: 'Interview Slots', value: UTTARAKHAND_PILOT_CONFIG.targets.interviews },
              { label: 'Target Placements', value: UTTARAKHAND_PILOT_CONFIG.targets.placements },
            ].map((t) => (
              <div key={t.label} className="rounded-xl bg-white/10 border border-white/10 p-3.5">
                <p className="text-xl font-extrabold font-mono tabular-nums">{t.value}</p>
                <p className="text-[11px] text-slate-300 mt-0.5">{t.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-white/15">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-teal-200">Initial Geographic Focus</p>
                <p className="text-sm text-white mt-1">{UTTARAKHAND_PILOT_CONFIG.districts.join(' · ')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ClipboardCheck className="w-5 h-5 text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-teal-200">Proposed Initial Job Roles</p>
                <p className="text-sm text-white mt-1">{UTTARAKHAND_PILOT_CONFIG.roles.join(' · ')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Safeguards Row */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <ShieldCheck className="w-5 h-5 text-[#0D9488] mb-2" />
            <h3 className="text-sm font-bold text-[#142B4A]">No Misrepresented Credentials</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Internal verification levels (L1–L5) are clearly labelled as KaamProof records and never presented as NSDC certificates, NCVET qualifications, or national framework levels.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <BarChart3 className="w-5 h-5 text-[#2563EB] mb-2" />
            <h3 className="text-sm font-bold text-[#142B4A]">Honest Outcome Reporting</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Registrations are never counted as placements. Institutional reports export anonymised aggregates in PDF and CSV with explicit definitions and IST timestamps.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Building2 className="w-5 h-5 text-[#142B4A] mb-2" />
            <h3 className="text-sm font-bold text-[#142B4A]">DPDP Privacy Readiness</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Aadhaar numbers are not collected by default. Candidate contact details and resumes stay isolated from public discovery and passport verification endpoints.
            </p>
          </div>
        </section>

        {/* Institutional Partnership Inquiry Form */}
        <section id="partner-inquiry" className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h2 className="text-xl font-bold text-[#142B4A]">Explore an institutional collaboration</h2>
          <p className="text-sm text-slate-600 mt-1">
            Submit an inquiry for NSDC/MSDE exploratory discussions, Sector Skill Council alignment, Uttarakhand pilot participation, or employer partnerships. Inquiries are visible only to authorised KaamProof administrators.
          </p>

          {submitted ? (
            <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-5 text-sm text-teal-900 space-y-2">
              <p className="font-bold">Inquiry recorded</p>
              <p>Thank you. Your collaboration inquiry has been securely saved for review by our team.</p>
              <button
                onClick={() => setSubmitted(false)}
                className="text-xs font-semibold text-[#0D9488] underline cursor-pointer"
              >
                Submit another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="text-xs font-semibold text-slate-700">
                Organisation / Institution Name *
                <input
                  required
                  maxLength={160}
                  value={form.organisation}
                  onChange={(e) => setForm((f) => ({ ...f, organisation: e.target.value }))}
                  placeholder="e.g. Uttarakhand Industry Association"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Contact Person *
                <input
                  required
                  maxLength={120}
                  value={form.contactName}
                  onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Official Email *
                <input
                  required
                  type="email"
                  maxLength={160}
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Phone (optional)
                <input
                  maxLength={24}
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 ..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                State / Region
                <select
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Collaboration Category
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as typeof form.category }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
                >
                  <option value="government_institution">Government / Public Institution Inquiry</option>
                  <option value="sector_skill_council">Sector Skill Council Alignment</option>
                  <option value="pilot_inquiry">Uttarakhand Pilot Participation</option>
                  <option value="training_partner">Training Provider Coordination</option>
                  <option value="employer">Employer Recruitment Partnership</option>
                  <option value="general">General Partnership</option>
                </select>
              </label>
              <label className="md:col-span-2 text-xs font-semibold text-slate-700">
                Message / Collaboration Scope *
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Share how you would like to evaluate or collaborate with KaamProof..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                />
              </label>
              {error && (
                <div className="md:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </div>
              )}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#142B4A] text-white text-sm font-semibold hover:bg-[#1E3A5F] cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Submit Collaboration Inquiry'}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-5 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>KaamProof · Independent Private-Sector Skill Verification Platform</span>
          <span>All timestamps in Asia/Kolkata (IST)</span>
        </div>
      </footer>
    </div>
  );
};
