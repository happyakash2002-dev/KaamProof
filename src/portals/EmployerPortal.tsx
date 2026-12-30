import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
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
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Calendar,
  CreditCard,
  Award,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import {
  APPLICATION_PIPELINE,
  ApplicationDoc,
  ApplicationStatus,
  CandidateDoc,
  DEFAULT_MATCHING_WEIGHTS,
  EMPLOYER_PLANS,
  EmployerDoc,
  EmploymentRecordDoc,
  INDIAN_CITIES,
  INDIAN_STATES,
  InterviewDoc,
  JobDoc,
  MatchingWeights,
  OfferDoc,
  PaymentDoc,
  PerformanceFeedbackDoc,
  SkillPassportDoc,
  STATUS_LABELS,
  SubscriptionDoc,
  formatDateShort,
  formatINR,
  formatIST,
} from '../types/kaamproof';
import { computeCandidateJobMatch } from '../lib/matching';
import {
  createPaymentOrder,
  draftJobDescriptionAI,
  explainCompatibilityAI,
  getPaymentConfig,
  verifyPaymentServer,
} from '../lib/api';
import { CalendarAuthError, createInterviewEvent } from '../lib/calendar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NavItem } from '../components/AppShell';

export const EMPLOYER_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'jobs', label: 'Job Management', shortLabel: 'Jobs', icon: Briefcase },
  { id: 'pipeline', label: 'Candidates & Pipeline', shortLabel: 'Talent', icon: Users },
  { id: 'interviews', label: 'Interviews & Reviews', shortLabel: 'Schedule', icon: Calendar },
  { id: 'billing', label: 'Plans & Billing', shortLabel: 'Billing', icon: CreditCard },
];

interface EmployerPortalProps {
  userId: string;
  userEmail: string;
  isSuperAdmin: boolean;
  activeTab: string;
  onSelectTab: (id: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  onReconnectCalendar: () => void;
}

export const EmployerPortal: React.FC<EmployerPortalProps> = ({
  userId,
  userEmail,
  isSuperAdmin,
  activeTab,
  onSelectTab,
  onToast,
  onReconnectCalendar,
}) => {
  const [loading, setLoading] = useState(true);
  const [employer, setEmployer] = useState<EmployerDoc | null>(null);
  const [jobs, setJobs] = useState<JobDoc[]>([]);
  const [candidates, setCandidates] = useState<CandidateDoc[]>([]);
  const [passports, setPassports] = useState<SkillPassportDoc[]>([]);
  const [applications, setApplications] = useState<ApplicationDoc[]>([]);
  const [interviews, setInterviews] = useState<InterviewDoc[]>([]);
  const [offers, setOffers] = useState<OfferDoc[]>([]);
  const [employments, setEmployments] = useState<EmploymentRecordDoc[]>([]);
  const [feedbacks, setFeedbacks] = useState<PerformanceFeedbackDoc[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionDoc | null>(null);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [paymentMode, setPaymentMode] = useState<'razorpay_test' | 'development_simulation'>('development_simulation');

  // Job creation form
  const [showJobForm, setShowJobForm] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: 'Field Sales Executive',
    department: 'General Trade',
    industry: 'FMCG & Retail Distribution',
    description: '',
    requiredEducation: 'Graduate',
    minExperienceYears: 1,
    location: 'Pune',
    state: 'Maharashtra',
    salaryMin: 22000,
    salaryMax: 32000,
    employmentType: 'full_time' as JobDoc['employmentType'],
    requiredSkillsText: 'Field Sales, Sales Negotiation, Product Knowledge, Communication',
    minAssessmentScore: 60,
    openings: 3,
    deadline: '2027-03-31',
    weights: { ...DEFAULT_MATCHING_WEIGHTS } as MatchingWeights,
    aiAssisted: false,
    humanApproved: false,
  });
  const [aiBusy, setAiBusy] = useState(false);

  // Discovery filters
  const [minScoreFilter, setMinScoreFilter] = useState(0);
  const [cityFilter, setCityFilter] = useState('All');
  const [aiMatchNote, setAiMatchNote] = useState<Record<string, string>>({});

  // Interview & Offer modals
  const [interviewModalApp, setInterviewModalApp] = useState<ApplicationDoc | null>(null);
  const [interviewWhen, setInterviewWhen] = useState(() => {
    const d = new Date(Date.now() + 86400000 * 2);
    return d.toISOString().slice(0, 16);
  });
  const [interviewMode, setInterviewMode] = useState<'video' | 'in_person' | 'phone'>('video');
  const [interviewLink, setInterviewLink] = useState('https://meet.google.com/');
  const [syncToGoogle, setSyncToGoogle] = useState(true);
  const [offerModalApp, setOfferModalApp] = useState<ApplicationDoc | null>(null);
  const [offerCtc, setOfferCtc] = useState(360000);
  const [offerJoinDate, setOfferJoinDate] = useState(() => new Date(Date.now() + 86400000 * 15).toISOString().slice(0, 10));
  const [rejectModalApp, setRejectModalApp] = useState<ApplicationDoc | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Checkout confirmation
  const [checkoutPlan, setCheckoutPlan] = useState<'starter' | 'growth' | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  // Review form
  const [reviewTextMap, setReviewTextMap] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const empQuery = isSuperAdmin
        ? query(collection(db, 'employers'), limit(10))
        : query(collection(db, 'employers'), where('ownerId', '==', userId), limit(5));
      const [empSnap, cfg] = await Promise.all([getDocs(empQuery), getPaymentConfig().catch(() => null)]);
      if (cfg) setPaymentMode(cfg.provider);

