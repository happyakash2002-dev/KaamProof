import { InstitutionalDoc } from '../types/kaamproof';

export const DEFAULT_INSTITUTIONAL_DOCS: InstitutionalDoc[] = [
  {
    slug: 'company_platform_overview',
    title: 'Company and Platform Overview',
    category: 'Overview',
    status: 'draft',
    featureScope: 'existing',
    version: '2.0-draft',
    body: `KAAMPROOF — Company and Platform Overview
Tagline: Verified Skills. Better Hiring. Real Careers.
Status: Independent private-sector technology platform (no official government affiliation or approval).

1. Purpose
KaamProof is an India-first skill verification and recruitment linkage platform designed to bridge the gap between practical candidate capability and employer hiring requirements.

2. Currently Implemented Capabilities
- Four role-based portals (Candidate, Employer, Training Partner, Super Admin) plus an Evaluator grading workspace.
- Google Sign-In authentication with strict role separation and Cloud Firestore security rules.
- Field Sales Executive practical assessment blueprint (MCQ, situational judgement, written negotiation, communication tasks).
- Digital Skill Passport with 5 internal verification levels, SHA-256 integrity hashing, revocable share tokens, and QR codes.
- Transparent weighted job matching engine (40% skills, 25% assessment, 15% location, 10% experience, 10% salary by default).
- Google Calendar interview scheduling in Asia/Kolkata (IST), offer management, joining confirmation, and 30/60/90-day feedback.
- Employer billing interface in INR with server-side HMAC verification (currently running in development-mode simulation unless live Razorpay credentials are configured).

3. Proposed Capabilities (Subject to Institutional Collaboration)
- Integration exploration with national digital skill infrastructure following formal authorisation.
- Co-developed Sector Skill Council assessment rubrics and joint regional pilot execution in Uttarakhand.`,
  },
  {
    slug: 'executive_summary',
    title: 'Executive Summary',
    category: 'Overview',
    status: 'draft',
    featureScope: 'mixed',
    version: '2.0-draft',
    body: `KAAMPROOF 2.0 — Executive Summary

Problem Statement:
Employers across Indian frontline sales, retail, and customer-facing sectors face high interview drop-offs and early attrition because CVs rarely demonstrate real job readiness. Candidates with strong practical skills struggle to stand out without formal credentials.

Proposed Solution:
KaamProof links candidates, training partners, evaluators, and employers on one evidence-based workflow:
Candidate Registration -> Practical Assessment -> Verified Skill Evidence (Skill Passport) -> Transparent Job Matching -> Interview & Offer -> Employer-Confirmed Joining -> 30/60/90-Day Retention Feedback.

Independent Positioning:
KaamProof is a private-sector platform seeking dialogue with NSDC, MSDE, Sector Skill Councils, and training organisations. It does not hold or claim government certification, affiliation, or funding.

Key Principles:
- Basic candidate registration, assessments, and job applications remain free during the initial pilot.
- No unexplained AI hiring rejections; human approval gates govern assessment questions, scoring, and shortlisting.
- Aggregated, anonymised institutional impact reporting; registrations are never counted as placements.`,
  },
  {
    slug: 'government_collaboration_proposal',
    title: 'Government Collaboration Proposal',
    category: 'Collaboration',
    status: 'draft',
    featureScope: 'proposed',
    version: '2.0-draft',
    body: `Government Collaboration Proposal (Discussion Draft)

Disclaimer: This document is a proposal for exploratory discussions only. No government agency has endorsed, approved, or contracted KaamProof.

Proposed Collaboration Pillars:
1. Practical Skill Assessment Infrastructure — Complement existing classroom and online training with role-specific practical tasks and human evaluator reviews.
2. Evidence-Based Skill Passport — Give candidates a portable, privacy-controlled, QR-verifiable summary of practical performance clearly distinguished from national statutory qualifications.
3. Employer Demand Mapping — Capture real competency gaps from verified Indian employers across frontline sales and service roles.
4. Placement & Retention Measurement — Track self-reported, employer-confirmed, and independently verified employment outcomes alongside 30/60/90-day retention checkpoints.
5. Regional Pilot Execution — Test the model transparently in Uttarakhand (Haldwani, Rudrapur, Pantnagar, Dehradun) before evaluating wider state rollout.

Existing Platform Readiness:
- Role-based portals, Skill Passport verification page, Institutional Impact Dashboard (PDF/CSV export), Uttarakhand Pilot Tracker, and audit logging are implemented in KaamProof 2.0.`,
  },
  {
    slug: 'nsdc_partnership_proposal',
    title: 'NSDC Partnership Proposal',
    category: 'Collaboration',
    status: 'draft',
    featureScope: 'proposed',
    version: '2.0-draft',
    body: `NSDC Partnership Exploration Proposal (Draft)

Notice: KaamProof is not an NSDC-affiliated, accredited, or approved partner. This draft outlines areas where a formal partnership discussion could create measurable value.

Potential Areas for Exploration:
- Co-reviewing practical frontline sales and retail assessment blueprints for relevance to employer needs.
- Exploring authorised technical interoperability with Skill India Digital Hub (only if formally approved and governed by signed MoU and security review).
- Onboarding willing training providers to use KaamProof gap-remediation modules alongside existing curricula.
- Sharing aggregated, anonymised district-level demand and retention insights to inform programme design.

Governance Expectations:
- Any display of government or institutional logos occurs strictly after written authorisation.
- Data sharing follows India's Digital Personal Data Protection (DPDP) Act principles and documented consent.`,
  },
  {
    slug: 'skill_india_alignment_report',
    title: 'Skill India Alignment Report',
    category: 'Alignment',
    status: 'draft',
    featureScope: 'mixed',
    version: '2.0-draft',
    body: `Skill India Ecosystem Alignment Report

How KaamProof Complements (Does Not Replace) Existing Infrastructure:
1. Skill Assessment: Adds practical workplace simulations (written negotiation, situational judgement, communication tasks) scored via transparent rubrics.
2. Skill Evidence: Stores tamper-evident SHA-256 record hashes and revocable public verification links without exposing mobile numbers or resumes.
3. Employment Linkage: Directly connects verified skill gaps to published employer vacancies using transparent weighted matching.
4. Industry Partnerships: Gates public job posting behind Super Admin employer verification to reduce fraudulent listings.
5. Training Provider Coordination: Enables approved training partners to publish gap-focused modules (Communication, Sales, Digital Literacy, Workplace Discipline, etc.) without altering verified assessment scores.
6. Employer Demand Mapping: Employers customise matching weights per vacancy (skills, assessment, location, experience, salary).
7. Placement Tracking: Explicitly separates registrations, interviews, offers, self-reported employment, employer-confirmed joining, and independently verified employment.
8. Retention Measurement: Structured 30/60/90-day feedback reviews with employee self-assessment and correction rights.
9. Regional Skill Gap Analysis: Filterable by state, district, industry, job role, training partner, employer, and reporting period.`,
  },
  {
    slug: 'uttarakhand_pilot_proposal',
    title: 'Uttarakhand Pilot Proposal',
    category: 'Pilot',
    status: 'draft',
    featureScope: 'proposed',
    version: '2.0-draft',
    body: `KaamProof Uttarakhand Skill Verification and Employment Linkage Pilot (Proposed)

Status: Planning targets only — NOT an approved government commitment or funded programme.

Proposed Duration: 6 Months
Geographic Focus (Initial Districts/Hubs):
- Haldwani
- Rudrapur
- Pantnagar
- Dehradun

Proposed Planning Targets:
- 500 registered candidates
- 20 verified employers
- 3 to 5 core job roles
- 3 to 5 approved training partners
- 200 facilitated interview opportunities
- 100 targeted successful placements

Initial Priority Job Roles:
1. Field Sales Executive
2. Retail Sales Associate
3. Distributor Sales Representative
4. Customer Relationship Executive
5. Business Development Executive

Scalability:
The pilot tracking module supports district-level filtering and is configurable to expand to additional Indian states based on verified outcomes.`,
  },
  {
    slug: 'assessment_framework',
    title: 'Assessment Framework',
    category: 'Standards',
    status: 'draft',
    featureScope: 'existing',
    version: '2.0-draft',
    body: `KaamProof Practical Assessment Framework

Internal Verification Levels (NOT National Qualification Levels):
- Level 1: Self-reported — Declared by candidate without independent assessment.
- Level 2: Online assessment completed — Auto-scored objective tasks completed online.
- Level 3: Identity & integrity checks completed — Session integrity and identity validation completed.
- Level 4: Practical work reviewed by a human evaluator — Written/practical/communication evidence graded by assigned evaluator.
- Level 5: Employer-confirmed job performance evidence — Supported by confirmed joining and post-placement review.

Initial Field Sales Executive Blueprint (100 Marks):
- Product Knowledge: 20%
- Communication: 20%
- Sales Negotiation: 25%
- Market Understanding: 20%
- Reporting and Discipline: 15%

Fairness & Safeguards:
- Supports MCQ, situational judgement, written responses, practical assignments, and recorded communication tasks.
- Reassessment and evaluator review request workflow available to candidates.
- Zero facial emotion recognition, biometric profiling, or inference of sensitive personal characteristics.`,
  },
  {
    slug: 'data_privacy_policy',
    title: 'Data Privacy Policy (DPDP Readiness)',
    category: 'Security & Privacy',
    status: 'draft',
    featureScope: 'mixed',
    version: '2.0-draft',
    body: `KaamProof Data Privacy Policy (Prepared for India DPDP Framework)

1. Data Minimisation:
- Aadhaar numbers are NOT collected by default.
- Only role-relevant profile data is collected during onboarding.

2. PII Isolation:
- Candidate mobile numbers, email addresses, and resume file metadata are stored in a private subcollection (/candidates/{uid}/private/contact), isolated from employer discovery listings.
- Public Passport Verification links (/public_verifications/{token}) expose zero phone numbers, emails, or resumes and can be revoked at any time by the candidate.

3. Consent Management:
- Separate recorded consent purposes: assessment processing, profile visibility, document processing, employer sharing, and Google Calendar sync.

4. Candidate Rights:
- Data correction and account deletion requests can be submitted directly inside the Candidate Portal and are tracked by Super Admin with audit logs.

5. Retention & Proposed Enhancements:
- Retention schedules and automated purge jobs are planned as Cloud Functions enhancements prior to full production scale.`,
  },
  {
    slug: 'security_architecture',
    title: 'Security Architecture',
    category: 'Security & Privacy',
    status: 'draft',
    featureScope: 'mixed',
    version: '2.0-draft',
    body: `KaamProof Security Architecture Overview

Implemented Controls:
- Authentication: Firebase Google Sign-In with verified email checks.
- Authorisation: Granular Cloud Firestore Security Rules enforcing ownership, verified employer publication gates, evaluator grading boundaries, training partner read-only score isolation, and non-escalatable verification levels (candidates capped at Level 1–2).
- Server-Side Protections: Express API layer with rate limiting (120 req / 15 min per IP), Zod input validation, timing-safe HMAC-SHA256 payment verification, and security headers (nosniff, Referrer-Policy).
- Secrets Isolation: Gemini API keys and Razorpay secrets remain strictly server-side in environment variables.
- Integrity & Audit: Immutable audit logs (update/delete disabled in Firestore rules) and SHA-256 record hashes on Skill Passports.
- Calendar Privacy: Google Calendar OAuth tokens are cached strictly in browser memory, never persisted in localStorage.

Production Hardening Roadmap (Pre-Scale):
- Migrate payment/subscription confirmation writes exclusively to Firebase Admin SDK / Cloud Functions triggered by verified Razorpay webhooks.
- Enable Firebase App Check with reCAPTCHA Enterprise.
- Configure automated malware scanning on uploaded resume documents via Firebase Storage triggers.
- Conduct independent third-party VAPT (Vulnerability Assessment and Penetration Testing).`,
  },
  {
    slug: 'institutional_impact_framework',
    title: 'Institutional Impact Measurement Framework',
    category: 'Impact & M&E',
    status: 'draft',
    featureScope: 'existing',
    version: '2.0-draft',
    body: `Institutional Impact Measurement Framework

Core Metric Definitions (Non-Inflated):
- Registered Candidates: Unique candidate profiles created (NOT counted as placements).
- Candidates Assessed: Distinct candidates with at least one submitted/evaluated assessment attempt.
- Verified Competencies: Distinct Skill Passports at Level 4 (human-reviewed) or Level 5 (employer-confirmed).
- Training Completions: Enrolments marked completed by approved training partners (distinct from government certification).
- Interviews Facilitated: Scheduled or completed interview records linked to verified employer vacancies.
- Successful Placements: Confirmed joining records, strictly segmented into:
  (a) Self-reported employment
  (b) Employer-confirmed joining
  (c) Independently verified employment
- 30/60/90-Day Retention: Active employment confirmations recorded at each post-joining milestone.

Reporting Privacy:
All institutional dashboard views present aggregated, anonymised figures unless a formal legal data-sharing agreement authorises identifiable reporting.`,
  },
  {
    slug: 'financial_sustainability_model',
    title: 'Financial Sustainability Model',
    category: 'Business Model',
    status: 'draft',
    featureScope: 'mixed',
    version: '2.0-draft',
    body: `Financial Sustainability Model (Employer-Led SaaS)

Candidate Access:
- Basic registration, practical assessments, Skill Passport generation, and job applications are FREE during the initial pilot.

Proposed Employer Subscription Plans (INR):
- Starter: ₹1,999 / month (up to 5 active vacancies, transparent matching breakdown, Calendar interview sync).
- Growth: ₹4,999 / month (up to 25 active vacancies, custom matching weights, AI-assisted drafts, pipeline analytics).
- Enterprise: Custom pricing (unlimited openings, custom assessment blueprints, dedicated evaluators, GST invoicing).

Additional Potential Revenue Streams:
- Employer-sponsored custom assessments
- Recruitment & bulk-hiring contracts
- Enterprise hiring analytics
- Training ecosystem partnerships

Separation of Public & Commercial Accounting:
Government-funded pilot activities, if ever formally approved, will be tracked and audited separately. Institutional collaboration does not automatically imply government funding.`,
  },
  {
    slug: 'implementation_roadmap',
    title: 'Implementation Roadmap',
    category: 'Operations',
    status: 'draft',
    featureScope: 'proposed',
    version: '2.0-draft',
    body: `Implementation Roadmap (Phased)

Phase 1 — Foundation (Completed in KaamProof 2.0 MVP):
- 4 portals + Evaluator queue, Firestore RBAC, Skill Passport with QR verification, transparent matching engine, Google Calendar sync, Institutional Impact Dashboard, Uttarakhand Pilot Tracker, and Documentation Centre.

Phase 2 — Production Hardening (Pre-Pilot Launch):
- Cloud Functions with Firebase Admin SDK for server-authoritative Razorpay webhook settlement and automated retention purges.
- Firebase App Check, live transactional email/SMS verification provider, and external VAPT audit.

Phase 3 — Uttarakhand Pilot Execution (Proposed 6 Months):
- Onboard target employers, training partners, and candidates across Haldwani, Rudrapur, Pantnagar, and Dehradun.
- Publish monthly anonymised outcome reviews distinguishing verified vs self-reported placements.

Phase 4 — Institutional Expansion (Post-Evaluation):
- Evaluate independent retention data before proposing multi-state rollout or authorised API interoperability.`,
  },
  {
    slug: 'monitoring_evaluation_framework',
    title: 'Monitoring and Evaluation Framework',
    category: 'Impact & M&E',
    status: 'draft',
    featureScope: 'mixed',
    version: '2.0-draft',
    body: `Monitoring and Evaluation (M&E) Framework

Tracked Funnel & Quality Metrics:
- Candidate acquisition & onboarding completion rate
- Assessment start-to-submission rate & evaluator review turnaround
- Assessment pass rate & skill-gap distribution by district
- Employer verification SLA, active vacancies & hiring funnel conversion
- Offer-to-joining ratio & 30/60/90-day retention rate
- Candidate & employer satisfaction feedback
- Unit economics: cost per assessment, cost per successful placement, employer renewal rate

Anti-Inflation Safeguards:
- Every dashboard CSV/PDF export stamps report timestamp (IST), filter criteria, and explicit definitions.
- Sample/demo records are flagged with isSample: true and separated from live production records.`,
  },
  {
    slug: 'mou_discussion_draft',
    title: 'Partnership MoU Discussion Draft',
    category: 'Legal Draft',
    status: 'draft',
    featureScope: 'proposed',
    version: '2.0-draft',
    body: `NON-BINDING MEMORANDUM OF UNDERSTANDING — DISCUSSION DRAFT
(For legal review only. Not executed or approved by any party.)

Parties:
- Party A: KaamProof (Independent Private-Sector Platform Operator)
- Party B: [Prospective Institutional / Industry / Training Partner Name]

Purpose:
To explore a time-bound collaboration for practical skill assessment, evidence-based job matching, and transparent placement/retention reporting.

Key Non-Binding Principles:
1. No Brand Misrepresentation: Neither party may use the other's logo, seal, or official endorsement language without prior written permission.
2. Independent Qualification Status: KaamProof assessment records are internal workplace readiness records and not statutory national qualifications.
3. Data Protection: Processing of personal data adheres to India's Digital Personal Data Protection Act requirements, purpose limitation, and explicit candidate consent.
4. No Guaranteed Funding or Exclusivity: Execution of exploratory pilots does not create funding obligations or exclusive rights unless defined in a separate binding agreement.
5. Termination & Revocation: Either party may terminate collaboration with written notice while preserving candidate access to their own records and deletion rights.`,
  },
];
