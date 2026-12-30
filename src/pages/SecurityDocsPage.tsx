import React from 'react';
import { ArrowLeft, ShieldCheck, Lock, AlertTriangle, Database, EyeOff, FileText } from 'lucide-react';

interface SecurityDocsPageProps {
  onBack: () => void;
}

const BREACH_STEPS = [
  { step: '1. Detect & Triage', timing: '0–2 hours', detail: 'Capture alerts from audit logs, fraud reports, or security incident submissions; classify severity and affected collections.' },
  { step: '2. Contain', timing: '2–6 hours', detail: 'Suspend compromised accounts, revoke shareable passport tokens, tighten affected Firestore rules, and rotate compromised keys.' },
  { step: '3. Assess Scope', timing: '6–24 hours', detail: 'Determine whether any private candidate contact records, resumes, or payment references were accessed without authorisation.' },
  { step: '4. Notify Affected Parties', timing: 'Within 72 hours (DPDP readiness)', detail: 'Inform impacted users and applicable authorities where legally required with plain-language remediation steps.' },
  { step: '5. Remediate & Verify', timing: '1–7 days', detail: 'Patch root causes, deploy updated rules/server validation, and confirm zero residual exposure.' },
  { step: '6. Post-Incident Review', timing: 'Within 14 days', detail: 'Log immutable corrective actions in audit history and update security documentation.' },
];

export const SecurityDocsPage: React.FC<SecurityDocsPageProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#142B4A] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#142B4A] cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Back to KaamProof
          </button>
          <span className="text-base font-extrabold text-[#142B4A]">Security & DPDP Documentation</span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-10 space-y-8">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-semibold text-[#0D9488]">Data Protection & Cybersecurity Architecture</p>
          <h1 className="text-3xl font-extrabold text-[#142B4A]">Security, Privacy & Breach Response Plan</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            KaamProof is architected to treat candidate, employer, and training-partner information as confidential and prepare for applicable obligations under India&apos;s Digital Personal Data Protection (DPDP) framework.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            { icon: EyeOff, title: 'Data Minimisation & No Aadhaar by Default', text: 'KaamProof does not collect Aadhaar numbers by default. Candidate phone numbers, email addresses, and resume metadata are isolated in /candidates/{uid}/private/contact — never exposed in discovery queries or public verification records.' },
            { icon: Lock, title: 'Strict Role-Based Access Rules', text: 'Cloud Firestore rules prevent self-assignment of super_admin privileges, restrict job publishing to admin-verified employers, block training partners from altering scores, and cap candidate-created passport records at Level 1–2.' },
            { icon: Database, title: 'Immutable Audit Trail & Integrity Hashing', text: 'Administrative actions are recorded in append-only audit logs (updates and deletes forbidden in security rules). Shared Skill Passports include SHA-256 hashes and instant revocation controls.' },
            { icon: ShieldCheck, title: 'Server-Side Secrets & API Protection', text: 'Gemini AI calls and payment signature checks run on Express API endpoints with Zod validation, rate limiting, and timing-safe HMAC verification. Google Calendar OAuth tokens remain strictly in browser memory.' },
          ].map((c) => (
            <div key={c.title} className="bg-white border border-slate-200 rounded-xl p-5">
              <c.icon className="w-5 h-5 text-[#2563EB] mb-2.5" />
              <h2 className="text-sm font-bold text-[#142B4A]">{c.title}</h2>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{c.text}</p>
            </div>
          ))}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-bold text-[#142B4A]">Data Breach Response Plan</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BREACH_STEPS.map((b) => (
              <div key={b.step} className="rounded-xl bg-[#F7F9FC] border border-slate-200 p-4">
                <p className="text-xs font-bold text-[#142B4A]">{b.step}</p>
                <p className="text-[11px] font-mono text-[#0D9488] mt-0.5">{b.timing}</p>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{b.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#142B4A]" />
            <h2 className="text-lg font-bold text-[#142B4A]">Retention Schedule & Production Hardening Disclosures</h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed list-disc pl-5">
            <li><strong>Active candidate records</strong>: Retained while account remains active; candidates may submit correction or deletion requests inside their portal.</li>
            <li><strong>Revoked passport links</strong>: Revocation flag takes effect immediately on exact-token verification lookups.</li>
            <li><strong>Pre-production server hardening item</strong>: Live billing settlement should run through Cloud Functions + Firebase Admin SDK triggered by verified Razorpay webhooks before commercial launch (currently using Express HMAC verification in development-mode simulation).</li>
            <li><strong>App Check & VAPT</strong>: Firebase App Check enforcement, virus scanning on uploaded resume files, and an independent third-party VAPT are recommended before full public/institutional rollout.</li>
          </ul>
        </section>
      </main>
    </div>
  );
};
