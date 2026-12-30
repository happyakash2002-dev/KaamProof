export type UserRole =
  | 'candidate'
  | 'employer_owner'
  | 'employer_recruiter'
  | 'training_partner'
  | 'evaluator'
  | 'super_admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type VerificationMethod = 'self_reported' | 'auto_scored' | 'human_reviewed';
export type EvaluatorStatus = 'not_required' | 'pending' | 'reviewed' | 'review_requested';

export type ApplicationStatus =
  | 'applied'
  | 'screening'
  | 'shortlisted'
  | 'interview_scheduled'
  | 'selected'
  | 'rejected'
  | 'offer_issued'
  | 'joined'
  | 'withdrawn'
  | 'on_hold';

export type PlanId = 'free_trial' | 'starter' | 'growth' | 'enterprise';

export interface MatchingWeights {
  skills: number;
  assessment: number;
  location: number;
  experience: number;
  salary: number;
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  skills: 40,
  assessment: 25,
  location: 15,
  experience: 10,
  salary: 10,
};

export const FIELD_SALES_WEIGHTS: Record<string, number> = {
  'Product Knowledge': 20,
  Communication: 20,
  'Sales Negotiation': 25,
  'Market Understanding': 20,
  'Reporting and Discipline': 15,
};

export const INDIAN_STATES = [
  'Maharashtra', 'Karnataka', 'Delhi NCR', 'Tamil Nadu', 'Telangana',
  'Gujarat', 'West Bengal', 'Uttar Pradesh', 'Rajasthan', 'Kerala',
  'Madhya Pradesh', 'Punjab', 'Haryana', 'Bihar', 'Odisha',
];

export const INDIAN_CITIES = [
  'Mumbai', 'Pune', 'Bengaluru', 'Delhi', 'Gurugram', 'Noida',
  'Hyderabad', 'Chennai', 'Ahmedabad', 'Surat', 'Kolkata', 'Jaipur',
  'Lucknow', 'Kochi', 'Indore', 'Nagpur', 'Patna', 'Bhubaneswar',
];

export const EMPLOYER_PLANS: Array<{
  id: PlanId;
  name: string;
  tagline: string;
  monthlyInr: number;
  jobLimit: number;
  candidateViews: string;
  features: string[];
}> = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For growing regional sales teams',
    monthlyInr: 1999,
    jobLimit: 5,
    candidateViews: 'Up to 50 skill passports / month',
    features: [
      'Up to 5 active verified vacancies',
      'Transparent job matching breakdown',
      'Google Calendar interview sync',
      '30/60/90-day feedback forms',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'For multi-city hiring operations',
    monthlyInr: 4999,
    jobLimit: 25,
    candidateViews: 'Unlimited skill passport views',
    features: [
      'Up to 25 active verified vacancies',
      'Custom matching weights per role',
      'AI-assisted JD & interview drafts',
      'Recruiter seats & pipeline analytics',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For national field workforces',
    monthlyInr: 0,
    jobLimit: 999,
    candidateViews: 'Custom API & dedicated evaluators',
    features: [
      'Unlimited vacancies & locations',
      'Custom role assessment blueprints',
      'Dedicated human evaluator SLA',
      'GST invoicing & custom contracts',
    ],
  },
];

