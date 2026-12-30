import React, { useCallback, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, ShieldCheck, ShieldAlert, Search, Ban, CheckCircle2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { PublicVerificationDoc, STATUS_LABELS, getVerificationLevelInfo } from '../types/kaamproof';

interface VerifyPassportPageProps {
  initialToken?: string;
  onBack: () => void;
}

export const VerifyPassportPage: React.FC<VerifyPassportPageProps> = ({ initialToken = '', onBack }) => {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState<PublicVerificationDoc | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookupToken = useCallback(async (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    setLoading(true);
    setRecord(null);
    setNotFound(false);
    setError(null);
    try {
      const snap = await getDoc(doc(db, 'public_verifications', clean));
      if (!snap.exists()) {
        setNotFound(true);
      } else {
        setRecord(snap.data() as PublicVerificationDoc);
      }
    } catch {
      setError('Unable to verify this record right now. Confirm the token format contains only letters, numbers, underscores, or hyphens.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialToken) {
      lookupToken(initialToken);
    }
  }, [initialToken, lookupToken]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupToken(tokenInput);
  };

  const levelInfo = record ? getVerificationLevelInfo(record.verificationLevel) : null;

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#142B4A] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#142B4A] cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Back to KaamProof
          </button>
          <span className="text-base font-extrabold text-[#142B4A]">Record Verification</span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 py-10 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0D9488]">Privacy-Controlled Assessment Record Verification</p>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#142B4A]">Verify a KaamProof Skill Passport</h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            Enter a shareable verification token (or scan the candidate&apos;s QR code) to confirm whether a KaamProof assessment record exists, check its integrity hash, and see if access has been revoked. Phone numbers, email addresses, resumes, and private responses are never exposed here.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste verification token (e.g. kpv_...)"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !tokenInput.trim()}
            className="px-5 py-2.5 rounded-lg bg-[#142B4A] text-white text-sm font-semibold hover:bg-[#1E3A5F] cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? 'Checking...' : 'Verify Record'}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {notFound && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Record not found</p>
              <p className="mt-1">No active verification record matches that token. The link may be mistyped, unshared, or removed by the candidate.</p>
            </div>
          </div>
        )}

        {record && levelInfo && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3">
                {record.revoked ? (
                  <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                    <Ban className="w-5 h-5" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-teal-100 text-[#0D9488] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-slate-500">{record.recordLabel || 'KaamProof Assessment Record'}</p>
                  <h2 className="text-xl font-bold text-[#142B4A]">{record.assessmentName}</h2>
                  <p className="text-sm text-slate-600">
                    Holder: <strong>{record.candidateDisplayLabel || 'Verified Candidate'}</strong> · {record.skillCategory}
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-md border text-xs font-bold whitespace-nowrap ${
                  record.revoked ? 'bg-red-50 border-red-200 text-red-800' : 'bg-teal-50 border-teal-200 text-[#0D9488]'
                }`}
              >
                {record.revoked ? 'Access Revoked by Candidate' : 'Record Exists · Active'}
              </span>
            </div>

            {record.revoked ? (
              <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-900">
                The candidate revoked public sharing access to this Skill Passport{record.revokedAt ? ` on ${record.revokedAt}` : ''}. Detailed score fields are withheld to protect privacy.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-[#F7F9FC] border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Overall Score</p>
                    <p className="mt-1 text-2xl font-extrabold font-mono text-[#142B4A] tabular-nums">{record.percentage}%</p>
                  </div>
                  <div className="rounded-xl bg-[#F7F9FC] border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Verification Method</p>
                    <p className="mt-1 text-sm font-bold text-[#142B4A]">{STATUS_LABELS[record.verificationMethod] || record.verificationMethod}</p>
                    <p className="text-xs text-slate-500 mt-0.5">Evaluator: {STATUS_LABELS[record.evaluatorStatus] || record.evaluatorStatus}</p>
                  </div>
                  <div className="rounded-xl bg-[#F7F9FC] border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Internal Level</p>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded border text-xs font-semibold ${levelInfo.colorClass}`}>
                      {levelInfo.shortLabel}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
                  <div>
                    <p className="font-semibold text-[#142B4A]">Issuer</p>
                    <p className="mt-0.5">{record.issuer}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#142B4A]">Assessment / Reassessment Date</p>
                    <p className="mt-0.5 font-mono">{record.assessmentDate || '—'} · Reassess by {record.expiryDate || '—'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="font-semibold text-[#142B4A]">SHA-256 Record Integrity Hash</p>
                    <p className="mt-0.5 font-mono break-all text-[11px] bg-slate-100 rounded p-2 border border-slate-200">{record.recordHash}</p>
                  </div>
                </div>
              </>
            )}

            <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-3.5 text-xs text-slate-600 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <p>
                <strong>Notice:</strong> This is an independent KaamProof assessment record reflecting task-level readiness. It is <strong>not</strong> an NSDC certificate, NCVET qualification, or government-issued statutory credential.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
