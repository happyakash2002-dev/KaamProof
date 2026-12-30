import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  addDoc,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  User as UserIcon,
  ClipboardCheck,
  ShieldCheck,
  Briefcase,
  BookOpen,
  Calendar,
  Sparkles,
  Search,
  Printer,
  CheckCircle2,
  Clock,
  ExternalLink,
  AlertCircle,
  QrCode,
  Copy,
  Ban,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import {
  ApplicationDoc,
  AssessmentDoc,
  AssessmentQuestionDoc,
  AssessmentResultDoc,
  ASSETS,
  CandidateDoc,
  CandidatePrivateDoc,
  INDIAN_CITIES,
  INDIAN_STATES,
  InterviewDoc,
  JobDoc,
  OfferDoc,
  PerformanceFeedbackDoc,
  SkillPassportDoc,
  STATUS_LABELS,
  TrainingEnrolmentDoc,
  TrainingModuleDoc,
  formatDateShort,
  formatINR,
  formatIST,
  getVerificationLevelInfo,
} from '../types/kaamproof';
import { computePassportHash, generateShareToken, makeCandidatePublicLabel } from '../lib/crypto';
import { computeCandidateJobMatch } from '../lib/matching';
import { generateInterviewQuestionsAI, draftAssessmentFeedbackAI } from '../lib/api';
import { validateResumeFile } from '../lib/validation';
import { SkillScoreChart } from '../components/SkillRadarChart';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NavItem } from '../components/AppShell';
import { CalendarAuthError, createInterviewEvent, listUpcomingInterviews, CalendarEventItem } from '../lib/calendar';

export const CANDIDATE_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'assessments', label: 'Assessments', shortLabel: 'Assess', icon: ClipboardCheck },
  { id: 'passport', label: 'Skill Passport', shortLabel: 'Passport', icon: ShieldCheck },
  { id: 'jobs', label: 'Job Marketplace', shortLabel: 'Jobs', icon: Briefcase },
  { id: 'learning', label: 'Learning & Reviews', shortLabel: 'Learn', icon: BookOpen },
  { id: 'profile', label: 'Profile & Privacy', shortLabel: 'Profile', icon: UserIcon },
];

interface CandidatePortalProps {
  userId: string;
  userEmail: string;
  displayName: string;
  activeTab: string;
  onSelectTab: (id: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  onReconnectCalendar: () => void;
}

export const CandidatePortal: React.FC<CandidatePortalProps> = ({
  userId,
  userEmail,
  displayName,
  activeTab,
  onSelectTab,
  onToast,
  onReconnectCalendar,
}) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<CandidateDoc | null>(null);
  const [privateInfo, setPrivateInfo] = useState<CandidatePrivateDoc | null>(null);
  const [assessments, setAssessments] = useState<AssessmentDoc[]>([]);
  const [questions, setQuestions] = useState<AssessmentQuestionDoc[]>([]);
  const [passports, setPassports] = useState<SkillPassportDoc[]>([]);
  const [results, setResults] = useState<AssessmentResultDoc[]>([]);
  const [jobs, setJobs] = useState<JobDoc[]>([]);
  const [applications, setApplications] = useState<ApplicationDoc[]>([]);
  const [interviews, setInterviews] = useState<InterviewDoc[]>([]);
  const [offers, setOffers] = useState<OfferDoc[]>([]);
  const [modules, setModules] = useState<TrainingModuleDoc[]>([]);
  const [enrolments, setEnrolments] = useState<TrainingEnrolmentDoc[]>([]);
  const [feedbacks, setFeedbacks] = useState<PerformanceFeedbackDoc[]>([]);

