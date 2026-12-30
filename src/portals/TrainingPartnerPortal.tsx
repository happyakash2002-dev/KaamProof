import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { LayoutDashboard, BookOpen, Users, BarChart3, Plus } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import {
  STATUS_LABELS,
  TRAINING_SKILL_CATEGORIES,
  TrainingEnrolmentDoc,
  TrainingModuleDoc,
  TrainingPartnerDoc,
} from '../types/kaamproof';
import { NavItem } from '../components/AppShell';

export const TRAINING_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'modules', label: 'Modules & Assignments', shortLabel: 'Modules', icon: BookOpen },
  { id: 'enrolments', label: 'Enrolments & Retests', shortLabel: 'Learners', icon: Users },
  { id: 'outcomes', label: 'Outcome Reports', shortLabel: 'Reports', icon: BarChart3 },
];

const CATEGORIES = TRAINING_SKILL_CATEGORIES;

interface TrainingPartnerPortalProps {
  userId: string;
  isSuperAdmin: boolean;
  activeTab: string;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const TrainingPartnerPortal: React.FC<TrainingPartnerPortalProps> = ({
  userId,
  isSuperAdmin,
  activeTab,
  onToast,
}) => {
  const [loading, setLoading] = useState(true);
  const [partner, setPartner] = useState<TrainingPartnerDoc | null>(null);
  const [modules, setModules] = useState<TrainingModuleDoc[]>([]);
  const [enrolments, setEnrolments] = useState<TrainingEnrolmentDoc[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    title: '',
    skillCategory: CATEGORIES[0],
    description: '',
    assignmentPrompt: '',
    durationHours: 4,
    targetScoreGap: 75,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tpSnap, modSnap, enrSnap] = await Promise.all([
        getDocs(isSuperAdmin ? query(collection(db, 'training_partners'), limit(5)) : query(collection(db, 'training_partners'), where('ownerId', '==', userId), limit(5))),
        getDocs(isSuperAdmin ? query(collection(db, 'training_modules'), limit(30)) : query(collection(db, 'training_modules'), where('ownerId', '==', userId), limit(30))),
        getDocs(query(collection(db, 'training_enrolments'), limit(40))),
      ]);
      setPartner(tpSnap.docs[0] ? { id: tpSnap.docs[0].id, ...(tpSnap.docs[0].data() as Omit<TrainingPartnerDoc, 'id'>) } : null);
      setModules(modSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainingModuleDoc, 'id'>) })));
      setEnrolments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainingEnrolmentDoc, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'training_partner_portal');
    } finally {
      setLoading(false);
    }
  }, [userId, isSuperAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner) {
      onToast('error', 'Partner profile missing. Load sample data or complete onboarding.');
      return;
    }
    try {
      await setDoc(doc(db, 'training_modules', makeSafeId('mod')), {
        partnerId: partner.id,
        ownerId: partner.ownerId,
        partnerName: partner.organisationName,
        title: form.title.trim(),
        skillCategory: form.skillCategory,
        description: form.description.trim(),
        assignmentPrompt: form.assignmentPrompt.trim(),
        durationHours: Number(form.durationHours),
        targetScoreGap: Number(form.targetScoreGap),
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setForm({ title: '', skillCategory: CATEGORIES[0], description: '', assignmentPrompt: '', durationHours: 4, targetScoreGap: 75 });
      setShowNew(false);
      onToast('success', 'Training module published.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to create module.');
    }
  };

  const handleUpdateEnrolment = async (enr: TrainingEnrolmentDoc, status: TrainingEnrolmentDoc['status'], progressPercent: number) => {
    try {
      await updateDoc(doc(db, 'training_enrolments', enr.id), {
        status,
        progressPercent,
        updatedAt: serverTimestamp(),
      });
      onToast('success', `Learner marked ${STATUS_LABELS[status]}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not update enrolment.');
    }
  };

  const chartData = CATEGORIES.map((cat) => ({
    name: cat.replace('Reporting and Discipline', 'Reporting').replace('Market Understanding', 'Market').replace('Product Knowledge', 'Product').replace('Sales Negotiation', 'Negotiation'),
    modules: modules.filter((m) => m.skillCategory === cat).length,
    learners: enrolments.filter((e) => modules.some((m) => m.id === e.moduleId && m.skillCategory === cat)).length,
  }));

  if (loading) return <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B4A]">{partner?.organisationName || 'Training Partner Portal'}</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          {partner ? `${partner.location} · Status: ${STATUS_LABELS[partner.approvalStatus]} · Verified assessment scores are read-only.` : 'No training partner organisation linked yet.'}
        </p>
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
          KaamProof training completion records reflect internal skill-gap coursework only and are strictly distinct from government-recognised or NSDC/NCVET certifications.
        </p>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat label="Published Modules" value={String(modules.length)} />
          <Stat label="Active Enrolments" value={String(enrolments.length)} />
          <Stat label="Completed" value={String(enrolments.filter((e) => e.status === 'completed').length)} />
          <Stat label="Retest Ready" value={String(enrolments.filter((e) => e.status === 'retest_recommended').length)} />
        </div>
      )}

      {(activeTab === 'overview' || activeTab === 'modules') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[#142B4A]">Courses & skill-gap modules</h2>
            <button onClick={() => setShowNew((v) => !v)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> {showNew ? 'Close' : 'Add module'}
            </button>
          </div>

          {showNew && (
            <form onSubmit={handleCreateModule} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <label className="text-xs font-semibold text-slate-700">Title
                <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Skill category
                <select value={form.skillCategory} onChange={(e) => setForm((f) => ({ ...f, skillCategory: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="sm:col-span-2 text-xs font-semibold text-slate-700">Description
                <textarea rows={2} required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="sm:col-span-2 text-xs font-semibold text-slate-700">Practical assignment prompt
                <textarea rows={2} value={form.assignmentPrompt} onChange={(e) => setForm((f) => ({ ...f, assignmentPrompt: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Duration (hours)
                <input type="number" min={1} value={form.durationHours} onChange={(e) => setForm((f) => ({ ...f, durationHours: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Target score threshold (%)
                <input type="number" min={40} max={100} value={form.targetScoreGap} onChange={(e) => setForm((f) => ({ ...f, targetScoreGap: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">Publish module</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((m) => (
              <div key={m.id} className="border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-semibold text-[#0D9488]">{m.skillCategory}</p>
                <p className="mt-1 text-sm font-bold text-[#142B4A]">{m.title}</p>
                <p className="mt-1 text-xs text-slate-600">{m.description}</p>
                <p className="mt-2 text-[11px] font-mono text-slate-500">{m.durationHours ?? 4} hrs · Target {m.targetScoreGap ?? 70}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(activeTab === 'enrolments' || activeTab === 'overview') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-[#142B4A]">Candidate enrolments & retest readiness</h2>
          {enrolments.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No candidates enrolled yet. Candidates can enrol from their Learning tab.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {enrolments.map((enr) => (
                <div key={enr.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#142B4A]">{enr.candidateName} · {enr.moduleTitle}</p>
                    <p className="text-xs text-slate-500 font-mono">{STATUS_LABELS[enr.status]} · {enr.progressPercent ?? 0}% complete</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleUpdateEnrolment(enr, 'completed', 100)} className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">Mark Complete</button>
                    <button onClick={() => handleUpdateEnrolment(enr, 'retest_recommended', 100)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] cursor-pointer">Recommend Retest</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'outcomes' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-[#142B4A] mb-4">Modules & learner volume by skill category</h2>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="modules" fill="#142B4A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="learners" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-5">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">{value}</p>
  </div>
);
