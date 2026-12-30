import React, { useCallback, useEffect, useState } from 'react';
import { collection, doc, getDocs, limit, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ClipboardCheck, Sparkles } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { computePassportHash } from '../lib/crypto';
import { AssessmentResultDoc, SkillPassportDoc, STATUS_LABELS } from '../types/kaamproof';
import { draftAssessmentFeedbackAI } from '../lib/api';
import { NavItem } from '../components/AppShell';

export const EVALUATOR_NAV: NavItem[] = [
  { id: 'queue', label: 'Review Queue', shortLabel: 'Queue', icon: ClipboardCheck },
];

interface EvaluatorPortalProps {
  userId: string;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const EvaluatorPortal: React.FC<EvaluatorPortalProps> = ({ userId, onToast }) => {
  const [results, setResults] = useState<AssessmentResultDoc[]>([]);
  const [passports, setPassports] = useState<SkillPassportDoc[]>([]);
  const [scoreMap, setScoreMap] = useState<Record<string, number>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [resSnap, passSnap] = await Promise.all([
        getDocs(query(collection(db, 'assessment_results'), limit(40))),
        getDocs(query(collection(db, 'skill_passports'), limit(40))),
      ]);
      setResults(resSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentResultDoc, 'id'>) })));
      setPassports(passSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillPassportDoc, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'evaluator_portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDraftFeedback = async (r: AssessmentResultDoc) => {
    setBusyId(r.id);
    try {
      const out = await draftAssessmentFeedbackAI({
        assessmentTitle: r.assessmentTitle || 'Assessment',
        categoryScores: r.categoryScores || {},
        writtenHighlights: r.feedback,
      });
      setFeedbackMap((m) => ({ ...m, [r.id]: out.feedback }));
      onToast('info', 'AI-assisted feedback drafted. Edit and approve before submitting.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'AI draft unavailable.');
    } finally {
      setBusyId(null);
    }
  };

  const handleFinalizeReview = async (r: AssessmentResultDoc) => {
    const newPct = Math.min(100, Math.max(0, Number(scoreMap[r.id] ?? r.percentage)));
    const newScore = Math.round((newPct / 100) * r.maxMarks);
    const feedback = (feedbackMap[r.id] ?? r.feedback ?? '').trim();
    setBusyId(r.id);
    try {
      await updateDoc(doc(db, 'assessment_results', r.id), {
        score: newScore,
        percentage: newPct,
        passed: newPct >= 60,
        verificationMethod: 'human_reviewed',
        evaluatorStatus: 'reviewed',
        evaluatorId: userId,
        feedback,
        updatedAt: serverTimestamp(),
      });

      const linkedPassport = passports.find(
        (p) => p.candidateId === r.candidateId && p.assessmentId === r.assessmentId,
      );
      if (linkedPassport) {
        const recordHash = await computePassportHash({
          passportId: linkedPassport.id,
          candidateId: linkedPassport.candidateId,
          assessmentId: linkedPassport.assessmentId,
          percentage: newPct,
          verificationMethod: 'human_reviewed',
          verificationLevel: 4,
          assessmentDate: linkedPassport.assessmentDate,
        });
        await updateDoc(doc(db, 'skill_passports', linkedPassport.id), {
          score: newScore,
          percentage: newPct,
          verificationMethod: 'human_reviewed',
          verificationLevel: 4,
          recordLabel: 'KaamProof Verified Skill Evidence',
          recordHash,
          evaluatorStatus: 'reviewed',
          evidenceSummary: feedback || linkedPassport.evidenceSummary,
          updatedAt: serverTimestamp(),
        });
      }
      onToast('success', 'Human review finalized and Skill Passport updated.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save evaluation.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">Human evaluator queue</h1>
        <p className="text-sm text-slate-600 mt-1">
          Review provisional auto-scored submissions and confirm verified scores with transparent written feedback.
        </p>
      </div>

      {results.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No assessment submissions waiting for review.
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#142B4A]">{r.candidateName} — {r.assessmentTitle}</p>
                  <p className="text-xs text-slate-500 font-mono">
                    Current: {r.percentage}% · {STATUS_LABELS[r.verificationMethod]} · Evaluator: {STATUS_LABELS[r.evaluatorStatus]}
                  </p>
                </div>
                <button
                  onClick={() => handleDraftFeedback(r)}
                  disabled={busyId === r.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" /> Draft feedback (AI)
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <label className="text-xs font-semibold text-slate-700">
                  Final score (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scoreMap[r.id] ?? r.percentage}
                    onChange={(e) => setScoreMap((m) => ({ ...m, [r.id]: Number(e.target.value) }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </label>
                <label className="sm:col-span-3 text-xs font-semibold text-slate-700">
                  Evaluator feedback (human approved)
                  <textarea
                    rows={2}
                    value={feedbackMap[r.id] ?? r.feedback ?? ''}
                    onChange={(e) => setFeedbackMap((m) => ({ ...m, [r.id]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <button
                onClick={() => handleFinalizeReview(r)}
                disabled={busyId === r.id}
                className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Approve & mark Human-reviewed
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