  // Active assessment runner state
  const [runningAssessment, setRunningAssessment] = useState<AssessmentDoc | null>(null);
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [runnerQuestions, setRunnerQuestions] = useState<AssessmentQuestionDoc[]>([]);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittingTest, setSubmittingTest] = useState(false);

  // Filters & UI states
  const [jobSearch, setJobSearch] = useState('');
  const [jobCityFilter, setJobCityFilter] = useState('All');
  const [jobMinSalary, setJobMinSalary] = useState(0);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [aiGapAdvice, setAiGapAdvice] = useState<string | null>(null);
  const [aiPrepQuestions, setAiPrepQuestions] = useState<string[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>([]);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Confirm dialogs
  const [withdrawApp, setWithdrawApp] = useState<ApplicationDoc | null>(null);
  const [syncInterview, setSyncInterview] = useState<InterviewDoc | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Profile editor state
  const [editProfile, setEditProfile] = useState({
    fullName: '',
    city: 'Pune',
    state: 'Maharashtra',
    education: '',
    experienceLevel: '1_3_years' as CandidateDoc['experienceLevel'],
    experienceYears: 2,
    headline: '',
    skillsText: '',
    languagesText: '',
    certificationsText: '',
    expectedSalaryMin: 20000,
    expectedSalaryMax: 35000,
    availability: '15_days' as CandidateDoc['availability'],
    visibility: 'employers_only' as CandidateDoc['visibility'],
    workExperience: '',
    mobileNumber: '',
  });

  // Feedback response state
  const [selfAssessMap, setSelfAssessMap] = useState<Record<string, string>>({});

  // Grievance / DPDP data request
  const [complaintText, setComplaintText] = useState('');
  const [complaintType, setComplaintType] = useState<'data_correction' | 'data_deletion' | 'candidate_complaint'>('data_correction');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        candSnap,
        privSnap,
        assessSnap,
        qSnap,
        passSnap,
        resSnap,
        jobSnap,
        appSnap,
        intSnap,
        offSnap,
        modSnap,
        enrSnap,
        fbSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'candidates', userId)),
        getDoc(doc(db, 'candidates', userId, 'private', 'contact')),
        getDocs(query(collection(db, 'assessments'), where('status', '==', 'published'), limit(20))),
        getDocs(query(collection(db, 'assessment_questions'), where('approved', '==', true), limit(50))),
        getDocs(query(collection(db, 'skill_passports'), where('candidateId', '==', userId), limit(20))),
        getDocs(query(collection(db, 'assessment_results'), where('candidateId', '==', userId), limit(20))),
        getDocs(query(collection(db, 'jobs'), where('status', '==', 'published'), limit(30))),
        getDocs(query(collection(db, 'applications'), where('candidateId', '==', userId), limit(30))),
        getDocs(query(collection(db, 'interviews'), where('candidateId', '==', userId), limit(20))),
        getDocs(query(collection(db, 'offers'), where('candidateId', '==', userId), limit(20))),
        getDocs(query(collection(db, 'training_modules'), where('status', '==', 'published'), limit(20))),
        getDocs(query(collection(db, 'training_enrolments'), where('candidateId', '==', userId), limit(20))),
        getDocs(query(collection(db, 'performance_feedback'), where('candidateId', '==', userId), limit(20))),
      ]);

      if (candSnap.exists()) {
        const c = { id: candSnap.id, ...(candSnap.data() as Omit<CandidateDoc, 'id'>) };
        setProfile(c);
        const priv = privSnap.exists() ? (privSnap.data() as CandidatePrivateDoc) : null;
        setPrivateInfo(priv);
        setEditProfile({
          fullName: c.fullName || displayName,
          city: c.city || 'Pune',
          state: c.state || 'Maharashtra',
          education: c.education || 'Graduate',
          experienceLevel: c.experienceLevel || '1_3_years',
          experienceYears: c.experienceYears ?? 1,
          headline: c.headline || '',
          skillsText: (c.skills ?? []).join(', '),
          languagesText: (c.languages ?? []).join(', '),
          certificationsText: (c.certifications ?? []).join(', '),
          expectedSalaryMin: c.expectedSalaryMin ?? 20000,
          expectedSalaryMax: c.expectedSalaryMax ?? 35000,
          availability: c.availability || '15_days',
          visibility: c.visibility || 'employers_only',
          workExperience: c.workExperience || '',
          mobileNumber: priv?.mobileNumber || '',
        });
      }

      setAssessments(assessSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentDoc, 'id'>) })));
      setQuestions(qSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentQuestionDoc, 'id'>) })));
      setPassports(passSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillPassportDoc, 'id'>) })));
      setResults(resSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentResultDoc, 'id'>) })));
      setJobs(jobSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobDoc, 'id'>) })));
      setApplications(appSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationDoc, 'id'>) })));
      setInterviews(intSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InterviewDoc, 'id'>) })));
      setOffers(offSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OfferDoc, 'id'>) })));
      setModules(modSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainingModuleDoc, 'id'>) })));
      setEnrolments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainingEnrolmentDoc, 'id'>) })));
      setFeedbacks(fbSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PerformanceFeedbackDoc, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'candidate_portal');
    } finally {
      setLoading(false);
    }
  }, [userId, displayName]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Countdown timer when taking an assessment
  useEffect(() => {
    if (!runningAssessment || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [runningAssessment, secondsLeft]);

  const effectiveCandidate: CandidateDoc = useMemo(() => {
    if (profile) return profile;
    return {
      id: userId,
      userId,
      fullName: displayName,
      city: 'Pune',
      state: 'Maharashtra',
      education: 'Graduate',
      experienceLevel: '1_3_years',
      experienceYears: 2,
      skills: ['Field Sales', 'Communication'],
      preferredLocations: ['Pune'],
      expectedSalaryMin: 22000,
      expectedSalaryMax: 32000,
      availability: '15_days',
      visibility: 'employers_only',
      profileCompletion: 40,
      verifiedSkillScore: passports[0]?.percentage ?? 0,
    };
  }, [profile, userId, displayName, passports]);

  // Identify skill gaps from latest Skill Passport
  const skillGaps = useMemo(() => {
    const latest = passports[0];
    if (!latest?.categoryScores) return [] as Array<{ category: string; score: number }>;
    return Object.entries(latest.categoryScores)
      .filter(([, score]) => score < 75)
      .map(([category, score]) => ({ category, score }))
      .sort((a, b) => a.score - b.score);
  }, [passports]);

  const recommendedModules = useMemo(() => {
    if (skillGaps.length === 0) return modules.slice(0, 3);
    const gapNames = skillGaps.map((g) => g.category.toLowerCase());
    const prioritized = modules.filter((m) =>
      gapNames.some((g) => m.skillCategory.toLowerCase().includes(g) || g.includes(m.skillCategory.toLowerCase())),
    );
    return prioritized.length > 0 ? prioritized : modules.slice(0, 3);
  }, [modules, skillGaps]);

  const filteredJobs = useMemo(() => {
    return jobs
      .filter((j) => {
        const q = jobSearch.trim().toLowerCase();
        const matchesSearch =
          !q ||
          j.title.toLowerCase().includes(q) ||
          (j.employerBrandName || '').toLowerCase().includes(q) ||
          (j.requiredSkills || []).some((s) => s.toLowerCase().includes(q));
        const matchesCity = jobCityFilter === 'All' || j.location.toLowerCase() === jobCityFilter.toLowerCase();
        const matchesSalary = j.salaryMax >= jobMinSalary;
        return matchesSearch && matchesCity && matchesSalary;
      })
      .map((job) => ({
        job,
        match: computeCandidateJobMatch(effectiveCandidate, job, passports),
      }))
      .sort((a, b) => b.match.overallScore - a.match.overallScore);
  }, [jobs, jobSearch, jobCityFilter, jobMinSalary, effectiveCandidate, passports]);

  const handleLoadCalendarEvents = async () => {
    setCalendarError(null);
    try {
      const items = await listUpcomingInterviews(8);
      setCalendarEvents(items);
      onToast('success', 'Synced upcoming events from Google Calendar.');
    } catch (err) {
      if (err instanceof CalendarAuthError) {
        setCalendarError(err.message);
      } else {
        setCalendarError(err instanceof Error ? err.message : 'Unable to reach Google Calendar.');
      }
    }
  };

  const handleStartAssessment = async (assessment: AssessmentDoc) => {
    const relevant = questions
      .filter((q) => q.assessmentId === assessment.id)
      .sort(() => Math.random() - 0.5);
    if (relevant.length === 0) {
      onToast('error', 'No approved questions are available for this assessment yet. Ask Super Admin to load sample data.');
      return;
    }
    try {
      const attemptId = makeSafeId('att');
      await setDoc(doc(db, 'assessment_attempts', attemptId), {
        assessmentId: assessment.id,
        assessmentTitle: assessment.title,
        candidateId: userId,
        candidateName: effectiveCandidate.fullName,
        status: 'in_progress',
        maxMarks: assessment.maxMarks,
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveAttemptId(attemptId);
      setRunnerQuestions(relevant);
      setMcqAnswers({});
      setTextAnswers({});
      setSecondsLeft(assessment.durationMinutes * 60);
      setRunningAssessment(assessment);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not start assessment.');
    }
  };

  const handleSubmitAssessment = async () => {
    if (!runningAssessment || !activeAttemptId) return;
    setSubmittingTest(true);
    try {
      const catEarned: Record<string, number> = {};
      const catPossible: Record<string, number> = {};
      let autoScore = 0;
      let totalPossible = 0;
      let hasManualTasks = false;

      for (const q of runnerQuestions) {
        totalPossible += q.maxMarks;
        catPossible[q.category] = (catPossible[q.category] || 0) + q.maxMarks;
        const respId = makeSafeId('resp');
        if (q.type === 'mcq' || q.type === 'situational') {
          const picked = mcqAnswers[q.id];
          const correct = picked !== undefined && picked === q.correctIndex;
          const earned = correct ? q.maxMarks : 0;
          autoScore += earned;
          catEarned[q.category] = (catEarned[q.category] || 0) + earned;
          await setDoc(doc(db, 'assessment_responses', respId), {
            attemptId: activeAttemptId,
            questionId: q.id,
            candidateId: userId,
            selectedOptionIndex: picked ?? -1,
            awardedMarks: earned,
            maxMarks: q.maxMarks,
            updatedAt: serverTimestamp(),
          });
        } else {
          hasManualTasks = true;
          const txt = (textAnswers[q.id] || '').trim();
          // Provisional baseline credit until human evaluator grades (clearly labeled auto_scored / pending)
          const provisional = txt.length >= 40 ? Math.round(q.maxMarks * 0.6) : txt.length >= 15 ? Math.round(q.maxMarks * 0.35) : 0;
          autoScore += provisional;
          catEarned[q.category] = (catEarned[q.category] || 0) + provisional;
          await setDoc(doc(db, 'assessment_responses', respId), {
            attemptId: activeAttemptId,
            questionId: q.id,
            candidateId: userId,
            textResponse: txt.slice(0, 3900),
            maxMarks: q.maxMarks,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const safeTotal = Math.max(1, totalPossible);
      const percentage = Math.min(100, Math.round((autoScore / safeTotal) * 100));
      const categoryScores: Record<string, number> = {};
      for (const cat of Object.keys(catPossible)) {
        categoryScores[cat] = Math.round(((catEarned[cat] || 0) / Math.max(1, catPossible[cat])) * 100);
      }

      await updateDoc(doc(db, 'assessment_attempts', activeAttemptId), {
        status: 'submitted',
        autoScore,
        finalScore: autoScore,
        maxMarks: safeTotal,
        percentage,
        categoryScores,
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const resId = makeSafeId('res');
      await setDoc(doc(db, 'assessment_results', resId), {
        attemptId: activeAttemptId,
        assessmentId: runningAssessment.id,
        assessmentTitle: runningAssessment.title,
        candidateId: userId,
        candidateName: effectiveCandidate.fullName,
        score: autoScore,
        maxMarks: safeTotal,
        percentage,
        passed: percentage >= Math.round((runningAssessment.passingMarks / runningAssessment.maxMarks) * 100),
        verificationMethod: 'auto_scored',
        evaluatorStatus: hasManualTasks ? 'pending' : 'not_required',
        feedback: hasManualTasks
          ? 'Objective questions scored automatically. Written and communication tasks hold a provisional score pending human evaluator review.'
          : 'All questions were objectively scored automatically.',
        categoryScores,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const passId = makeSafeId('pass');
      const today = new Date();
      const expiry = new Date(today);
      expiry.setFullYear(today.getFullYear() + 1);

      const assessmentDateStr = today.toISOString().split('T')[0];
      const recordHash = await computePassportHash({
        passportId: passId,
        candidateId: userId,
        assessmentId: runningAssessment.id,
        percentage,
        verificationMethod: 'auto_scored',
        verificationLevel: 2,
        assessmentDate: assessmentDateStr,
      });

      await setDoc(doc(db, 'skill_passports', passId), {
        candidateId: userId,
        candidateName: effectiveCandidate.fullName,
        assessmentId: runningAssessment.id,
        assessmentName: runningAssessment.title,
        skillCategory: runningAssessment.skillCategory || runningAssessment.jobRole,
        score: autoScore,
        maxMarks: safeTotal,
        percentage,
        assessmentDate: assessmentDateStr,
        expiryDate: expiry.toISOString().split('T')[0],
        verificationMethod: 'auto_scored',
        verificationLevel: 2,
        evaluatorStatus: hasManualTasks ? 'pending' : 'not_required',
        issuer: 'KaamProof Independent Assessment Platform',
        recordLabel: 'KaamProof Assessment Record',
        recordHash,
        evidenceSummary: `Completed ${runnerQuestions.length} practical items. Score reflects ${hasManualTasks ? 'automatic grading plus provisional response credit awaiting human evaluator review' : 'automated objective scoring'}.`,
        categoryScores,
        visibility: effectiveCandidate.visibility || 'employers_only',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'notifications'), {
        recipientId: userId,
        senderId: userId,
        type: 'assessment_complete',
        title: 'Skill Passport generated',
        body: `${runningAssessment.title}: ${percentage}% (Auto-scored${hasManualTasks ? ' · Human review pending' : ''}).`,
        read: false,
        createdAt: serverTimestamp(),
      });

      setRunningAssessment(null);
      setActiveAttemptId(null);
      onToast('success', `Assessment submitted! Skill Passport generated (${percentage}%).`);
      onSelectTab('passport');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to submit assessment.');
    } finally {
      setSubmittingTest(false);
    }
  };

  const handleEnableShareLink = async (p: SkillPassportDoc) => {
    try {
      const token = p.shareToken && !p.shareRevoked ? p.shareToken : generateShareToken();
      const level = p.verificationLevel ?? (p.verificationMethod === 'human_reviewed' ? 4 : 2);
      const safeLevel = Math.min(2, level); // Candidate-side creation rule safety cap when un-reviewed
      const hash = p.recordHash || await computePassportHash({
        passportId: p.id,
        candidateId: p.candidateId,
        assessmentId: p.assessmentId,
        percentage: p.percentage,
        verificationMethod: p.verificationMethod,
        verificationLevel: level,
        assessmentDate: p.assessmentDate,
      });

      await setDoc(doc(db, 'public_verifications', token), {
        passportId: p.id,
        candidateId: userId,
        candidateDisplayLabel: makeCandidatePublicLabel(p.candidateName || effectiveCandidate.fullName),
        assessmentName: p.assessmentName,
        skillCategory: p.skillCategory,
        percentage: p.percentage,
        verificationMethod: p.verificationMethod,
        verificationLevel: level > 2 ? safeLevel : level,
        evaluatorStatus: p.evaluatorStatus,
        assessmentDate: p.assessmentDate || new Date().toISOString().split('T')[0],
        expiryDate: p.expiryDate || '',
        issuer: p.issuer || 'KaamProof Independent Assessment Platform',
        recordLabel: p.recordLabel || 'KaamProof Assessment Record',
        recordHash: hash,
        revoked: false,
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'skill_passports', p.id), {
        shareToken: token,
        shareRevoked: false,
        recordHash: hash,
        updatedAt: serverTimestamp(),
      });

      onToast('success', 'Shareable verification link & QR code enabled (no PII exposed).');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to create shareable verification link.');
    }
  };

  const handleRevokeShareLink = async (p: SkillPassportDoc) => {
    if (!p.shareToken) return;
    try {
      const revokedAt = new Date().toISOString().split('T')[0];
      await updateDoc(doc(db, 'public_verifications', p.shareToken), {
        revoked: true,
        revokedAt,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'skill_passports', p.id), {
        shareRevoked: true,
        revokedAt,
        updatedAt: serverTimestamp(),
      });
      onToast('info', 'Public verification link revoked immediately.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to revoke link.');
    }
  };

  const handleCopyVerifyUrl = (token: string) => {
    const url = `${window.location.origin}/?verify=${encodeURIComponent(token)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => onToast('success', 'Verification link copied!')).catch(() => onToast('info', url));
    } else {
      onToast('info', url);
    }
  };

  const handleRequestReview = async (result: AssessmentResultDoc) => {
    try {
      await updateDoc(doc(db, 'assessment_results', result.id), {
        evaluatorStatus: 'review_requested',
        updatedAt: serverTimestamp(),
      });
      onToast('success', 'Human evaluator review requested.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not request review.');
    }
  };

  const handleApplyJob = async (job: JobDoc, matchScore: number, matchSummary: string) => {
    if (applications.some((a) => a.jobId === job.id && a.status !== 'withdrawn')) {
      onToast('info', 'You already have an active application for this vacancy.');
      return;
    }
    try {
      const appId = makeSafeId('app');
      await setDoc(doc(db, 'applications', appId), {
        jobId: job.id,
        jobTitle: job.title,
        employerId: job.employerId,
        employerOwnerId: job.ownerId,
        employerBrandName: job.employerBrandName || 'Employer',
        candidateId: userId,
        candidateName: effectiveCandidate.fullName,
        status: 'applied',
        matchScore,
        matchSummary: matchSummary.slice(0, 950),
        coverNote: coverNote.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        recipientId: job.ownerId,
        senderId: userId,
        type: 'system',
        title: 'New candidate application',
        body: `${effectiveCandidate.fullName} applied for ${job.title}.`,
        read: false,
        createdAt: serverTimestamp(),
      });
      setCoverNote('');
      setSelectedJobId(null);
      onToast('success', `Applied to ${job.title} for free!`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not submit application.');
    }
  };

  const confirmWithdrawApplication = async () => {
    if (!withdrawApp) return;
    setBusyAction(true);
    try {
      await updateDoc(doc(db, 'applications', withdrawApp.id), {
        status: 'withdrawn',
        updatedAt: serverTimestamp(),
      });
      setWithdrawApp(null);
      onToast('success', 'Application withdrawn.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not withdraw application.');
    } finally {
      setBusyAction(false);
    }
  };

  const confirmSyncInterviewToCalendar = async () => {
    if (!syncInterview) return;
    setBusyAction(true);
    try {
      const created = await createInterviewEvent({
        summary: `KaamProof Interview: ${syncInterview.jobTitle || 'Role'}`,
        description: `Candidate: ${syncInterview.candidateName || effectiveCandidate.fullName}\nMode: ${syncInterview.mode || 'video'}\nNotes: ${syncInterview.notes || 'Scheduled via KaamProof.'}`,
        location: syncInterview.locationOrLink || '',
        startIso: syncInterview.scheduledAt,
        durationMinutes: syncInterview.durationMinutes || 45,
      });
      await updateDoc(doc(db, 'interviews', syncInterview.id), {
        googleEventId: created.id,
        googleEventLink: created.htmlLink || '',
        updatedAt: serverTimestamp(),
      });
      setSyncInterview(null);
      onToast('success', 'Interview added to your Google Calendar (Asia/Kolkata).');
      await loadData();
    } catch (err) {
      if (err instanceof CalendarAuthError) {
        onToast('error', 'Please reconnect Google Calendar to sync this interview.');
      } else {
        onToast('error', err instanceof Error ? err.message : 'Failed to sync calendar event.');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleOfferDecision = async (offer: OfferDoc, status: 'accepted' | 'declined') => {
    try {
      await updateDoc(doc(db, 'offers', offer.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      onToast('success', `Offer ${status}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not update offer.');
    }
  };

  const handleEnrolModule = async (mod: TrainingModuleDoc) => {
    if (enrolments.some((e) => e.moduleId === mod.id)) {
      onToast('info', 'Already enrolled in this module.');
      return;
    }
    try {
      const enrId = makeSafeId('enr');
      await setDoc(doc(db, 'training_enrolments', enrId), {
        moduleId: mod.id,
        moduleTitle: mod.title,
        partnerId: mod.partnerId,
        candidateId: userId,
        candidateName: effectiveCandidate.fullName,
        status: 'enrolled',
        progressPercent: 10,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      onToast('success', `Enrolled in ${mod.title}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not enrol.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const skillsArr = editProfile.skillsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 25);
      const langsArr = editProfile.languagesText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10);
      const certsArr = editProfile.certificationsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12);
      const completion = Math.min(
        100,
        [editProfile.fullName, editProfile.city, editProfile.education, editProfile.headline, editProfile.workExperience, skillsArr.length > 0, langsArr.length > 0, editProfile.mobileNumber].filter(Boolean).length * 12 + 4,
      );

      await setDoc(
        doc(db, 'candidates', userId),
        {
          userId,
          fullName: editProfile.fullName,
          city: editProfile.city,
          state: editProfile.state,
          education: editProfile.education,
          experienceLevel: editProfile.experienceLevel,
          experienceYears: Number(editProfile.experienceYears),
          headline: editProfile.headline,
          skills: skillsArr,
          languages: langsArr,
          certifications: certsArr,
          expectedSalaryMin: Number(editProfile.expectedSalaryMin),
          expectedSalaryMax: Number(editProfile.expectedSalaryMax),
          availability: editProfile.availability,
          visibility: editProfile.visibility,
          workExperience: editProfile.workExperience,
          profileCompletion: completion,
          ...(profile ? {} : { createdAt: serverTimestamp() }),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      await setDoc(
        doc(db, 'candidates', userId, 'private', 'contact'),
        {
          userId,
          email: userEmail,
          mobileNumber: editProfile.mobileNumber,
          shareWithShortlisted: editProfile.visibility !== 'private',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      onToast('success', 'Profile and privacy preferences saved.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const handleResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const errMsg = validateResumeFile(file);
    if (errMsg) {
      onToast('error', errMsg);
      return;
    }
    try {
      await setDoc(
        doc(db, 'candidates', userId, 'private', 'contact'),
        {
          userId,
          email: userEmail,
          resumeFileName: file.name,
          resumeFileType: file.type || 'application/pdf',
          resumeFileSize: file.size,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      onToast('success', `Resume metadata saved privately: ${file.name}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to store resume metadata.');
    }
  };

  const handleGenerateGapAdvice = async () => {
    const latest = passports[0];
    if (!latest?.categoryScores) return;
    setAiBusy(true);
    try {
      const out = await draftAssessmentFeedbackAI({
        assessmentTitle: latest.assessmentName,
        categoryScores: latest.categoryScores,
      });
      setAiGapAdvice(out.feedback);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'AI explanation unavailable.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleGeneratePrep = async (jobTitle: string) => {
    setAiBusy(true);
    try {
      const out = await generateInterviewQuestionsAI({
        jobTitle,
        audience: 'candidate',
        skillGaps: skillGaps.map((g) => g.category),
      });
      setAiPrepQuestions(out.questions);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'AI interview prep unavailable.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleFeedbackRespond = async (fb: PerformanceFeedbackDoc, correction: boolean) => {
    const text = (selfAssessMap[fb.id] || '').trim();
    if (!text) {
      onToast('error', 'Write your self-assessment or response first.');
      return;
    }
    try {
      await updateDoc(doc(db, 'performance_feedback', fb.id), {
        employeeSelfAssessment: text,
        employeeResponse: text,
        correctionRequested: correction,
        status: correction ? 'correction_requested' : 'acknowledged',
        updatedAt: serverTimestamp(),
      });
      onToast('success', correction ? 'Correction request submitted.' : 'Response saved.');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not update feedback.');
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintText.trim()) return;
    try {
      await setDoc(doc(db, 'complaints', makeSafeId('cmp')), {
        reporterId: userId,
        reporterRole: 'candidate',
        category: complaintType,
        subject: STATUS_LABELS[complaintType] || complaintType,
        description: complaintText.trim().slice(0, 1900),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setComplaintText('');
      onToast('success', 'Request submitted to Super Admin queue.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to submit request.');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  // ── Active Assessment Runner ──
  if (runningAssessment) {
    const mins = Math.floor(secondsLeft / 60);
    const secs = String(secondsLeft % 60).padStart(2, '0');
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4 sticky top-16 z-20">
          <div>
            <h1 className="text-lg font-bold text-[#142B4A]">{runningAssessment.title}</h1>
            <p className="text-xs text-slate-500">
              {runnerQuestions.length} items · Max {runningAssessment.maxMarks} marks · Auto-saved locally until submission
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-sm font-bold text-[#142B4A] tabular-nums shrink-0">
            <Clock className="w-4 h-4 text-[#0D9488]" />
            {mins}:{secs}
          </div>
        </div>

        <div className="space-y-4">
          {runnerQuestions.map((q, idx) => (
            <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>Q{idx + 1} · {q.category} · {q.type.toUpperCase()}</span>
                <span className="font-mono tabular-nums">{q.maxMarks} marks</span>
              </div>
              <p className="mt-2.5 text-sm md:text-base font-semibold text-[#142B4A] leading-relaxed">{q.prompt}</p>

              {(q.type === 'mcq' || q.type === 'situational') && q.options ? (
                <div className="mt-4 space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = mcqAnswers[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#2563EB] bg-blue-50/70 text-[#142B4A] font-semibold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4">
                  <textarea
                    rows={4}
                    value={textAnswers[q.id] || ''}
                    onChange={(e) => setTextAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder={
                      q.type === 'communication'
                        ? 'Write your concise 30-second spoken pitch script / recorded task summary...'
                        : 'Write your structured practical response...'
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  {q.rubric && <p className="mt-2 text-xs text-slate-500">Evaluation rubric: {q.rubric}</p>}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <button
            onClick={() => setRunningAssessment(null)}
            className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Exit without submitting
          </button>
          <button
            onClick={handleSubmitAssessment}
            disabled={submittingTest}
            className="px-6 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            {submittingTest ? 'Scoring & generating passport...' : 'Submit assessment'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── DASHBOARD ── */}
      {activeTab === 'dashboard' && (
        <>
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-[#142B4A] min-h-[168px] flex items-end">
            <img
              src={ASSETS.candidateBanner}
              alt="Candidate desk workspace"
              className="absolute inset-0 w-full h-full object-cover opacity-50"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#142B4A]/95 via-[#142B4A]/75 to-transparent" />
            <div className="relative p-6 text-white max-w-2xl">
              <p className="text-xs text-teal-200 font-medium">Welcome back</p>
              <h1 className="mt-1 text-2xl font-bold">{effectiveCandidate.fullName}</h1>
              <p className="mt-1 text-sm text-slate-200">
                {effectiveCandidate.city}, {effectiveCandidate.state} · {effectiveCandidate.education} · Free candidate access
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Profile Completion" value={`${effectiveCandidate.profileCompletion ?? 50}%`} onClick={() => onSelectTab('profile')} />
            <StatTile label="Skill Passports" value={String(passports.length)} sub={passports[0] ? `Latest ${passports[0].percentage}%` : 'Start assessment'} onClick={() => onSelectTab('passport')} />
            <StatTile label="Active Applications" value={String(applications.filter((a) => a.status !== 'withdrawn').length)} onClick={() => onSelectTab('jobs')} />
            <StatTile label="Scheduled Interviews" value={String(interviews.filter((i) => i.status === 'scheduled').length)} onClick={() => onSelectTab('jobs')} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#142B4A]">Recommended vacancies</h2>
                <button onClick={() => onSelectTab('jobs')} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
                  View all
                </button>
              </div>
              {filteredJobs.length === 0 ? (
                <EmptyNote text="No published vacancies yet. Verified employers publish jobs here." actionLabel="Open Assessments" onAction={() => onSelectTab('assessments')} />
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {filteredJobs.slice(0, 3).map(({ job, match }) => (
                    <div key={job.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#142B4A] truncate">{job.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {job.employerBrandName} · {job.location} · {formatINR(job.salaryMin)}–{formatINR(job.salaryMax)}/mo
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedJobId(job.id);
                          onSelectTab('jobs');
                        }}
                        className="text-xs font-mono font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
                      >
                        {match.overallScore}% advisory fit
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#142B4A]">Skill gaps & learning</h2>
              {skillGaps.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">
                  {passports.length === 0
                    ? 'Complete the Field Sales Executive assessment to map your skill gaps and receive tailored training modules.'
                    : 'Great work — all assessed categories are at or above 75%.'}
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {skillGaps.map((g) => (
                    <div key={g.category} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2">
                      <span className="text-slate-700">{g.category}</span>
                      <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">{g.score}%</span>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => onSelectTab(passports.length === 0 ? 'assessments' : 'learning')}
                className="mt-4 w-full py-2.5 rounded-lg bg-[#142B4A] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                {passports.length === 0 ? 'Take Field Sales Assessment' : 'Browse Recommended Training'}
              </button>
            </div>
          </div>

          {offers.length > 0 && (
            <div className="bg-white border border-teal-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#142B4A]">Active offers</h2>
              <div className="mt-3 divide-y divide-slate-100">
                {offers.map((offer) => (
                  <div key={offer.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#142B4A]">{offer.jobTitle} · {offer.employerBrandName}</p>
                      <p className="text-xs text-slate-600 font-mono tabular-nums">
                        {formatINR(offer.annualCtcInr)}/year · Joining {formatDateShort(offer.joiningDate)} · {STATUS_LABELS[offer.status]}
                      </p>
                    </div>
                    {offer.status === 'issued' && (
                      <div className="flex gap-2">
                        <button onClick={() => handleOfferDecision(offer, 'declined')} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">Decline</button>
                        <button onClick={() => handleOfferDecision(offer, 'accepted')} className="px-4 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">Accept Offer</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ── ASSESSMENT CENTRE ── */}
      {activeTab === 'assessments' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A]">Assessment centre</h1>
            <p className="mt-1 text-sm text-slate-600">
              Practical, role-specific tests covering knowledge, situational judgement, written tasks, and communication scripts. Online tests indicate readiness and do not certify statutory qualifications.
            </p>
          </div>

          {assessments.length === 0 ? (
            <EmptyNote text="No published assessments found yet. A Super Admin can load the Field Sales Executive assessment." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {assessments.map((a) => {
                const count = questions.filter((q) => q.assessmentId === a.id).length;
                return (
                  <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
                    <p className="text-xs text-[#0D9488] font-semibold">{a.skillCategory || a.jobRole}</p>
                    <h2 className="mt-1 text-lg font-bold text-[#142B4A]">{a.title}</h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">{a.description}</p>
                    <p className="mt-4 text-xs text-slate-500 font-mono tabular-nums">
                      {a.durationMinutes} min · {a.maxMarks} marks · Pass {a.passingMarks} · {count} approved items
                    </p>
                    {a.categoryWeights && (
                      <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                        {Object.entries(a.categoryWeights).map(([k, v]) => (
                          <span key={k}>{k}: <strong className="font-mono tabular-nums">{v}%</strong></span>
                        ))}
                      </div>
                    )}
                    <button
                      onClick={() => handleStartAssessment(a)}
                      className="mt-5 w-full py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Start assessment
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {results.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#142B4A]">Completed assessment history</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4 font-semibold">Assessment</th>
                      <th className="py-2 pr-4 font-semibold">Score</th>
                      <th className="py-2 pr-4 font-semibold">Verification</th>
                      <th className="py-2 pr-4 font-semibold">Evaluator</th>
                      <th className="py-2 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {results.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-medium text-[#142B4A]">{r.assessmentTitle}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{r.score}/{r.maxMarks} ({r.percentage}%)</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">{STATUS_LABELS[r.verificationMethod]}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">{STATUS_LABELS[r.evaluatorStatus]}</td>
                        <td className="py-3 text-right">
                          {r.evaluatorStatus !== 'review_requested' && r.evaluatorStatus !== 'reviewed' && (
                            <button onClick={() => handleRequestReview(r)} className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer">
                              Request review
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SKILL PASSPORT ── */}
      {activeTab === 'passport' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 no-print">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Skill passport</h1>
              <p className="mt-1 text-sm text-slate-600">
                Portable evidence clearly marked as self-reported, auto-scored, or human-reviewed.
              </p>
            </div>
            {passports.length > 0 && (
              <div className="flex gap-2">
                <button
                  onClick={handleGenerateGapAdvice}
                  disabled={aiBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" />
                  {aiBusy ? 'Analysing...' : 'Explain skill gaps (AI)'}
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142B4A] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
            )}
          </div>

          {aiGapAdvice && (
            <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-5 text-sm text-[#142B4A]">
              <p className="text-xs font-semibold text-[#2563EB] mb-1">AI-assisted skill gap summary (advisory)</p>
              <p className="leading-relaxed whitespace-pre-line">{aiGapAdvice}</p>
            </div>
          )}

          {passports.length === 0 ? (
            <EmptyNote text="Complete an assessment to generate your first KaamProof Skill Passport." actionLabel="Open Assessment Centre" onAction={() => onSelectTab('assessments')} />
          ) : (
            passports.map((p) => {
              const lvl = getVerificationLevelInfo(p.verificationLevel ?? (p.verificationMethod === 'human_reviewed' ? 4 : 2));
              const verifyUrl = p.shareToken ? `${window.location.origin}/?verify=${encodeURIComponent(p.shareToken)}` : '';
              return (
                <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-[#0D9488]">
                          {p.recordLabel || (p.verificationMethod === 'human_reviewed' ? 'KaamProof Verified Skill Evidence' : 'KaamProof Assessment Record')}
                        </span>
                        <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${lvl.colorClass}`}>
                          {lvl.shortLabel}
                        </span>
                      </div>
                      <h2 className="mt-1 text-xl font-extrabold text-[#142B4A]">{p.assessmentName}</h2>
                      <p className="mt-1 text-xs text-slate-500 font-mono">
                        Holder: {p.candidateName || effectiveCandidate.fullName} · Assessed {p.assessmentDate || 'Today'} · Reassess by {p.expiryDate || '12 months'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Issuer: {p.issuer || 'KaamProof Independent Assessment Platform'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-extrabold text-[#142B4A] font-mono tabular-nums">{p.percentage}%</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {STATUS_LABELS[p.verificationMethod]} · Evaluator: {STATUS_LABELS[p.evaluatorStatus]}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7">
                      <h3 className="text-sm font-bold text-[#142B4A] mb-3">Category breakdown</h3>
                      <SkillScoreChart scores={p.categoryScores || {}} />
                    </div>
                    <div className="lg:col-span-5 space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-[#142B4A]">Evidence & verification note</h3>
                        <p className="mt-1 text-sm text-slate-600 leading-relaxed">{p.evidenceSummary}</p>
                        <p className="mt-2 text-xs text-slate-500">
                          {lvl.label}. Internal KaamProof levels are <strong>not</strong> NSDC certificates, NCVET qualifications, or national framework levels.
                        </p>
                      </div>

                      {/* QR Code & Revocable Share Control */}
                      <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 space-y-3 no-print">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#142B4A] inline-flex items-center gap-1.5">
                            <QrCode className="w-4 h-4 text-[#0D9488]" /> Privacy-Controlled Verification Link
                          </span>
                          {p.shareToken && !p.shareRevoked && (
                            <span className="text-[10px] font-semibold text-[#0D9488]">Active</span>
                          )}
                          {p.shareRevoked && (
                            <span className="text-[10px] font-semibold text-red-700">Revoked</span>
                          )}
                        </div>

                        {p.shareToken && !p.shareRevoked ? (
                          <div className="flex flex-col sm:flex-row items-center gap-4">
                            <div className="p-2 bg-white border border-slate-200 rounded-lg shrink-0">
                              <QRCodeSVG value={verifyUrl} size={96} level="M" />
                            </div>
                            <div className="space-y-2 min-w-0 flex-1 w-full">
                              <p className="text-[11px] font-mono text-slate-600 break-all bg-white border border-slate-200 rounded p-2">
                                {p.shareToken}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={() => handleCopyVerifyUrl(p.shareToken!)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#142B4A] text-white text-xs font-semibold cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" /> Copy Link
                                </button>
                                <button
                                  onClick={() => handleRevokeShareLink(p)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold cursor-pointer"
                                >
                                  <Ban className="w-3 h-3" /> Revoke
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-xs text-slate-600">
                              Generate a shareable link and QR code that proves this record exists without exposing your phone, email, or resume.
                            </p>
                            <button
                              onClick={() => handleEnableShareLink(p)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" /> {p.shareRevoked ? 'Re-enable New Share Link' : 'Generate Share Link & QR'}
                            </button>
                          </div>
                        )}
                      </div>

                      {p.recordHash && (
                        <p className="text-[10px] font-mono text-slate-400 break-all">
                          SHA-256: {p.recordHash}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── JOB MARKETPLACE ── */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A]">Job marketplace</h1>
              <p className="mt-1 text-sm text-slate-600">
                Free applications to verified employers. Match indices are transparent and advisory — never automated rejections.
              </p>
            </div>
            <button
              onClick={handleLoadCalendarEvents}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#0D9488]" />
              Refresh Google Calendar
            </button>
          </div>

          {calendarError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
              <span>{calendarError}</span>
              <button onClick={onReconnectCalendar} className="px-3 py-1.5 rounded-lg bg-[#142B4A] text-white font-semibold cursor-pointer">
                Reconnect Google
              </button>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3" />
              <input
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search role, company, or skill..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </label>
            <select value={jobCityFilter} onChange={(e) => setJobCityFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white">
              <option value="All">All locations</option>
              {INDIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={jobMinSalary} onChange={(e) => setJobMinSalary(Number(e.target.value))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white">
              <option value={0}>Any monthly salary</option>
              <option value={20000}>₹20,000+ / month</option>
              <option value={30000}>₹30,000+ / month</option>
              <option value={40000}>₹40,000+ / month</option>
            </select>
          </div>

          <div className="space-y-4">
            {filteredJobs.map(({ job, match }) => {
              const existingApp = applications.find((a) => a.jobId === job.id && a.status !== 'withdrawn');
              const isOpen = selectedJobId === job.id;
              return (
                <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500">{job.employerBrandName} · {job.department || job.industry}</p>
                      <h2 className="mt-0.5 text-lg font-bold text-[#142B4A]">{job.title}</h2>
                      <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                        {job.location} · {formatINR(job.salaryMin)}–{formatINR(job.salaryMax)}/mo · {job.minExperienceYears ?? 0}+ yrs · {job.openings ?? 1} openings
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-extrabold text-[#0D9488] font-mono tabular-nums">{match.overallScore}%</p>
                      <p className="text-[11px] text-slate-500">Advisory compatibility</p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-700 leading-relaxed">{job.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    Skills: {(job.requiredSkills ?? []).join(' · ') || 'Role fundamentals'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => setSelectedJobId(isOpen ? null : job.id)}
                      className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {isOpen ? 'Hide compatibility details' : 'View compatibility & apply'}
                    </button>
                    {existingApp ? (
                      <span className="text-xs font-semibold text-[#0D9488] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Status: {STATUS_LABELS[existingApp.status]}
                      </span>
                    ) : null}
                    <button
                      onClick={() => handleGeneratePrep(job.title)}
                      disabled={aiBusy}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#142B4A] cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" /> Interview prep (AI)
                    </button>
                  </div>

                  {isOpen && (
                    <div className="mt-5 pt-5 border-t border-slate-200 space-y-4">
                      <p className="text-xs text-slate-600">{match.summary}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {match.factors.map((f) => (
                          <div key={f.key} className="border border-slate-100 rounded-lg p-3 bg-[#F7F9FC]">
                            <div className="flex items-center justify-between text-xs font-semibold text-[#142B4A]">
                              <span>{f.label} ({f.weight}%)</span>
                              <span className={`font-mono tabular-nums ${f.status === 'met' ? 'text-[#0D9488]' : f.status === 'missing' ? 'text-slate-500' : 'text-amber-700'}`}>
                                {f.status === 'missing' ? 'Missing' : `${f.score}%`}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-600 leading-snug">{f.detail}</p>
                          </div>
                        ))}
                      </div>

                      {!existingApp && (
                        <div className="space-y-3 pt-2">
                          <textarea
                            rows={2}
                            value={coverNote}
                            onChange={(e) => setCoverNote(e.target.value)}
                            placeholder="Optional short note about your relevant territory or practical work..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                          <button
                            onClick={() => handleApplyJob(job, match.overallScore, match.summary)}
                            className="px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
                          >
                            Apply for free
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {aiPrepQuestions.length > 0 && (
            <div className="bg-white border border-blue-200 rounded-xl p-6">
              <h3 className="text-sm font-bold text-[#142B4A]">AI-assisted interview preparation questions</h3>
              <ol className="mt-3 space-y-2 text-sm text-slate-700 list-decimal list-inside">
                {aiPrepQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ol>
            </div>
          )}

          {/* My Applications & Interviews */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#142B4A]">Application tracker</h2>
              {applications.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">You have not applied to any vacancies yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {applications.map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#142B4A] truncate">{a.jobTitle}</p>
                        <p className="text-xs text-slate-500">{a.employerBrandName} · {STATUS_LABELS[a.status]}</p>
                      </div>
                      {a.status !== 'withdrawn' && a.status !== 'joined' && (
                        <button onClick={() => setWithdrawApp(a)} className="text-xs font-semibold text-red-600 hover:underline shrink-0 cursor-pointer">
                          Withdraw
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-[#142B4A]">Interviews & Google Calendar</h2>
              {interviews.length === 0 && calendarEvents.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No interviews scheduled yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {interviews.map((iv) => (
                    <div key={iv.id} className="py-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#142B4A]">{iv.jobTitle}</p>
                        <p className="text-xs text-slate-500 font-mono">{formatIST(iv.scheduledAt)} · {iv.mode}</p>
                      </div>
                      {iv.googleEventLink ? (
                        <a href={iv.googleEventLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline">
                          Calendar <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <button onClick={() => setSyncInterview(iv)} className="text-xs font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer">
                          Add to Calendar
                        </button>
                      )}
                    </div>
                  ))}
                  {calendarEvents.map((ev) => (
                    <div key={ev.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-slate-700 truncate">{ev.summary}</span>
                      <span className="font-mono text-slate-500 shrink-0">{formatIST(ev.start?.dateTime || ev.start?.date)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── LEARNING & 30/60/90 REVIEWS ── */}
      {activeTab === 'learning' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A]">Recommended training & post-hiring feedback</h1>
            <p className="mt-1 text-sm text-slate-600">
              Training modules address specific assessment gaps. Post-hiring reviews allow your response and correction requests.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendedModules.map((m) => {
              const enrolled = enrolments.find((e) => e.moduleId === m.id);
              return (
                <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
                  <p className="text-xs font-semibold text-[#0D9488]">{m.skillCategory}</p>
                  <h2 className="mt-1 text-base font-bold text-[#142B4A]">{m.title}</h2>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed flex-1">{m.description}</p>
                  <p className="mt-3 text-xs text-slate-500 font-mono">{m.durationHours ?? 4} hrs · {m.partnerName}</p>
                  <button
                    onClick={() => handleEnrolModule(m)}
                    disabled={Boolean(enrolled)}
                    className={`mt-4 w-full py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      enrolled ? 'bg-slate-100 text-slate-600 cursor-default' : 'bg-[#142B4A] text-white hover:bg-[#1E3A5F]'
                    }`}
                  >
                    {enrolled ? `Enrolled (${STATUS_LABELS[enrolled.status]})` : 'Enrol free'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#142B4A]">30 / 60 / 90-day post-hiring reviews</h2>
            {feedbacks.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No post-hiring reviews have been initiated for you yet.</p>
            ) : (
              <div className="mt-4 space-y-4">
                {feedbacks.map((fb) => (
                  <div key={fb.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#142B4A]">{STATUS_LABELS[fb.milestone]}</span>
                      <span className="text-xs text-slate-500">{STATUS_LABELS[fb.status]}</span>
                    </div>
                    {fb.managerFeedback && <p className="text-sm text-slate-700">{fb.managerFeedback}</p>}
                    <textarea
                      rows={2}
                      value={selfAssessMap[fb.id] ?? fb.employeeSelfAssessment ?? ''}
                      onChange={(e) => setSelfAssessMap((p) => ({ ...p, [fb.id]: e.target.value }))}
                      placeholder="Add your self-assessment or context response..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleFeedbackRespond(fb, false)} className="px-4 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer">
                        Submit self-assessment
                      </button>
                      <button onClick={() => handleFeedbackRespond(fb, true)} className="px-4 py-1.5 rounded-lg border border-amber-300 text-amber-800 text-xs font-semibold cursor-pointer">
                        Request correction
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── PROFILE & DPDP PRIVACY ── */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveProfile} className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#142B4A]">Candidate profile</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs font-semibold text-slate-700">
                Full name
                <input required value={editProfile.fullName} onChange={(e) => setEditProfile((p) => ({ ...p, fullName: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Private mobile number
                <input value={editProfile.mobileNumber} onChange={(e) => setEditProfile((p) => ({ ...p, mobileNumber: e.target.value }))} placeholder="+91 98XXXXXXXX" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                City
                <select value={editProfile.city} onChange={(e) => setEditProfile((p) => ({ ...p, city: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  {INDIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                State
                <select value={editProfile.state} onChange={(e) => setEditProfile((p) => ({ ...p, state: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Education
                <input value={editProfile.education} onChange={(e) => setEditProfile((p) => ({ ...p, education: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Experience (years)
                <input type="number" min={0} step="0.5" value={editProfile.experienceYears} onChange={(e) => setEditProfile((p) => ({ ...p, experienceYears: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Expected salary min (₹/mo)
                <input type="number" min={0} value={editProfile.expectedSalaryMin} onChange={(e) => setEditProfile((p) => ({ ...p, expectedSalaryMin: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Expected salary max (₹/mo)
                <input type="number" min={0} value={editProfile.expectedSalaryMax} onChange={(e) => setEditProfile((p) => ({ ...p, expectedSalaryMax: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Availability
                <select value={editProfile.availability} onChange={(e) => setEditProfile((p) => ({ ...p, availability: e.target.value as CandidateDoc['availability'] }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  <option value="immediate">Immediate</option>
                  <option value="15_days">15 days</option>
                  <option value="30_days">30 days</option>
                  <option value="60_days">60 days</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Profile visibility
                <select value={editProfile.visibility} onChange={(e) => setEditProfile((p) => ({ ...p, visibility: e.target.value as CandidateDoc['visibility'] }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                  <option value="employers_only">Verified employers only</option>
                  <option value="public">Discoverable across platform</option>
                  <option value="private">Private (only applications)</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">
              Skills (comma-separated)
              <input value={editProfile.skillsText} onChange={(e) => setEditProfile((p) => ({ ...p, skillsText: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Languages (comma-separated)
              <input value={editProfile.languagesText} onChange={(e) => setEditProfile((p) => ({ ...p, languagesText: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Work experience summary
              <textarea rows={3} value={editProfile.workExperience} onChange={(e) => setEditProfile((p) => ({ ...p, workExperience: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer">
              Save profile
            </button>
          </form>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#142B4A]">Private resume document</h2>
              <p className="text-xs text-slate-600">PDF, DOC, or DOCX up to 5 MB. Metadata is isolated from public discovery.</p>
              {privateInfo?.resumeFileName && (
                <p className="text-xs font-mono text-[#0D9488] break-all">Current: {privateInfo.resumeFileName}</p>
              )}
              <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeSelect} className="text-xs block w-full text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-xs file:font-semibold file:text-[#142B4A]" />
            </div>

            <form onSubmit={handleSubmitComplaint} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#142B4A]">DPDP data & grievance request</h2>
              <select value={complaintType} onChange={(e) => setComplaintType(e.target.value as typeof complaintType)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
                <option value="data_correction">Data correction request</option>
                <option value="data_deletion">Account / data deletion request</option>
                <option value="candidate_complaint">Report a concern / complaint</option>
              </select>
              <textarea rows={3} value={complaintText} onChange={(e) => setComplaintText(e.target.value)} placeholder="Describe your request..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              <button type="submit" className="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] hover:bg-slate-50 cursor-pointer">
                Submit request
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={Boolean(withdrawApp)}
        title="Withdraw application?"
        description={`Withdraw your application for ${withdrawApp?.jobTitle || 'this role'}? This closes your current application status.`}
        confirmLabel="Withdraw"
        variant="danger"
        busy={busyAction}
        onConfirm={confirmWithdrawApplication}
        onCancel={() => setWithdrawApp(null)}
      />

      <ConfirmDialog
        open={Boolean(syncInterview)}
        title="Add interview to Google Calendar?"
        description={`Create an event on your Google Calendar for ${syncInterview?.jobTitle || 'this interview'} on ${formatIST(syncInterview?.scheduledAt)} with reminders enabled.`}
        confirmLabel="Add to Calendar"
        busy={busyAction}
        onConfirm={confirmSyncInterviewToCalendar}
        onCancel={() => setSyncInterview(null)}
      />
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string; sub?: string; onClick?: () => void }> = ({ label, value, sub, onClick }) => (
  <button onClick={onClick} className="bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-[#2563EB] transition-colors cursor-pointer">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-extrabold text-[#142B4A] font-mono tabular-nums">{value}</p>
    {sub && <p className="mt-0.5 text-[11px] text-[#0D9488] font-medium">{sub}</p>}
  </button>
);

const EmptyNote: React.FC<{ text: string; actionLabel?: string; onAction?: () => void }> = ({ text, actionLabel, onAction }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
    <AlertCircle className="w-6 h-6 text-slate-400 mx-auto mb-2" />
    <p className="text-sm text-slate-600">{text}</p>
    {actionLabel && onAction && (
      <button onClick={onAction} className="mt-4 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer">
        {actionLabel}
      </button>
    )}
  </div>
);