export const APPLICATION_PIPELINE: Array<{ value: ApplicationStatus; label: string }> = [
  { value: 'applied', label: 'Applied' },
  { value: 'screening', label: 'Screening' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview_scheduled', label: 'Interview Scheduled' },
  { value: 'selected', label: 'Selected' },
  { value: 'offer_issued', label: 'Offer Issued' },
  { value: 'joined', label: 'Joined' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

export const STATUS_LABELS: Record<string, string> = {
  applied: 'Applied',
  screening: 'Screening',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview Scheduled',
  selected: 'Selected',
  rejected: 'Rejected',
  offer_issued: 'Offer Issued',
  joined: 'Joined',
  withdrawn: 'Withdrawn',
  on_hold: 'On Hold',
  pending: 'Pending Review',
  verified: 'Verified',
  approved: 'Approved',
  suspended: 'Suspended',
  draft: 'Draft',
  published: 'Published',
  paused: 'Paused',
  closed: 'Closed',
  pending_moderation: 'Pending Moderation',
  self_reported: 'Self-reported',
  auto_scored: 'Auto-scored',
  human_reviewed: 'Human-reviewed',
  not_required: 'Not required',
  reviewed: 'Reviewed',
  review_requested: 'Review requested',
  in_progress: 'In Progress',
  submitted: 'Submitted',
  evaluated: 'Evaluated',
  not_started: 'Not Started',
  pending_review: 'Pending Review',
  enrolled: 'Enrolled',
  completed: 'Completed',
  retest_recommended: 'Retest Recommended',
  '30_day': '30-Day Review',
  '60_day': '60-Day Review',
  '90_day': '90-Day Review',
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIST(isoOrDate: unknown): string {
  if (!isoOrDate) return '—';
  let date: Date | null = null;
  if (typeof isoOrDate === 'string' || typeof isoOrDate === 'number') {
    date = new Date(isoOrDate);
  } else if (typeof isoOrDate === 'object' && isoOrDate !== null && 'toDate' in isoOrDate && typeof (isoOrDate as { toDate: () => Date }).toDate === 'function') {
    date = (isoOrDate as { toDate: () => Date }).toDate();
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }) + ' IST';
}

export function formatDateShort(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'string' || typeof value === 'number') date = new Date(value);
  else if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  }
  if (!date || Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export interface UserDoc {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'active' | 'pending' | 'suspended' | 'deletion_requested';
  employerId?: string;
  partnerId?: string;
  photoURL?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CandidateDoc {
  id: string;
  userId: string;
  fullName: string;
  city: string;
  state: string;
  education: string;
  experienceLevel: 'fresher' | '0_1_years' | '1_3_years' | '3_5_years' | '5_plus_years';
  experienceYears?: number;
  headline?: string;
  preferredCategories?: string[];
  preferredLocations?: string[];
  skills?: string[];
  languages?: string[];
  certifications?: string[];
  expectedSalaryMin?: number;
  expectedSalaryMax?: number;
  availability: 'immediate' | '15_days' | '30_days' | '60_days';
  visibility: 'employers_only' | 'public' | 'private';
  profileCompletion?: number;
  verifiedSkillScore?: number;
  assessmentStatus?: 'not_started' | 'in_progress' | 'pending_review' | 'verified';
  workExperience?: string;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CandidatePrivateDoc {
  userId: string;
  email: string;
  mobileNumber?: string;
  resumeFileName?: string;
  resumeFileType?: string;
  resumeFileSize?: number;
  shareWithShortlisted?: boolean;
  updatedAt?: unknown;
}

export interface EmployerDoc {
  id: string;
  ownerId: string;
  legalName: string;
  brandName: string;
  industry: string;
  companySize: '1_10' | '11_50' | '51_200' | '201_500' | '500_plus';
  registeredLocation: string;
  businessEmail: string;
  contactPerson: string;
  verificationDocName?: string;
  gstNumber?: string;
  verificationStatus: VerificationStatus;
  verificationNotes?: string;
  planId?: PlanId;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrainingPartnerDoc {
  id: string;
  ownerId: string;
  organisationName: string;
  accreditationBody?: string;
  location: string;
  contactEmail: string;
  specialisations?: string[];
  approvalStatus: ApprovalStatus;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobDoc {
  id: string;
  employerId: string;
  ownerId: string;
  employerBrandName?: string;
  title: string;
  department?: string;
  industry?: string;
  description?: string;
  requiredEducation?: string;
  minExperienceYears?: number;
  location: string;
  state?: string;
  salaryMin: number;
  salaryMax: number;
  employmentType: 'full_time' | 'part_time' | 'contract' | 'field_commission';
  requiredSkills?: string[];
  assessmentId?: string;
  minAssessmentScore?: number;
  deadline?: string;
  openings?: number;
  matchingWeights?: MatchingWeights;
  status: 'draft' | 'pending_moderation' | 'published' | 'paused' | 'closed';
  aiAssisted?: boolean;
  humanApproved?: boolean;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentDoc {
  id: string;
  title: string;
  jobRole: string;
  skillCategory?: string;
  description?: string;
  durationMinutes: number;
  maxMarks: number;
  passingMarks: number;
  attemptLimit?: number;
  requiresEvaluator?: boolean;
  categoryWeights?: Record<string, number>;
  status: 'draft' | 'published' | 'archived';
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentQuestionDoc {
  id: string;
  assessmentId: string;
  category: string;
  type: 'mcq' | 'situational' | 'written' | 'practical' | 'communication';
  prompt: string;
  options?: string[];
  correctIndex?: number;
  rubric?: string;
  maxMarks: number;
  approved: boolean;
  aiDrafted?: boolean;
  isSample?: boolean;
  createdAt?: unknown;
}

export interface AssessmentAttemptDoc {
  id: string;
  assessmentId: string;
  assessmentTitle?: string;
  candidateId: string;
  candidateName?: string;
  evaluatorId?: string;
  status: 'in_progress' | 'submitted' | 'review_requested' | 'evaluated';
  autoScore?: number;
  finalScore?: number;
  maxMarks?: number;
  percentage?: number;
  categoryScores?: Record<string, number>;
  startedAt?: unknown;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentResultDoc {
  id: string;
  attemptId: string;
  assessmentId: string;
  assessmentTitle?: string;
  candidateId: string;
  candidateName?: string;
  score: number;
  maxMarks: number;
  percentage: number;
  passed?: boolean;
  verificationMethod: VerificationMethod;
  evaluatorStatus: EvaluatorStatus;
  evaluatorId?: string;
  feedback?: string;
  aiDraftedFeedback?: boolean;
  categoryScores?: Record<string, number>;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillPassportDoc {
  id: string;
  candidateId: string;
  candidateName?: string;
  assessmentId: string;
  assessmentName: string;
  skillCategory: string;
  score: number;
  maxMarks?: number;
  percentage: number;
  assessmentDate?: string;
  expiryDate?: string;
  verificationMethod: VerificationMethod;
  evaluatorStatus: EvaluatorStatus;
  evidenceSummary?: string;
  categoryScores?: Record<string, number>;
  visibility?: 'employers_only' | 'public' | 'private';
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrainingModuleDoc {
  id: string;
  partnerId: string;
  ownerId: string;
  partnerName?: string;
  title: string;
  skillCategory: string;
  description?: string;
  assignmentPrompt?: string;
  durationHours?: number;
  targetScoreGap?: number;
  status: 'draft' | 'published' | 'archived';
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrainingEnrolmentDoc {
  id: string;
  moduleId: string;
  moduleTitle?: string;
  partnerId: string;
  candidateId: string;
  candidateName?: string;
  status: 'enrolled' | 'in_progress' | 'completed' | 'retest_recommended';
  progressPercent?: number;
  assignmentNotes?: string;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApplicationDoc {
  id: string;
  jobId: string;
  jobTitle?: string;
  employerId: string;
  employerOwnerId: string;
  employerBrandName?: string;
  candidateId: string;
  candidateName?: string;
  status: ApplicationStatus;
  matchScore?: number;
  matchSummary?: string;
  rejectionReason?: string;
  infoRequest?: string;
  infoResponse?: string;
  interviewFeedback?: string;
  coverNote?: string;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InterviewDoc {
  id: string;
  applicationId: string;
  jobId?: string;
  jobTitle?: string;
  employerId: string;
  employerOwnerId: string;
  candidateId: string;
  candidateName?: string;
  scheduledAt: string;
  durationMinutes?: number;
  timezone: string;
  mode?: 'video' | 'in_person' | 'phone';
  locationOrLink?: string;
  notes?: string;
  googleEventId?: string;
  googleEventLink?: string;
  status: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled';
  feedback?: string;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfferDoc {
  id: string;
  applicationId: string;
  jobId?: string;
  jobTitle?: string;
  employerId: string;
  employerOwnerId: string;
  employerBrandName?: string;
  candidateId: string;
  candidateName?: string;
  annualCtcInr: number;
  joiningDate: string;
  workLocation?: string;
  terms?: string;
  status: 'issued' | 'accepted' | 'declined' | 'joined' | 'revoked';
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmploymentRecordDoc {
  id: string;
  offerId?: string;
  applicationId?: string;
  employerId: string;
  employerOwnerId: string;
  employerBrandName?: string;
  candidateId: string;
  candidateName?: string;
  roleTitle: string;
  joinedDate: string;
  status: 'active' | 'completed' | 'exited';
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PerformanceFeedbackDoc {
  id: string;
  employmentId: string;
  employerId: string;
  employerOwnerId: string;
  candidateId: string;
  candidateName?: string;
  milestone: '30_day' | '60_day' | '90_day';
  ratings?: {
    taskCompletion?: number;
    productKnowledge?: number;
    communication?: number;
    customerHandling?: number;
    attendance?: number;
  };
  managerFeedback?: string;
  employeeSelfAssessment?: string;
  employeeResponse?: string;
  correctionRequested?: boolean;
  status: 'initiated' | 'submitted' | 'acknowledged' | 'correction_requested';
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionDoc {
  id: string;
  employerId: string;
  ownerId: string;
  planId: PlanId;
  planName?: string;
  amountInr: number;
  status: 'active' | 'past_due' | 'cancelled' | 'pending';
  jobLimit?: number;
  billingCycle?: 'monthly' | 'annual' | 'custom';
  currentPeriodEnd?: string;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentDoc {
  id: string;
  employerId: string;
  ownerId: string;
  subscriptionId?: string;
  orderId: string;
  paymentId?: string;
  invoiceNumber?: string;
  amountInr: number;
  currency: 'INR';
  status: 'created' | 'verified' | 'failed' | 'refund_requested' | 'refunded';
  mode: 'razorpay_test' | 'development_simulation';
  refundReason?: string;
  isSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationDoc {
  id: string;
  recipientId: string;
  senderId?: string;
  type:
    | 'assessment_invite'
    | 'assessment_complete'
    | 'shortlisted'
    | 'interview_invite'
    | 'interview_reminder'
    | 'selection'
    | 'offer'
    | 'joining'
    | 'feedback'
    | 'verification'
    | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAt?: unknown;
}

export interface ComplaintDoc {
  id: string;
  reporterId: string;
  reporterRole?: string;
  category: 'candidate_complaint' | 'employer_complaint' | 'data_deletion' | 'data_correction' | 'assessment_dispute';
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'dismissed';
  resolution?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogDoc {
  id: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export const ASSETS = {
  heroBanner: '/src/assets/images/hero_kaamproof_connect_1798636745844.jpg',
  candidateBanner: '/src/assets/images/portal_candidate_banner_1798636745385.jpg',
  avatarCandidate: '/src/assets/images/avatar_candidate_1798636745854.jpg',
  avatarEmployer: '/src/assets/images/avatar_employer_1798636745728.jpg',
  avatarEvaluator: '/src/assets/images/avatar_evaluator_1798636746121.jpg',
};