      const empDocs = empSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EmployerDoc, 'id'>) }));
      const activeEmp = empDocs.find((e) => e.verificationStatus === 'verified') || empDocs[0] || null;
      setEmployer(activeEmp);

      const [jobSnap, candSnap, passSnap, appSnap, intSnap, offSnap, empRecSnap, fbSnap, subSnap, paySnap] = await Promise.all([
        getDocs(isSuperAdmin ? query(collection(db, 'jobs'), limit(30)) : query(collection(db, 'jobs'), where('ownerId', '==', userId), limit(30))),
        getDocs(query(collection(db, 'candidates'), where('visibility', '!=', 'private'), limit(30))),
        getDocs(query(collection(db, 'skill_passports'), where('visibility', '!=', 'private'), limit(40))),
        getDocs(isSuperAdmin ? query(collection(db, 'applications'), limit(40)) : query(collection(db, 'applications'), where('employerOwnerId', '==', userId), limit(40))),
        getDocs(isSuperAdmin ? query(collection(db, 'interviews'), limit(30)) : query(collection(db, 'interviews'), where('employerOwnerId', '==', userId), limit(30))),
        getDocs(isSuperAdmin ? query(collection(db, 'offers'), limit(30)) : query(collection(db, 'offers'), where('employerOwnerId', '==', userId), limit(30))),
        getDocs(isSuperAdmin ? query(collection(db, 'employment_records'), limit(30)) : query(collection(db, 'employment_records'), where('employerOwnerId', '==', userId), limit(30))),
        getDocs(isSuperAdmin ? query(collection(db, 'performance_feedback'), limit(30)) : query(collection(db, 'performance_feedback'), where('employerOwnerId', '==', userId), limit(30))),
        getDocs(isSuperAdmin ? query(collection(db, 'subscriptions'), limit(10)) : query(collection(db, 'subscriptions'), where('ownerId', '==', userId), limit(5))),
        getDocs(isSuperAdmin ? query(collection(db, 'payments'), limit(20)) : query(collection(db, 'payments'), where('ownerId', '==', userId), limit(20))),
      ]);

      setJobs(jobSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobDoc, 'id'>) })));
      setCandidates(candSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CandidateDoc, 'id'>) })));
      setPassports(passSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillPassportDoc, 'id'>) })));
      setApplications(appSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationDoc, 'id'>) })));
      setInterviews(intSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InterviewDoc, 'id'>) })));
      setOffers(offSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OfferDoc, 'id'>) })));
      setEmployments(empRecSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EmploymentRecordDoc, 'id'>) })));
      setFeedbacks(fbSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PerformanceFeedbackDoc, 'id'>) })));
      setSubscription(subSnap.docs[0] ? { id: subSnap.docs[0].id, ...(subSnap.docs[0].data() as Omit<SubscriptionDoc, 'id'>) } : null);
      setPayments(paySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentDoc, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'employer_portal');
    } finally {
      setLoading(false);
    }
  }, [userId, isSuperAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const funnelData = useMemo(() => {
    const counts = (status: ApplicationStatus) => applications.filter((a) => a.status === status).length;
    return [
      { stage: 'Applied', count: counts('applied') },
      { stage: 'Screening', count: counts('screening') },
      { stage: 'Shortlisted', count: counts('shortlisted') },
      { stage: 'Interview', count: counts('interview_scheduled') },
      { stage: 'Selected', count: counts('selected') },
      { stage: 'Offer', count: counts('offer_issued') },
      { stage: 'Joined', count: counts('joined') },
    ];
  }, [applications]);

  const primaryJob = jobs.find((j) => j.status === 'published') || jobs[0] || null;

  const discoveredCandidates = useMemo(() => {
    return candidates
      .filter((c) => {
        const pass = passports.find((p) => p.candidateId === c.userId);
        const score = pass?.percentage ?? c.verifiedSkillScore ?? 0;
        const cityOk = cityFilter === 'All' || c.city.toLowerCase() === cityFilter.toLowerCase();
        return score >= minScoreFilter && cityOk;
      })
      .map((c) => ({
        candidate: c,
        passport: passports.find((p) => p.candidateId === c.userId) || null,
        match: primaryJob ? computeCandidateJobMatch(c, primaryJob, passports) : null,
      }));
  }, [candidates, passports, minScoreFilter, cityFilter, primaryJob]);

  const handleDraftJD = async () => {
    setAiBusy(true);
    try {
      const out = await draftJobDescriptionAI({
        jobTitle: jobForm.title,
        industry: jobForm.industry,
        location: jobForm.location,
        requiredSkills: jobForm.requiredSkillsText.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: jobForm.minExperienceYears,
      });
      setJobForm((f) => ({ ...f, description: out.draft, aiAssisted: true, humanApproved: false }));
      onToast('info', 'AI-assisted draft ready. Please review and approve before publishing.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'JD drafting failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleCreateJob = async (publishNow: boolean) => {
    if (!employer) {
      onToast('error', 'Complete employer onboarding (or load sample data as Admin) first.');
      return;
    }
    if (publishNow && employer.verificationStatus !== 'verified' && !isSuperAdmin) {
      onToast('error', 'Only verified employers may publish public vacancies. Saved as draft instead.');
      publishNow = false;
    }
    if (publishNow && jobForm.aiAssisted && !jobForm.humanApproved) {
      onToast('error', 'Please tick human approval for the AI-assisted job description before publishing.');
      return;
    }
    const w = jobForm.weights;
    if (w.skills + w.assessment + w.location + w.experience + w.salary !== 100) {
      onToast('error', 'Matching weights must add up to 100%.');
      return;
    }
    try {
      const jobId = makeSafeId('job');
      await setDoc(doc(db, 'jobs', jobId), {
        employerId: employer.id,
        ownerId: employer.ownerId,
        employerBrandName: employer.brandName,
        title: jobForm.title,
        department: jobForm.department,
        industry: jobForm.industry,
        description: jobForm.description,
        requiredEducation: jobForm.requiredEducation,
        minExperienceYears: Number(jobForm.minExperienceYears),
        location: jobForm.location,
        state: jobForm.state,
        salaryMin: Number(jobForm.salaryMin),
        salaryMax: Number(jobForm.salaryMax),
        employmentType: jobForm.employmentType,
        requiredSkills: jobForm.requiredSkillsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15),
        assessmentId: 'assess_field_sales_exec',
        minAssessmentScore: Number(jobForm.minAssessmentScore),
        deadline: jobForm.deadline,
        openings: Number(jobForm.openings),
        matchingWeights: jobForm.weights,
        status: publishNow ? 'published' : 'draft',
        aiAssisted: jobForm.aiAssisted,
        humanApproved: jobForm.humanApproved || !jobForm.aiAssisted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setShowJobForm(false);
      onToast('success', publishNow ? 'Vacancy published to Job Marketplace!' : 'Vacancy saved as draft.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save vacancy.');
    }
  };

  const handleUpdateAppStatus = async (app: ApplicationDoc, status: ApplicationStatus, reason?: string) => {
    try {
      await updateDoc(doc(db, 'applications', app.id), {
        status,
        ...(reason !== undefined ? { rejectionReason: reason } : {}),
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        recipientId: app.candidateId,
        senderId: userId,
        type: status === 'shortlisted' ? 'shortlisted' : status === 'selected' ? 'selection' : 'system',
        title: `Application update: ${STATUS_LABELS[status]}`,
        body: `${app.jobTitle || 'Role'} at ${app.employerBrandName || 'Employer'} moved to ${STATUS_LABELS[status]}.`,
        read: false,
        createdAt: serverTimestamp(),
      });
      onToast('success', `Moved ${app.candidateName || 'candidate'} to ${STATUS_LABELS[status]}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not update application.');
    }
  };

  const confirmScheduleInterview = async () => {
    if (!interviewModalApp) return;
    setBusyAction(true);
    try {
      let googleEventId = '';
      let googleEventLink = '';
      const isoWhen = new Date(interviewWhen).toISOString();

      if (syncToGoogle) {
        try {
          const ev = await createInterviewEvent({
            summary: `Interview: ${interviewModalApp.candidateName || 'Candidate'} — ${interviewModalApp.jobTitle}`,
            description: `KaamProof interview scheduled for ${interviewModalApp.jobTitle} (${interviewModalApp.employerBrandName}). Mode: ${interviewMode}.`,
            location: interviewLink,
            startIso: isoWhen,
            durationMinutes: 45,
          });
          googleEventId = ev.id;
          googleEventLink = ev.htmlLink || '';
        } catch (calErr) {
          if (calErr instanceof CalendarAuthError) {
            onToast('info', 'Interview saved in KaamProof. Reconnect Google Calendar to create the Calendar invite.');
          } else {
            onToast('info', 'Interview saved locally; Google Calendar sync skipped.');
          }
        }
      }

      const ivId = makeSafeId('int');
      await setDoc(doc(db, 'interviews', ivId), {
        applicationId: interviewModalApp.id,
        jobId: interviewModalApp.jobId,
        jobTitle: interviewModalApp.jobTitle || '',
        employerId: interviewModalApp.employerId,
        employerOwnerId: interviewModalApp.employerOwnerId,
        candidateId: interviewModalApp.candidateId,
        candidateName: interviewModalApp.candidateName || '',
        scheduledAt: isoWhen,
        durationMinutes: 45,
        timezone: 'Asia/Kolkata',
        mode: interviewMode,
        locationOrLink: interviewLink,
        notes: 'Bring examples of territory or practical work.',
        googleEventId,
        googleEventLink,
        status: 'scheduled',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'applications', interviewModalApp.id), {
        status: 'interview_scheduled',
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'notifications'), {
        recipientId: interviewModalApp.candidateId,
        senderId: userId,
        type: 'interview_invite',
        title: 'Interview scheduled',
        body: `${interviewModalApp.jobTitle} scheduled for ${formatIST(isoWhen)}.`,
        read: false,
        createdAt: serverTimestamp(),
      });

      setInterviewModalApp(null);
      onToast('success', googleEventLink ? 'Interview scheduled & synced to Google Calendar!' : 'Interview scheduled in Asia/Kolkata time.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not schedule interview.');
    } finally {
      setBusyAction(false);
    }
  };

  const confirmIssueOffer = async () => {
    if (!offerModalApp) return;
    setBusyAction(true);
    try {
      const offerId = makeSafeId('off');
      await setDoc(doc(db, 'offers', offerId), {
        applicationId: offerModalApp.id,
        jobId: offerModalApp.jobId,
        jobTitle: offerModalApp.jobTitle || '',
        employerId: offerModalApp.employerId,
        employerOwnerId: offerModalApp.employerOwnerId,
        employerBrandName: offerModalApp.employerBrandName || employer?.brandName || '',
        candidateId: offerModalApp.candidateId,
        candidateName: offerModalApp.candidateName || '',
        annualCtcInr: Number(offerCtc),
        joiningDate: offerJoinDate,
        workLocation: employer?.registeredLocation || 'Pune',
        terms: 'Standard employment offer subject to onboarding verification.',
        status: 'issued',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'applications', offerModalApp.id), {
        status: 'offer_issued',
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        recipientId: offerModalApp.candidateId,
        senderId: userId,
        type: 'offer',
        title: 'Formal job offer issued',
        body: `${offerModalApp.employerBrandName} issued an offer of ${formatINR(Number(offerCtc))}/year for ${offerModalApp.jobTitle}.`,
        read: false,
        createdAt: serverTimestamp(),
      });
      setOfferModalApp(null);
      onToast('success', 'Offer issued successfully!');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not issue offer.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRecordJoining = async (app: ApplicationDoc) => {
    try {
      const empRecId = makeSafeId('empr');
      const offer = offers.find((o) => o.applicationId === app.id);
      await setDoc(doc(db, 'employment_records', empRecId), {
        offerId: offer?.id || '',
        applicationId: app.id,
        employerId: app.employerId,
        employerOwnerId: app.employerOwnerId,
        employerBrandName: app.employerBrandName || employer?.brandName || '',
        candidateId: app.candidateId,
        candidateName: app.candidateName || '',
        roleTitle: app.jobTitle || 'Role',
        joinedDate: new Date().toISOString().slice(0, 10),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'applications', app.id), {
        status: 'joined',
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        recipientId: app.candidateId,
        senderId: userId,
        type: 'joining',
        title: 'Joining confirmed',
        body: `Welcome to ${app.employerBrandName}! Your joining record for ${app.jobTitle} is active.`,
        read: false,
        createdAt: serverTimestamp(),
      });
      onToast('success', 'Joining confirmed! You can now initiate a 30-day review.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not record joining.');
    }
  };

  const handleInitiateReview = async (empRec: EmploymentRecordDoc, milestone: '30_day' | '60_day' | '90_day') => {
    if (feedbacks.some((f) => f.employmentId === empRec.id && f.milestone === milestone)) {
      onToast('info', `${STATUS_LABELS[milestone]} already exists for this employee.`);
      return;
    }
    try {
      await setDoc(doc(db, 'performance_feedback', makeSafeId('fb')), {
        employmentId: empRec.id,
        employerId: empRec.employerId,
        employerOwnerId: empRec.employerOwnerId,
        candidateId: empRec.candidateId,
        candidateName: empRec.candidateName || '',
        milestone,
        ratings: { taskCompletion: 4, productKnowledge: 4, communication: 4, customerHandling: 4, attendance: 4 },
        managerFeedback: '',
        status: 'initiated',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onToast('success', `${STATUS_LABELS[milestone]} initiated for ${empRec.candidateName}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not initiate review.');
    }
  };

  const handleSubmitManagerReview = async (fb: PerformanceFeedbackDoc) => {
    const text = (reviewTextMap[fb.id] || '').trim();
    if (!text) return;
    try {
      await updateDoc(doc(db, 'performance_feedback', fb.id), {
        managerFeedback: text,
        status: 'submitted',
        updatedAt: serverTimestamp(),
      });
      onToast('success', 'Review submitted and shared transparently with the employee.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not submit review.');
    }
  };

  const handleExplainCandidateMatch = async (cand: CandidateDoc, job: JobDoc) => {
    const match = computeCandidateJobMatch(cand, job, passports);
    setAiBusy(true);
    try {
      const out = await explainCompatibilityAI({
        jobTitle: job.title,
        candidateName: cand.fullName,
        factors: match.factors.map((f) => ({ label: f.label, status: f.status, detail: f.detail, score: f.score })),
        overallScore: match.overallScore,
      });
      setAiMatchNote((prev) => ({ ...prev, [cand.userId]: out.summary }));
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not generate AI explanation.');
    } finally {
      setAiBusy(false);
    }
  };

  const confirmPlanCheckout = async () => {
    if (!checkoutPlan || !employer) return;
    setBusyAction(true);
    try {
      const order = await createPaymentOrder({
        planId: checkoutPlan,
        employerId: employer.id,
        billingCycle,
      });
      const verified = await verifyPaymentServer({
        orderId: order.orderId,
        paymentId: order.devPaymentId || `pay_test_${Date.now()}`,
        signature: order.devSignature || '',
        mode: order.mode,
        planId: checkoutPlan,
        billingCycle,
      });

      const subId = subscription?.id || makeSafeId('sub');
      await setDoc(doc(db, 'subscriptions', subId), {
        employerId: employer.id,
        ownerId: employer.ownerId,
        planId: checkoutPlan,
        planName: verified.planName,
        amountInr: verified.amountInr,
        status: 'active',
        jobLimit: verified.jobLimit,
        billingCycle,
        currentPeriodEnd: verified.currentPeriodEnd,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'payments', makeSafeId('pay')), {
        employerId: employer.id,
        ownerId: employer.ownerId,
        subscriptionId: subId,
        orderId: verified.orderId,
        paymentId: verified.paymentId,
        invoiceNumber: verified.invoiceNumber,
        amountInr: verified.amountInr,
        currency: 'INR',
        status: 'verified',
        mode: verified.mode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCheckoutPlan(null);
      onToast('success', `${verified.planName} plan activated! Invoice ${verified.invoiceNumber} verified server-side.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Payment verification failed.');
    } finally {
      setBusyAction(false);
    }
  };

  if (loading) {
    return <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {employer && employer.verificationStatus !== 'verified' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Verification status: {STATUS_LABELS[employer.verificationStatus]}</p>
            <p className="text-xs mt-0.5">
              You can draft vacancies and review workflows, but only verified employers may publish public jobs. A Super Admin approves verification requests.
            </p>
          </div>
        </div>
      )}

      {/* ── DASHBOARD ── */}
      {activeTab === 'dashboard' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">{employer?.brandName || 'Employer Workspace'}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {employer ? `${employer.registeredLocation} · Verification: ${STATUS_LABELS[employer.verificationStatus]} · Plan: ${subscription?.planName || 'Free Trial'}` : 'Onboard your company or load sample data as Admin.'}
              </p>
            </div>
            <button onClick={() => { onSelectTab('jobs'); setShowJobForm(true); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer">
              <Plus className="w-4 h-4" /> Create vacancy
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Kpi label="Active Vacancies" value={String(jobs.filter((j) => j.status === 'published').length)} />
            <Kpi label="Applications" value={String(applications.length)} />
            <Kpi label="Shortlisted" value={String(applications.filter((a) => a.status === 'shortlisted').length)} />
            <Kpi label="Hires Joined" value={String(employments.length)} />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A] mb-4">Recruitment pipeline funnel</h2>
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {/* ── JOB MANAGEMENT ── */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-[#142B4A]">Job management</h1>
            <button onClick={() => setShowJobForm((v) => !v)} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer">
              {showJobForm ? 'Cancel' : 'New vacancy'}
            </button>
          </div>

          {showJobForm && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#142B4A]">Create vacancy</h2>
                <button onClick={handleDraftJD} disabled={aiBusy} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer">
                  <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" />
                  {aiBusy ? 'Drafting...' : 'Draft JD with AI'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="text-xs font-semibold text-slate-700">Job title
                  <input value={jobForm.title} onChange={(e) => setJobForm((f) => ({ ...f, title: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Department
                  <input value={jobForm.department} onChange={(e) => setJobForm((f) => ({ ...f, department: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Location
                  <select value={jobForm.location} onChange={(e) => setJobForm((f) => ({ ...f, location: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                    {INDIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">State
                  <select value={jobForm.state} onChange={(e) => setJobForm((f) => ({ ...f, state: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                    {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">Salary min (₹/mo)
                  <input type="number" value={jobForm.salaryMin} onChange={(e) => setJobForm((f) => ({ ...f, salaryMin: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Salary max (₹/mo)
                  <input type="number" value={jobForm.salaryMax} onChange={(e) => setJobForm((f) => ({ ...f, salaryMax: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Min assessment (%)
                  <input type="number" min={0} max={100} value={jobForm.minAssessmentScore} onChange={(e) => setJobForm((f) => ({ ...f, minAssessmentScore: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Openings
                  <input type="number" min={1} value={jobForm.openings} onChange={(e) => setJobForm((f) => ({ ...f, openings: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                </label>
                <label className="text-xs font-semibold text-slate-700">Deadline
                  <input type="date" value={jobForm.deadline} onChange={(e) => setJobForm((f) => ({ ...f, deadline: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">Required skills (comma-separated)
                <input value={jobForm.requiredSkillsText} onChange={(e) => setJobForm((f) => ({ ...f, requiredSkillsText: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">Job description {jobForm.aiAssisted && <span className="text-[#0D9488]">(AI-assisted draft)</span>}
                <textarea rows={4} value={jobForm.description} onChange={(e) => setJobForm((f) => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>

              {/* Configurable Matching Weights */}
              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-[#142B4A]">
                  Matching weights (must sum to 100% — currently {Object.values(jobForm.weights).reduce((a, b) => a + b, 0)}%)
                </p>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(['skills', 'assessment', 'location', 'experience', 'salary'] as Array<keyof MatchingWeights>).map((k) => (
                    <label key={k} className="text-xs text-slate-600 capitalize">
                      {k} (%)
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={jobForm.weights[k]}
                        onChange={(e) => setJobForm((f) => ({ ...f, weights: { ...f.weights, [k]: Number(e.target.value) } }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {jobForm.aiAssisted && (
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={jobForm.humanApproved} onChange={(e) => setJobForm((f) => ({ ...f, humanApproved: e.target.checked }))} />
                  I have reviewed and approved this AI-assisted job description for fairness and accuracy.
                </label>
              )}

              <div className="flex flex-wrap gap-3">
                <button onClick={() => handleCreateJob(false)} className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] cursor-pointer">Save draft</button>
                <button onClick={() => handleCreateJob(true)} className="px-5 py-2.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer">Publish vacancy</button>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200 bg-[#F7F9FC]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Location</th>
                  <th className="py-3 px-4 font-semibold">Salary Range</th>
                  <th className="py-3 px-4 font-semibold">Min Score</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="py-3 px-4 font-semibold text-[#142B4A]">{j.title}</td>
                    <td className="py-3 px-4 text-slate-600">{j.location}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">{formatINR(j.salaryMin)}–{formatINR(j.salaryMax)}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">{j.minAssessmentScore ?? 60}%</td>
                    <td className="py-3 px-4 text-xs font-medium text-[#0D9488]">{STATUS_LABELS[j.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CANDIDATE DISCOVERY & PIPELINE ── */}
      {activeTab === 'pipeline' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A]">Candidate discovery & pipeline</h1>

          {/* Pipeline applications */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Applications pipeline</h2>
            {applications.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No applications received yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {applications.map((app) => (
                  <div key={app.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A]">
                        {app.candidateName} · <span className="font-normal text-slate-600">{app.jobTitle}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                        Status: {STATUS_LABELS[app.status]} {app.matchScore !== undefined ? `· Advisory fit ${app.matchScore}%` : ''}
                      </p>
                      {app.matchSummary && <p className="text-xs text-slate-600 mt-1 max-w-2xl">{app.matchSummary}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <select
                        value={app.status}
                        onChange={(e) => handleUpdateAppStatus(app, e.target.value as ApplicationStatus)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      >
                        {APPLICATION_PIPELINE.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
                      </select>
                      <button onClick={() => setInterviewModalApp(app)} className="px-3 py-1.5 rounded-lg bg-[#142B4A] text-white text-xs font-semibold cursor-pointer">
                        Interview
                      </button>
                      <button onClick={() => setOfferModalApp(app)} className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer">
                        Issue Offer
                      </button>
                      {app.status !== 'joined' && (
                        <button onClick={() => handleRecordJoining(app)} className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">
                          Mark Joined
                        </button>
                      )}
                      <button onClick={() => { setRejectModalApp(app); setRejectReason(''); }} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold cursor-pointer">
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Discovery Directory (non-PII!) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#142B4A]">Verified skill directory</h2>
                <p className="text-xs text-slate-500">Contact PII (phone/email) stays isolated until authorised. Filter by evidence below.</p>
              </div>
              <div className="flex gap-2">
                <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white">
                  <option value="All">All cities</option>
                  {INDIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <select value={minScoreFilter} onChange={(e) => setMinScoreFilter(Number(e.target.value))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white">
                  <option value={0}>Any score</option>
                  <option value={60}>60%+ verified</option>
                  <option value={75}>75%+ verified</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {discoveredCandidates.map(({ candidate, passport, match }) => (
                <div key={candidate.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A]">{candidate.fullName}</p>
                      <p className="text-xs text-slate-500">{candidate.city}, {candidate.state} · {candidate.experienceYears ?? 0} yrs · {candidate.availability.replace('_', ' ')}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-sm font-bold text-[#0D9488]">{passport ? `${passport.percentage}%` : 'Pending'}</p>
                      <p className="text-[10px] text-slate-500">{passport ? STATUS_LABELS[passport.verificationMethod] : 'Not assessed'}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{candidate.workExperience || candidate.headline}</p>
                  {passport && <p className="text-[11px] text-slate-500">Evidence: {passport.evidenceSummary}</p>}
                  {match && primaryJob && (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-600">Match to {primaryJob.title}: <strong className="font-mono">{match.overallScore}%</strong></span>
                      <button
                        onClick={() => handleExplainCandidateMatch(candidate, primaryJob)}
                        disabled={aiBusy}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" /> Explain (AI)
                      </button>
                    </div>
                  )}
                  {aiMatchNote[candidate.userId] && (
                    <p className="text-xs bg-blue-50/70 rounded-lg p-2.5 text-[#142B4A]">{aiMatchNote[candidate.userId]}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── INTERVIEWS & POST-HIRING REVIEWS ── */}
      {activeTab === 'interviews' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A]">Interviews & 30/60/90-day feedback</h1>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Scheduled interviews (IST)</h2>
            {interviews.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Schedule an interview from the Candidates & Pipeline tab.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {interviews.map((iv) => (
                  <div key={iv.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A]">{iv.candidateName} — {iv.jobTitle}</p>
                      <p className="text-xs text-slate-500 font-mono">{formatIST(iv.scheduledAt)} · {iv.mode}</p>
                    </div>
                    {iv.googleEventLink ? (
                      <a href={iv.googleEventLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline">
                        Open in Google Calendar <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button onClick={onReconnectCalendar} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
                        Connect Google Calendar
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#142B4A]">Joined hires & milestone feedback</h2>
            {employments.length === 0 ? (
              <p className="text-sm text-slate-500">Mark a hired candidate as Joined to initiate 30/60/90-day reviews.</p>
            ) : (
              employments.map((empRec) => (
                <div key={empRec.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A] flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-[#0D9488]" /> {empRec.candidateName} · {empRec.roleTitle}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">Joined {formatDateShort(empRec.joinedDate)}</p>
                    </div>
                    <div className="flex gap-2">
                      {(['30_day', '60_day', '90_day'] as const).map((m) => (
                        <button key={m} onClick={() => handleInitiateReview(empRec, m)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer">
                          Start {STATUS_LABELS[m].replace(' Review', '')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {feedbacks.filter((f) => f.employmentId === empRec.id).map((fb) => (
                    <div key={fb.id} className="bg-[#F7F9FC] rounded-lg p-3 space-y-2">
                      <p className="text-xs font-semibold text-[#142B4A]">{STATUS_LABELS[fb.milestone]} · {STATUS_LABELS[fb.status]}</p>
                      <textarea
                        rows={2}
                        value={reviewTextMap[fb.id] ?? fb.managerFeedback ?? ''}
                        onChange={(e) => setReviewTextMap((p) => ({ ...p, [fb.id]: e.target.value }))}
                        placeholder="Record structured task completion, product knowledge, communication, and customer handling notes..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <button onClick={() => handleSubmitManagerReview(fb)} className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer">
                        Save & share feedback
                      </button>
                      {fb.employeeResponse && (
                        <p className="text-xs text-slate-600">Employee response: {fb.employeeResponse}</p>
                      )}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── BILLING & SUBSCRIPTIONS ── */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Employer plans & INR billing</h1>
              <p className="text-sm text-slate-600">
                Mode: <strong>{paymentMode === 'razorpay_test' ? 'Razorpay Test Mode' : 'Development-Mode Server-Verified Simulation'}</strong>. Server-side HMAC verification is required before activating plans.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button onClick={() => setBillingCycle('monthly')} className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${billingCycle === 'monthly' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-slate-600'}`}>Monthly</button>
              <button onClick={() => setBillingCycle('annual')} className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${billingCycle === 'annual' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-slate-600'}`}>Annual (2 mo free)</button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {EMPLOYER_PLANS.map((plan) => {
              const price = plan.monthlyInr === 0 ? 'Custom' : formatINR(billingCycle === 'annual' ? plan.monthlyInr * 10 : plan.monthlyInr);
              const isCurrent = subscription?.planId === plan.id;
              return (
                <div key={plan.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                  <p className="text-xs font-semibold text-[#0D9488]">{plan.tagline}</p>
                  <h2 className="mt-1 text-lg font-bold text-[#142B4A]">{plan.name}</h2>
                  <p className="mt-2 text-3xl font-extrabold text-[#142B4A] font-mono tabular-nums">{price}</p>
                  <p className="text-xs text-slate-500">{plan.monthlyInr === 0 ? 'Contact sales' : billingCycle === 'annual' ? 'per year' : 'per month'}</p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700 flex-1">
                    {plan.features.map((f) => <li key={f}>· {f}</li>)}
                  </ul>
                  {plan.id === 'enterprise' ? (
                    <button onClick={() => onToast('info', 'Enterprise inquiry logged. Our team will reach out.')} className="mt-5 w-full py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] cursor-pointer">Request quote</button>
                  ) : (
                    <button
                      onClick={() => setCheckoutPlan(plan.id as 'starter' | 'growth')}
                      className={`mt-5 w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        isCurrent ? 'bg-slate-100 text-slate-700' : 'bg-[#2563EB] text-white hover:bg-blue-700'
                      }`}
                    >
                      {isCurrent ? 'Current plan (renew)' : `Choose ${plan.name}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A]">Billing history & invoices</h2>
            {payments.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No payments recorded yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4 font-semibold">Invoice</th>
                      <th className="py-2 pr-4 font-semibold">Amount</th>
                      <th className="py-2 pr-4 font-semibold">Mode</th>
                      <th className="py-2 pr-4 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs">{p.invoiceNumber || p.orderId}</td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums">{formatINR(p.amountInr)}</td>
                        <td className="py-2.5 pr-4 text-xs text-slate-600">{p.mode}</td>
                        <td className="py-2.5 pr-4 text-xs text-[#0D9488] font-semibold">{STATUS_LABELS[p.status] || p.status}</td>
                        <td className="py-2.5 text-xs font-mono text-slate-500">{formatDateShort(p.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <ConfirmDialog
        open={Boolean(interviewModalApp)}
        title="Schedule interview"
        description={`Set an interview slot (Asia/Kolkata) for ${interviewModalApp?.candidateName} (${interviewModalApp?.jobTitle}).`}
        confirmLabel="Schedule"
        busy={busyAction}
        onConfirm={confirmScheduleInterview}
        onCancel={() => setInterviewModalApp(null)}
      >
        <div className="space-y-3 text-xs">
          <label className="block font-semibold text-slate-700">Date & Time (IST)
            <input type="datetime-local" value={interviewWhen} onChange={(e) => setInterviewWhen(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          </label>
          <label className="block font-semibold text-slate-700">Mode
            <select value={interviewMode} onChange={(e) => setInterviewMode(e.target.value as typeof interviewMode)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="video">Video call</option>
              <option value="in_person">In-person</option>
              <option value="phone">Phone</option>
            </select>
          </label>
          <label className="block font-semibold text-slate-700">Meeting link / address
            <input value={interviewLink} onChange={(e) => setInterviewLink(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
            <input type="checkbox" checked={syncToGoogle} onChange={(e) => setSyncToGoogle(e.target.checked)} />
            Also create an event on my Google Calendar
          </label>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(offerModalApp)}
        title="Issue employment offer"
        description={`Send an offer for ${offerModalApp?.jobTitle} to ${offerModalApp?.candidateName}.`}
        confirmLabel="Issue Offer"
        busy={busyAction}
        onConfirm={confirmIssueOffer}
        onCancel={() => setOfferModalApp(null)}
      >
        <div className="space-y-3 text-xs">
          <label className="block font-semibold text-slate-700">Annual CTC (INR)
            <input type="number" min={0} value={offerCtc} onChange={(e) => setOfferCtc(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          </label>
          <label className="block font-semibold text-slate-700">Proposed joining date
            <input type="date" value={offerJoinDate} onChange={(e) => setOfferJoinDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          </label>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(rejectModalApp)}
        title="Reject application?"
        description={`Optional reason will be recorded for ${rejectModalApp?.candidateName}.`}
        confirmLabel="Reject"
        variant="danger"
        onConfirm={async () => {
          if (rejectModalApp) await handleUpdateAppStatus(rejectModalApp, 'rejected', rejectReason);
          setRejectModalApp(null);
        }}
        onCancel={() => setRejectModalApp(null)}
      >
        <input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Optional constructive reason..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(checkoutPlan)}
        title={`Confirm ${checkoutPlan === 'growth' ? 'Growth' : 'Starter'} subscription`}
        description={`Verify payment server-side via ${paymentMode === 'razorpay_test' ? 'Razorpay Test Mode' : 'development-mode HMAC simulation'} and issue an INR invoice.`}
        confirmLabel="Verify & Activate"
        busy={busyAction}
        onConfirm={confirmPlanCheckout}
        onCancel={() => setCheckoutPlan(null)}
      />
    </div>
  );
};

const Kpi: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-5">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">{value}</p>
  </div>
);
