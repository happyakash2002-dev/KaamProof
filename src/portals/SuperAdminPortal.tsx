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
  addDoc,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  ClipboardCheck,
  AlertCircle,
  FileText,
  Sparkles,
  Download,
  Database,
  RotateCcw,
  BarChart3,
  MapPin,
  BookOpen,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import {
  ApplicationDoc,
  AssessmentAttemptDoc,
  AssessmentQuestionDoc,
  AuditLogDoc,
  CandidateDoc,
  ComplaintDoc,
  EmployerDoc,
  EmploymentRecordDoc,
  InterviewDoc,
  JobDoc,
  OfferDoc,
  PartnershipInquiryDoc,
  PaymentDoc,
  PerformanceFeedbackDoc,
  SkillPassportDoc,
  STATUS_LABELS,
  TrainingEnrolmentDoc,
  TrainingPartnerDoc,
  UserDoc,
  formatINR,
  formatIST,
} from '../types/kaamproof';
import { draftQuestionsAI } from '../lib/api';
import { resetSampleData, seedSampleData } from '../lib/seedData';
import { sanitizeCsvCell } from '../lib/validation';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NavItem } from '../components/AppShell';
import { InstitutionalImpactPanel } from '../components/InstitutionalImpactPanel';
import { UttarakhandPilotPanel } from '../components/UttarakhandPilotPanel';
import { DocumentationCentrePanel } from '../components/DocumentationCentrePanel';

export const ADMIN_NAV: NavItem[] = [
  { id: 'analytics', label: 'Analytics & Setup', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'impact', label: 'Impact Dashboard', shortLabel: 'Impact', icon: BarChart3 },
  { id: 'pilot', label: 'Uttarakhand Pilot', shortLabel: 'Pilot', icon: MapPin },
  { id: 'docs', label: 'Doc Centre', shortLabel: 'Docs', icon: BookOpen },
  { id: 'verifications', label: 'Verifications', shortLabel: 'Verify', icon: ShieldCheck },
  { id: 'users', label: 'Users & Jobs', shortLabel: 'Users', icon: Users },
  { id: 'assessments', label: 'Assessment Engine', shortLabel: 'Engine', icon: ClipboardCheck },
  { id: 'governance', label: 'Complaints & Billing', shortLabel: 'Billing', icon: AlertCircle },
  { id: 'audit', label: 'Audit Logs', shortLabel: 'Audit', icon: FileText },
];

