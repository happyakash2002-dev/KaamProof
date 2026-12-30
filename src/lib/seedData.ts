import {
  doc,
  writeBatch,
  serverTimestamp,
  collection,
  getDocs,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { FIELD_SALES_WEIGHTS, DEFAULT_MATCHING_WEIGHTS } from '../types/kaamproof';

export async function seedSampleData(adminUid: string, adminEmail: string): Promise<void> {
  const batch = writeBatch(db);

  // Skills taxonomy
  const skills = [
    { id: 'skill_field_sales', name: 'Field Sales', category: 'Sales', description: 'Direct territory coverage, retail visits, and store onboarding' },
    { id: 'skill_negotiation', name: 'Sales Negotiation', category: 'Sales Negotiation', description: 'Objection handling, credit terms, and margin protection' },
    { id: 'skill_product_knowledge', name: 'Product Knowledge', category: 'Product Knowledge', description: 'Explaining SKUs, schemes, and value propositions clearly' },
    { id: 'skill_communication', name: 'Communication', category: 'Communication', description: 'Clear regional & English pitch delivery and active listening' },
    { id: 'skill_market_understanding', name: 'Market Understanding', category: 'Market Understanding', description: 'Competitor tracking, territory mapping, and demand sensing' },
    { id: 'skill_reporting', name: 'Reporting and Discipline', category: 'Reporting and Discipline', description: 'Daily beat logs, CRM updates, and collection accuracy' },
  ];
  for (const s of skills) {
    batch.set(doc(db, 'skills', s.id), { ...s, isSample: true, createdAt: serverTimestamp() });
  }

  // Initial Assessment: Field Sales Executive (100 marks)
  batch.set(doc(db, 'assessments', 'assess_field_sales_exec'), {
    title: 'Field Sales Executive',
    jobRole: 'Field Sales Executive',
    skillCategory: 'Sales & Territory Growth',
    description:
      'Practical India-first role readiness assessment evaluating product knowledge (20%), communication (20%), sales negotiation (25%), market understanding (20%), and reporting discipline (15%). Online results indicate task readiness and do not certify statutory qualifications.',
    learningOutcome: 'Demonstrate retail pitch clarity, scheme accuracy, objection handling, territory awareness, and DSR reporting discipline.',
    scoringMethodology: '100-mark weighted blueprint combining auto-scored objective tasks and human-reviewed written/communication rubrics.',
    evaluatorRequirements: 'Assigned evaluator with minimum 2 years frontline sales or vocational assessment experience.',
    reviewProcess: 'Candidates may request human reassessment or appeal through the portal; finalized scores logged in audit trail.',
    version: '2.0',
    durationMinutes: 25,
    maxMarks: 100,
    passingMarks: 60,
    attemptLimit: 3,
    requiresEvaluator: true,
    categoryWeights: FIELD_SALES_WEIGHTS,
    status: 'published',
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Questions across MCQ, Situational, Written, Practical, Communication (total = 100 marks)
  const questions = [
    {
      id: 'q_fse_1',
      assessmentId: 'assess_field_sales_exec',
      category: 'Product Knowledge',
      type: 'mcq',
      prompt: 'A kirana store owner asks why your FMCG SKU has a lower retailer margin than a local unbranded competitor. What is the strongest first response?',
      options: [
        'Offer an unauthorised extra cash discount immediately',
        'Highlight faster repeat velocity, brand trust, and monthly scheme payouts that raise total rupees earned',
        'Tell the retailer the competitor product is poor quality without evidence',
        'Skip the store and move to the next beat stop',
      ],
      correctIndex: 1,
      rubric: 'Focus on total rupee profit from inventory turns rather than margin percentage alone.',
      maxMarks: 10,
      approved: true,
      aiDrafted: false,
    },
    {
      id: 'q_fse_2',
      assessmentId: 'assess_field_sales_exec',
      category: 'Product Knowledge',
      type: 'mcq',
      prompt: 'When pitching a 10+1 festive combo scheme, which detail must be verified before quoting the order value?',
      options: [
        'Only the delivery driver name',
        'Scheme validity dates, slab eligibility, and GST billing terms',
        'Competitor warehouse address',
        'Retailer personal family details',
      ],
      correctIndex: 1,
      rubric: 'Accurate scheme and GST communication prevents billing disputes.',
      maxMarks: 10,
      approved: true,
      aiDrafted: false,
    },
    {
      id: 'q_fse_3',
      assessmentId: 'assess_field_sales_exec',
      category: 'Market Understanding',
      type: 'mcq',
      prompt: 'While covering a Pune suburban beat, you notice three chemists running out of stock on a mid-pack SKU every Thursday. What action helps territory revenue most?',
      options: [
        'Ignore it since weekly orders are already placed on Monday',
        'Log stockout frequency, review replenishment cycle, and propose split mid-week top-up deliveries',
        'Wait for the quarterly review meeting',
        'Ask the customer to buy from another city distributor',
      ],
      correctIndex: 1,
      rubric: 'Active territory sensing and proactive replenishment planning.',
      maxMarks: 10,
      approved: true,
      aiDrafted: false,
    },
    {
      id: 'q_fse_4',
      assessmentId: 'assess_field_sales_exec',
      category: 'Market Understanding',
      type: 'situational',
      prompt: 'A rival distributor launches a 14-day extra credit scheme in your highest-volume market. How do you defend your active retail outlets without violating company credit policy?',
      options: [
        'Match the competitor credit privately out of pocket',
        'Segment key outlets, bundle faster delivery + merchandising support, and escalate verified competitor scheme evidence to your Area Sales Manager',
        'Stop visiting outlets until the rival leaves',
        'Force outlets to sign exclusive contracts verbally',
      ],
      correctIndex: 1,
      rubric: 'Balanced escalation with non-price value defense.',
      maxMarks: 10,
      approved: true,
      aiDrafted: false,
    },
    {
      id: 'q_fse_5',
      assessmentId: 'assess_field_sales_exec',
      category: 'Reporting and Discipline',
      type: 'mcq',
      prompt: 'It is 6:45 PM after 28 retail visits and 3 orders are pending confirmation over WhatsApp. What is the correct daily reporting practice?',
      options: [
        'Enter all 3 as confirmed orders to hit the daily target',
        'Record completed visits accurately, mark 3 as follow-up pending with exact next call time, and submit the DSR before cutoff',
        'Skip the DSR and combine it with next Monday',
        'Delete unproductive visits from the beat log',
      ],
      correctIndex: 1,
      rubric: 'Honest reporting integrity and timely daily sales report submission.',
      maxMarks: 15,
      approved: true,
      aiDrafted: false,
    },
    {
      id: 'q_fse_6',
      assessmentId: 'assess_field_sales_exec',
      category: 'Sales Negotiation',
      type: 'written',
      prompt: 'Practical Scenario: A distributor agrees to stock your new ₹45,000 trial assortment only if you guarantee 100% unconditional returns after 60 days. Write your concise 3–5 line negotiation response protecting company terms while moving the order forward.',
      rubric: 'Evaluator checks: acknowledges risk, avoids blanket unconditional returns, offers phased/conditional support (e.g., smaller starter batch, joint display, mid-point stock check).',
      maxMarks: 25,
      approved: true,
      aiDrafted: false,
    },
    {
      id: 'q_fse_7',
      assessmentId: 'assess_field_sales_exec',
      category: 'Communication',
      type: 'communication',
      prompt: 'Recorded Communication Task (Written Script / Pitch Summary): Introduce yourself to a busy general trade store owner in 30 seconds and explain why adding your fast-moving personal care display benefits them this month.',
      rubric: 'Evaluator checks: polite opening respecting shopkeeper time, clear value proposition, concise call to action, natural tone.',
      maxMarks: 20,
      approved: true,
      aiDrafted: false,
    },
  ];
  for (const q of questions) {
    batch.set(doc(db, 'assessment_questions', q.id), {
      ...q,
      isSample: true,
      createdAt: serverTimestamp(),
    });
  }

  // Sample Verified Employers (fictional Indian businesses)
  batch.set(doc(db, 'employers', 'emp_sahyadri'), {
    ownerId: adminUid,
    legalName: 'Sahyadri Consumer Goods Pvt Ltd',
    brandName: 'Sahyadri Foods',
    industry: 'FMCG & Retail Distribution',
    companySize: '201_500',
    registeredLocation: 'Pune, Maharashtra',
    businessEmail: 'hiring@sahyadriconsumer.example',
    contactPerson: 'Priya Deshmukh',
    gstNumber: '27AABCS1234F1Z5',
    verificationDocName: 'COI_Sahyadri_Sample.pdf',
    verificationStatus: 'verified',
    verificationNotes: 'Sample verified employer for MVP demonstration.',
    planId: 'growth',
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'employers', 'emp_kaveri_pending'), {
    ownerId: adminUid,
    legalName: 'Kaveri FinServe India Pvt Ltd',
    brandName: 'Kaveri FinServe',
    industry: 'BFSI & Micro-Lending',
    companySize: '51_200',
    registeredLocation: 'Bengaluru, Karnataka',
    businessEmail: 'careers@kaverifinserve.example',
    contactPerson: 'Rohan Sharma',
    gstNumber: '29AABCK9876D1Z2',
    verificationDocName: 'GST_Kaveri_Pending.pdf',
    verificationStatus: 'pending',
    verificationNotes: 'Awaiting Super Admin verification review.',
    planId: 'starter',
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Sample Training Partner
  batch.set(doc(db, 'training_partners', 'tp_pragati'), {
    ownerId: adminUid,
    organisationName: 'Pragati Skill Academy',
    accreditationBody: 'National Sales & Retail Council (Sample)',
    location: 'Mumbai, Maharashtra',
    contactEmail: 'programs@pragatiskills.example',
    specialisations: ['Field Sales', 'Sales Negotiation', 'Communication', 'Market Understanding'],
    approvalStatus: 'approved',
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Sample Training Modules (all 5 MVP categories)
  const modules = [
    {
      id: 'mod_product_knowledge',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Product Knowledge & Scheme Clarity',
      skillCategory: 'Product Knowledge',
      description: 'Master SKU positioning, retailer rupee-margin math, and GST-compliant festive scheme pitching.',
      assignmentPrompt: 'Compare two competing detergent SKUs and write a 3-point retailer profit pitch.',
      durationHours: 4,
      targetScoreGap: 70,
      status: 'published',
    },
    {
      id: 'mod_sales_comm',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Sales Communication for Busy Retail Counters',
      skillCategory: 'Communication',
      description: 'Build concise 30-second bilingual pitches and respectful active listening habits.',
      assignmentPrompt: 'Record or draft a 45-second follow-up call script for a lukewarm prospect.',
      durationHours: 5,
      targetScoreGap: 75,
      status: 'published',
    },
    {
      id: 'mod_negotiation',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Value-Based Sales Negotiation',
      skillCategory: 'Sales Negotiation',
      description: 'Handle credit-period objections, return guarantees, and price pushback without hurting margins.',
      assignmentPrompt: 'Draft three counter-offers to a distributor asking for 45-day extended credit.',
      durationHours: 6,
      targetScoreGap: 75,
      status: 'published',
    },
    {
      id: 'mod_market_understanding',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Territory Mapping & Market Understanding',
      skillCategory: 'Market Understanding',
      description: 'Identify beat gaps, track competitor schemes accurately, and plan productive weekly routes.',
      assignmentPrompt: 'Outline a 6-day beat plan covering 25 active and 5 prospect outlets.',
      durationHours: 4,
      targetScoreGap: 70,
      status: 'published',
    },
    {
      id: 'mod_reporting_discipline',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Daily Reporting & Collection Discipline',
      skillCategory: 'Reporting and Discipline',
      description: 'Keep honest DSR records, clean follow-up reminders, and timely payment reconciliation.',
      assignmentPrompt: 'Complete a mock end-of-day DSR table separating confirmed vs follow-up calls.',
      durationHours: 3,
      targetScoreGap: 80,
      status: 'published',
    },
    {
      id: 'mod_customer_service',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Customer Service & Escalation Handling',
      skillCategory: 'Customer Service',
      description: 'Resolve retail complaints politely, document issues clearly, and maintain repeat customer trust.',
      assignmentPrompt: 'Write a calm resolution script for a delayed delivery complaint from a regular buyer.',
      durationHours: 4,
      targetScoreGap: 75,
      status: 'published',
    },
    {
      id: 'mod_digital_literacy',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Digital Literacy for Field Teams',
      skillCategory: 'Digital Literacy',
      description: 'Use mobile spreadsheets, digital beat logs, email etiquette, and UPI/GST invoice basics accurately.',
      assignmentPrompt: 'Prepare a simple 5-row daily sales tracker with order value and follow-up date.',
      durationHours: 3,
      targetScoreGap: 70,
      status: 'published',
    },
    {
      id: 'mod_workplace_discipline',
      partnerId: 'tp_pragati',
      ownerId: adminUid,
      partnerName: 'Pragati Skill Academy',
      title: 'Workplace Discipline & Ethics',
      skillCategory: 'Workplace Discipline',
      description: 'Punctuality, transparent expense claims, customer data respect, and team handover norms.',
      assignmentPrompt: 'Review three real-world workplace ethics scenarios and justify the right action.',
      durationHours: 2,
      targetScoreGap: 80,
      status: 'published',
    },
  ];
  for (const m of modules) {
    batch.set(doc(db, 'training_modules', m.id), {
      ...m,
      isSample: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Sample Published Jobs (only from verified employer Sahyadri!)
  const jobs = [
    {
      id: 'job_fse_pune',
      employerId: 'emp_sahyadri',
      ownerId: adminUid,
      employerBrandName: 'Sahyadri Foods',
      title: 'Field Sales Executive',
      department: 'General Trade',
      industry: 'FMCG & Retail Distribution',
      description: 'Own daily retail outlet coverage across West Pune. Pitch product schemes accurately, manage secondary orders, maintain honest DSR entries, and coordinate timely collections with the area distributor.',
      requiredEducation: 'Graduate or Diploma (any stream)',
      minExperienceYears: 1,
      location: 'Pune',
      state: 'Maharashtra',
      salaryMin: 22000,
      salaryMax: 32000,
      employmentType: 'full_time',
      requiredSkills: ['Field Sales', 'Sales Negotiation', 'Product Knowledge', 'Communication'],
      assessmentId: 'assess_field_sales_exec',
      minAssessmentScore: 60,
      deadline: '2027-02-15',
      openings: 4,
      matchingWeights: DEFAULT_MATCHING_WEIGHTS,
      status: 'published',
      aiAssisted: false,
      humanApproved: true,
    },
    {
      id: 'job_fse_mumbai',
      employerId: 'emp_sahyadri',
      ownerId: adminUid,
      employerBrandName: 'Sahyadri Foods',
      title: 'Senior Territory Sales Officer',
      department: 'Modern Trade & HoReCa',
      industry: 'FMCG & Retail Distribution',
      description: 'Manage key supermarkets and food service accounts across Mumbai suburbs. Drive quarterly shelf share, negotiate promotional calendars, and mentor two junior beat executives.',
      requiredEducation: 'Graduate',
      minExperienceYears: 2,
      location: 'Mumbai',
      state: 'Maharashtra',
      salaryMin: 35000,
      salaryMax: 48000,
      employmentType: 'full_time',
      requiredSkills: ['Sales Negotiation', 'Market Understanding', 'Reporting and Discipline', 'Communication'],
      assessmentId: 'assess_field_sales_exec',
      minAssessmentScore: 70,
      deadline: '2027-02-28',
      openings: 2,
      matchingWeights: { skills: 35, assessment: 30, location: 15, experience: 10, salary: 10 },
      status: 'published',
      aiAssisted: false,
      humanApproved: true,
    },
  ];
  for (const j of jobs) {
    batch.set(doc(db, 'jobs', j.id), {
      ...j,
      isSample: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Sample Fictional Candidates (no PII in /candidates!)
  const sampleCandidates = [
    {
      id: 'cand_aarav_sample',
      userId: 'cand_aarav_sample',
      fullName: 'Aarav Kulkarni',
      city: 'Pune',
      state: 'Maharashtra',
      education: 'B.Com, Savitribai Phule Pune University',
      experienceLevel: '1_3_years',
      experienceYears: 2,
      headline: 'FMCG General Trade Executive · West Pune Beats',
      preferredCategories: ['Field Sales', 'Territory Management'],
      preferredLocations: ['Pune', 'Mumbai'],
      skills: ['Field Sales', 'Product Knowledge', 'Communication', 'Sales Negotiation', 'Reporting and Discipline'],
      languages: ['English', 'Hindi', 'Marathi'],
      certifications: ['KaamProof Field Sales Ready (Sample)'],
      expectedSalaryMin: 24000,
      expectedSalaryMax: 32000,
      availability: '15_days',
      visibility: 'public',
      profileCompletion: 92,
      verifiedSkillScore: 78,
      assessmentStatus: 'verified',
      workExperience: 'Handled 140 general trade outlets across Kothrud and Baner with 94% DSR discipline.',
    },
    {
      id: 'cand_sneha_sample',
      userId: 'cand_sneha_sample',
      fullName: 'Sneha Iyer',
      city: 'Bengaluru',
      state: 'Karnataka',
      education: 'BBA, Christ University',
      experienceLevel: '0_1_years',
      experienceYears: 1,
      headline: 'B2B Merchant Onboarding & Inside-Field Sales',
      preferredCategories: ['Field Sales', 'Merchant Growth'],
      preferredLocations: ['Bengaluru', 'Pune'],
      skills: ['Communication', 'Market Understanding', 'Product Knowledge'],
      languages: ['English', 'Hindi', 'Tamil', 'Kannada'],
      certifications: [],
      expectedSalaryMin: 22000,
      expectedSalaryMax: 30000,
      availability: 'immediate',
      visibility: 'public',
      profileCompletion: 80,
      verifiedSkillScore: 66,
      assessmentStatus: 'pending_review',
      workExperience: 'Completed 8 months onboarding neighbourhood pharmacies onto a B2B ordering app.',
    },
  ];
  for (const c of sampleCandidates) {
    batch.set(doc(db, 'candidates', c.id), {
      ...c,
      isSample: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Sample Uttarakhand Candidate (fictional, no PII)
  batch.set(doc(db, 'candidates', 'cand_rohit_uk_sample'), {
    userId: 'cand_rohit_uk_sample',
    fullName: 'Rohit Rawat',
    city: 'Dehradun',
    state: 'Uttarakhand',
    education: 'B.A., HNB Garhwal University',
    experienceLevel: '0_1_years',
    experienceYears: 1,
    headline: 'Retail & Distributor Sales · Dehradun & Haldwani',
    preferredCategories: ['Field Sales', 'Retail Sales'],
    preferredLocations: ['Dehradun', 'Haldwani', 'Rudrapur'],
    skills: ['Field Sales', 'Communication', 'Customer Service'],
    languages: ['Hindi', 'English'],
    certifications: [],
    expectedSalaryMin: 18000,
    expectedSalaryMax: 24000,
    availability: 'immediate',
    visibility: 'public',
    profileCompletion: 84,
    verifiedSkillScore: 72,
    assessmentStatus: 'pending_review',
    workExperience: 'Assisted local retail distribution routes around Rajpur Road and Haldwani mandi.',
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Sample Skill Passport for Aarav (L4 Human Reviewed + revocable public verification token)
  const sampleShareToken = 'kpv_sample_aarav_fse';
  const sampleHash = 'b7f492e8c14d3a6b905c11a847e92d4f0c85b2a19d7e34f6c8a0b12e45d67890';
  batch.set(doc(db, 'skill_passports', 'pass_aarav_fse'), {
    candidateId: 'cand_aarav_sample',
    candidateName: 'Aarav Kulkarni',
    assessmentId: 'assess_field_sales_exec',
    assessmentName: 'Field Sales Executive',
    skillCategory: 'Sales & Territory Growth',
    score: 78,
    maxMarks: 100,
    percentage: 78,
    assessmentDate: '2026-12-18',
    expiryDate: '2027-12-18',
    verificationMethod: 'human_reviewed',
    verificationLevel: 4,
    evaluatorStatus: 'reviewed',
    issuer: 'KaamProof Independent Assessment Platform',
    recordLabel: 'KaamProof Verified Skill Evidence',
    shareToken: sampleShareToken,
    shareRevoked: false,
    recordHash: sampleHash,
    evidenceSummary: 'Strong product scheme explanations and honest DSR discipline. Proposed a balanced phased return guarantee during distributor negotiation. Suggested refresher: Territory Mapping.',
    categoryScores: {
      'Product Knowledge': 85,
      Communication: 80,
      'Sales Negotiation': 72,
      'Market Understanding': 70,
      'Reporting and Discipline': 90,
    },
    visibility: 'public',
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Corresponding non-PII public verification record for live QR/lookup testing
  batch.set(doc(db, 'public_verifications', sampleShareToken), {
    passportId: 'pass_aarav_fse',
    candidateId: 'cand_aarav_sample',
    candidateDisplayLabel: 'Aarav K.',
    assessmentName: 'Field Sales Executive',
    skillCategory: 'Sales & Territory Growth',
    percentage: 78,
    verificationMethod: 'human_reviewed',
    verificationLevel: 4,
    evaluatorStatus: 'reviewed',
    assessmentDate: '2026-12-18',
    expiryDate: '2027-12-18',
    issuer: 'KaamProof Independent Assessment Platform',
    recordLabel: 'KaamProof Verified Skill Evidence',
    recordHash: sampleHash,
    revoked: false,
    isSample: true,
    updatedAt: serverTimestamp(),
  });

  // Audit Log entry
  batch.set(doc(db, 'audit_logs', `log_seed_${Date.now()}`), {
    actorId: adminUid,
    actorEmail: adminEmail,
    action: 'SEED_SAMPLE_DATA',
    targetType: 'platform',
    targetId: 'kaamproof_mvp',
    summary: 'Loaded realistic fictional Indian sample records (Field Sales assessment, 2 employers, 5 training modules, 2 jobs, 2 candidates).',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
  }
}

export async function resetSampleData(adminUid: string, adminEmail: string): Promise<number> {
  const collectionsToClean = [
    'skills',
    'assessments',
    'assessment_questions',
    'employers',
    'training_partners',
    'training_modules',
    'jobs',
    'candidates',
    'skill_passports',
    'public_verifications',
  ];
  let deleted = 0;
  try {
    const batch = writeBatch(db);
    for (const colName of collectionsToClean) {
      const snap = await getDocs(
        query(collection(db, colName), where('isSample', '==', true), limit(50)),
      );
      snap.forEach((d) => {
        batch.delete(d.ref);
        deleted += 1;
      });
    }
    batch.set(doc(db, 'audit_logs', `log_reset_${Date.now()}`), {
      actorId: adminUid,
      actorEmail: adminEmail,
      action: 'RESET_SAMPLE_DATA',
      targetType: 'platform',
      targetId: 'kaamproof_mvp',
      summary: `Removed ${deleted} sample records from KaamProof collections.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return deleted;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'batch_reset');
  }
}