interface SuperAdminPortalProps {
  adminUid: string;
  adminEmail: string;
  activeTab: string;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SuperAdminPortal: React.FC<SuperAdminPortalProps> = ({
  adminUid,
  adminEmail,
  activeTab,
  onToast,
}) => {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [employers, setEmployers] = useState<EmployerDoc[]>([]);
  const [partners, setPartners] = useState<TrainingPartnerDoc[]>([]);
  const [jobs, setJobs] = useState<JobDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [complaints, setComplaints] = useState<ComplaintDoc[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDoc[]>([]);
  const [questions, setQuestions] = useState<AssessmentQuestionDoc[]>([]);
  const [candidates, setCandidates] = useState<CandidateDoc[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttemptDoc[]>([]);
  const [passports, setPassports] = useState<SkillPassportDoc[]>([]);
  const [enrolments, setEnrolments] = useState<TrainingEnrolmentDoc[]>([]);
  const [applications, setApplications] = useState<ApplicationDoc[]>([]);
  const [interviews, setInterviews] = useState<InterviewDoc[]>([]);
  const [offers, setOffers] = useState<OfferDoc[]>([]);
  const [employments, setEmployments] = useState<EmploymentRecordDoc[]>([]);
  const [feedbacks, setFeedbacks] = useState<PerformanceFeedbackDoc[]>([]);
  const [inquiries, setInquiries] = useState<PartnershipInquiryDoc[]>([]);

  const [aiDrafts, setAiDrafts] = useState<Array<{ type: 'mcq' | 'situational' | 'written'; prompt: string; options?: string[]; correctIndex?: number; rubric: string; maxMarks: number }>>([]);
  const [draftCategory, setDraftCategory] = useState('Sales Negotiation');
  const [aiBusy, setAiBusy] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        uSnap, eSnap, pSnap, jSnap, paySnap, cSnap, aSnap, qSnap,
        candSnap, attSnap, passSnap, enrSnap, appSnap, intSnap, offSnap, empRecSnap, fbSnap, inqSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'employers'), limit(60))),
        getDocs(query(collection(db, 'training_partners'), limit(40))),
        getDocs(query(collection(db, 'jobs'), limit(60))),
        getDocs(query(collection(db, 'payments'), limit(60))),
        getDocs(query(collection(db, 'complaints'), limit(60))),
        getDocs(query(collection(db, 'audit_logs'), limit(80))),
        getDocs(query(collection(db, 'assessment_questions'), limit(60))),
        getDocs(query(collection(db, 'candidates'), limit(100))),
        getDocs(query(collection(db, 'assessment_attempts'), limit(100))),
        getDocs(query(collection(db, 'skill_passports'), limit(100))),
        getDocs(query(collection(db, 'training_enrolments'), limit(100))),
        getDocs(query(collection(db, 'applications'), limit(100))),
        getDocs(query(collection(db, 'interviews'), limit(100))),
        getDocs(query(collection(db, 'offers'), limit(100))),
        getDocs(query(collection(db, 'employment_records'), limit(100))),
        getDocs(query(collection(db, 'performance_feedback'), limit(100))),
        getDocs(query(collection(db, 'partnership_inquiries'), limit(60))),
      ]);
      setUsers(uSnap.docs.map((d) => d.data() as UserDoc));
      setEmployers(eSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EmployerDoc, 'id'>) })));
      setPartners(pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainingPartnerDoc, 'id'>) })));
      setJobs(jSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobDoc, 'id'>) })));
      setPayments(paySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentDoc, 'id'>) })));
      setComplaints(cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ComplaintDoc, 'id'>) })));
      const logs = aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogDoc, 'id'>) }));
      logs.sort((a, b) => {
        const at = a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt ? Number((a.createdAt as { seconds: number }).seconds) : 0;
        const bt = b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt ? Number((b.createdAt as { seconds: number }).seconds) : 0;
        return bt - at;
      });
      setAuditLogs(logs);
      setQuestions(qSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentQuestionDoc, 'id'>) })));
      setCandidates(candSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CandidateDoc, 'id'>) })));
      setAttempts(attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentAttemptDoc, 'id'>) })));
      setPassports(passSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillPassportDoc, 'id'>) })));
      setEnrolments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainingEnrolmentDoc, 'id'>) })));
      setApplications(appSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationDoc, 'id'>) })));
      setInterviews(intSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InterviewDoc, 'id'>) })));
      setOffers(offSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OfferDoc, 'id'>) })));
      setEmployments(empRecSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EmploymentRecordDoc, 'id'>) })));
      setFeedbacks(fbSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PerformanceFeedbackDoc, 'id'>) })));
      setInquiries(inqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PartnershipInquiryDoc, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'super_admin_portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const writeAudit = async (action: string, targetType: string, targetId: string, summary: string) => {
    await addDoc(collection(db, 'audit_logs'), {
      actorId: adminUid,
      actorEmail: adminEmail,
      action,
      targetType,
      targetId,
      summary,
      createdAt: serverTimestamp(),
    });
  };

  const handleVerifyEmployer = async (emp: EmployerDoc, status: EmployerDoc['verificationStatus']) => {
    try {
      await updateDoc(doc(db, 'employers', emp.id), {
        verificationStatus: status,
        updatedAt: serverTimestamp(),
      });
      await writeAudit('EMPLOYER_VERIFICATION', 'employer', emp.id, `${emp.brandName} set to ${status}`);
      onToast('success', `${emp.brandName} marked ${STATUS_LABELS[status]}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleApprovePartner = async (tp: TrainingPartnerDoc, status: TrainingPartnerDoc['approvalStatus']) => {
    try {
      await updateDoc(doc(db, 'training_partners', tp.id), {
        approvalStatus: status,
        updatedAt: serverTimestamp(),
      });
      await writeAudit('PARTNER_APPROVAL', 'training_partner', tp.id, `${tp.organisationName} set to ${status}`);
      onToast('success', `${tp.organisationName} marked ${STATUS_LABELS[status]}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleJobStatus = async (job: JobDoc, status: JobDoc['status']) => {
    try {
      await updateDoc(doc(db, 'jobs', job.id), { status, updatedAt: serverTimestamp() });
      await writeAudit('JOB_MODERATION', 'job', job.id, `${job.title} set to ${status}`);
      onToast('success', `${job.title} updated to ${STATUS_LABELS[status]}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleResolveComplaint = async (c: ComplaintDoc) => {
    try {
      await updateDoc(doc(db, 'complaints', c.id), {
        status: 'resolved',
        resolution: 'Reviewed and resolved by Super Admin.',
        updatedAt: serverTimestamp(),
      });
      await writeAudit('RESOLVE_COMPLAINT', 'complaint', c.id, `Resolved ${c.category}: ${c.subject}`);
      onToast('success', 'Request marked resolved.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleRefundPayment = async (p: PaymentDoc) => {
    try {
      await updateDoc(doc(db, 'payments', p.id), {
        status: 'refunded',
        updatedAt: serverTimestamp(),
      });
      await writeAudit('REFUND_PAYMENT', 'payment', p.id, `Refunded invoice ${p.invoiceNumber || p.orderId} (${formatINR(p.amountInr)})`);
      onToast('success', 'Payment marked refunded.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Refund update failed.');
    }
  };

  const handleDraftQuestions = async () => {
    setAiBusy(true);
    try {
      const out = await draftQuestionsAI({
        jobRole: 'Field Sales Executive',
        category: draftCategory,
        count: 3,
      });
      setAiDrafts(out.questions);
      onToast('info', 'AI drafted 3 questions. Review and click Approve & Publish on each.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'AI question drafting failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleApproveDraft = async (idx: number) => {
    const q = aiDrafts[idx];
    if (!q) return;
    try {
      const qId = makeSafeId('q_ai');
      await setDoc(doc(db, 'assessment_questions', qId), {
        assessmentId: 'assess_field_sales_exec',
        category: draftCategory,
        type: q.type,
        prompt: q.prompt,
        ...(q.options ? { options: q.options } : {}),
        ...(typeof q.correctIndex === 'number' ? { correctIndex: q.correctIndex } : {}),
        rubric: q.rubric,
        maxMarks: q.maxMarks || 10,
        approved: true,
        aiDrafted: true,
        createdAt: serverTimestamp(),
      });
      await writeAudit('APPROVE_AI_QUESTION', 'assessment_question', qId, `Approved AI-drafted question for ${draftCategory}`);
      setAiDrafts((prev) => prev.filter((_, i) => i !== idx));
      onToast('success', 'Question approved and published to Field Sales assessment.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not publish question.');
    }
  };

  const handleSeed = async () => {
    setBusyAction(true);
    try {
      await seedSampleData(adminUid, adminEmail);
      onToast('success', 'Loaded realistic Indian sample data across KaamProof!');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleReset = async () => {
    setBusyAction(true);
    try {
      const count = await resetSampleData(adminUid, adminEmail);
      setResetConfirm(false);
      onToast('success', `Removed ${count} sample records.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleExportAuditCsv = () => {
    const headers = ['Timestamp IST', 'Actor', 'Action', 'Target Type', 'Target ID', 'Summary'];
    const rows = auditLogs.map((l) => [
      formatIST(l.createdAt),
      l.actorEmail || l.actorId,
      l.action,
      l.targetType,
      l.targetId,
      l.summary,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kaamproof_audit_logs.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const platformChart = [
    { name: 'Users', count: users.length },
    { name: 'Employers', count: employers.length },
    { name: 'Partners', count: partners.length },
    { name: 'Jobs', count: jobs.length },
    { name: 'Payments', count: payments.length },
    { name: 'Requests', count: complaints.length },
  ];

  if (loading) return <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      {activeTab === 'analytics' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Super Admin Console</h1>
              <p className="text-sm text-slate-600">Governance, verifications, assessment oversight, billing, and immutable audit trail.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleSeed} disabled={busyAction} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer disabled:opacity-60">
                <Database className="w-3.5 h-3.5" /> Load Sample Data
              </button>
              <button onClick={() => setResetConfirm(true)} disabled={busyAction} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> Reset Sample Data
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Tile label="Registered Users" value={String(users.length)} />
            <Tile label="Verified Employers" value={String(employers.filter((e) => e.verificationStatus === 'verified').length)} />
            <Tile label="Published Vacancies" value={String(jobs.filter((j) => j.status === 'published').length)} />
            <Tile label="Verified Revenue" value={formatINR(payments.filter((p) => p.status === 'verified').reduce((s, p) => s + p.amountInr, 0))} />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-4">Platform records overview</h2>
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#142B4A" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {activeTab === 'impact' && (
        <InstitutionalImpactPanel
          candidates={candidates}
          attempts={attempts}
          passports={passports}
          enrolments={enrolments}
          partners={partners}
          employers={employers}
          jobs={jobs}
          applications={applications}
          interviews={interviews}
          offers={offers}
          employments={employments}
          feedbacks={feedbacks}
        />
      )}

      {activeTab === 'pilot' && (
        <UttarakhandPilotPanel
          candidates={candidates}
          employers={employers}
          partners={partners}
          interviews={interviews}
          employments={employments}
          onToast={onToast}
        />
      )}

      {activeTab === 'docs' && (
        <DocumentationCentrePanel adminEmail={adminEmail} onToast={onToast} />
      )}

      {activeTab === 'verifications' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Employer verification queue</h2>
            {employers.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No employers registered yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {employers.map((emp) => (
                  <div key={emp.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A]">{emp.brandName} · <span className="font-normal text-slate-600">{emp.legalName}</span></p>
                      <p className="text-xs text-slate-500 font-mono">{emp.registeredLocation} · GST: {emp.gstNumber || 'N/A'} · Status: {STATUS_LABELS[emp.verificationStatus]}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleVerifyEmployer(emp, 'verified')} className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">Verify</button>
                      <button onClick={() => handleVerifyEmployer(emp, 'rejected')} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold cursor-pointer">Reject</button>
                      <button onClick={() => handleVerifyEmployer(emp, 'suspended')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer">Suspend</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Training partner approvals</h2>
            {partners.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No training partners registered yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {partners.map((tp) => (
                  <div key={tp.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A]">{tp.organisationName}</p>
                      <p className="text-xs text-slate-500">{tp.location} · Status: {STATUS_LABELS[tp.approvalStatus]}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleApprovePartner(tp, 'approved')} className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">Approve</button>
                      <button onClick={() => handleApprovePartner(tp, 'suspended')} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold cursor-pointer">Suspend</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
            <h2 className="text-base font-bold text-[#142B4A] mb-3">Registered users</h2>
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Name</th>
                  <th className="py-2 pr-4 font-semibold">Email</th>
                  <th className="py-2 pr-4 font-semibold">Role</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-2.5 pr-4 font-semibold text-[#142B4A]">{u.displayName}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">{u.email}</td>
                    <td className="py-2.5 pr-4 text-xs font-mono">{u.role}</td>
                    <td className="py-2.5 text-xs text-[#0D9488]">{u.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-3">Job moderation</h2>
            <div className="divide-y divide-slate-100">
              {jobs.map((j) => (
                <div key={j.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#142B4A]">{j.title} · {j.employerBrandName}</p>
                    <p className="text-xs text-slate-500">{j.location} · {STATUS_LABELS[j.status]}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleJobStatus(j, 'published')} className="px-3 py-1 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">Publish</button>
                    <button onClick={() => handleJobStatus(j, 'paused')} className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Pause</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'assessments' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#142B4A]">AI-assisted question drafting</h2>
                <p className="text-xs text-slate-500">Drafted questions require explicit human approval before appearing in candidate assessments.</p>
              </div>
              <div className="flex gap-2">
                <select value={draftCategory} onChange={(e) => setDraftCategory(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white">
                  <option>Product Knowledge</option>
                  <option>Communication</option>
                  <option>Sales Negotiation</option>
                  <option>Market Understanding</option>
                  <option>Reporting and Discipline</option>
                </select>
                <button onClick={handleDraftQuestions} disabled={aiBusy} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer disabled:opacity-60">
                  <Sparkles className="w-3.5 h-3.5" /> {aiBusy ? 'Drafting...' : 'Draft 3 questions'}
                </button>
              </div>
            </div>

            {aiDrafts.map((q, idx) => (
              <div key={idx} className="border border-blue-200 bg-blue-50/40 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-[#2563EB]">AI-assisted draft · {q.type.toUpperCase()} · {q.maxMarks} marks</p>
                <p className="text-sm font-semibold text-[#142B4A]">{q.prompt}</p>
                {q.options && <p className="text-xs text-slate-600">Options: {q.options.join(' | ')}</p>}
                <p className="text-xs text-slate-500">Rubric: {q.rubric}</p>
                <button onClick={() => handleApproveDraft(idx)} className="px-3.5 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">
                  Approve & Publish
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-3">Published question bank ({questions.length})</h2>
            <div className="divide-y divide-slate-100">
              {questions.map((q) => (
                <div key={q.id} className="py-3 text-sm">
                  <p className="text-xs text-[#0D9488] font-semibold">{q.category} · {q.type.toUpperCase()} · {q.maxMarks} marks {q.aiDrafted ? '· AI-drafted (Human approved)' : ''}</p>
                  <p className="mt-1 text-[#142B4A]">{q.prompt}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'governance' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-3">Complaints & DPDP requests</h2>
            {complaints.length === 0 ? (
              <p className="text-sm text-slate-500">No open complaints or deletion requests.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#142B4A]">{c.subject} · {c.status}</p>
                      <p className="text-xs text-slate-600">{c.description}</p>
                    </div>
                    {c.status !== 'resolved' && (
                      <button onClick={() => handleResolveComplaint(c)} className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-3">Payment records & refund oversight</h2>
            {payments.length === 0 ? (
              <p className="text-sm text-slate-500">No payments logged yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#142B4A]">{p.invoiceNumber || p.orderId} · {formatINR(p.amountInr)}</p>
                      <p className="text-xs text-slate-500">{p.mode} · Status: {p.status}</p>
                    </div>
                    {p.status !== 'refunded' && (
                      <button onClick={() => handleRefundPayment(p)} className="px-3 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-semibold cursor-pointer">
                        Issue Refund
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-3">Institutional partnership inquiries ({inquiries.length})</h2>
            {inquiries.length === 0 ? (
              <p className="text-sm text-slate-500">No partnership inquiries submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="py-3 text-sm space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#142B4A]">{inq.organisation} · <span className="font-normal text-slate-600">{inq.contactName}</span></p>
                      <span className="text-xs font-mono text-[#0D9488]">{inq.category} · {inq.status}</span>
                    </div>
                    <p className="text-xs text-slate-500">{inq.email}{inq.phone ? ` · ${inq.phone}` : ''} · {inq.state || 'India'}</p>
                    <p className="text-xs text-slate-700">{inq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#142B4A]">Immutable audit logs</h2>
            <button onClick={handleExportAuditCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Timestamp (IST)</th>
                  <th className="py-2 pr-4 font-semibold">Action</th>
                  <th className="py-2 pr-4 font-semibold">Actor</th>
                  <th className="py-2 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs whitespace-nowrap">{formatIST(l.createdAt)}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-[#142B4A]">{l.action}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">{l.actorEmail || l.actorId}</td>
                    <td className="py-2.5 text-xs text-slate-700">{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetConfirm}
        title="Reset sample data?"
        description="This removes records marked as sample Indian demo data while preserving your own account and audit logs."
        confirmLabel="Reset Sample Data"
        variant="danger"
        busy={busyAction}
        onConfirm={handleReset}
        onCancel={() => setResetConfirm(false)}
      />
    </div>
  );
};

const Tile: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-5">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">{value}</p>
  </div>
);
