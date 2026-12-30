import {
  CandidateDoc,
  DEFAULT_MATCHING_WEIGHTS,
  JobDoc,
  MatchingWeights,
  SkillPassportDoc,
} from '../types/kaamproof';

export type MatchFactorStatus = 'met' | 'partial' | 'missing' | 'below_threshold';

export interface MatchFactor {
  key: keyof MatchingWeights;
  label: string;
  weight: number;
  score: number; // 0..100
  weightedPoints: number;
  status: MatchFactorStatus;
  detail: string;
}

export interface MatchResult {
  overallScore: number; // Advisory index 0..100 (never an automated decision)
  mandatoryMet: boolean;
  hasMissingData: boolean;
  factors: MatchFactor[];
  summary: string;
}

export function normalizeWeights(weights?: MatchingWeights): MatchingWeights {
  const raw = weights ?? DEFAULT_MATCHING_WEIGHTS;
  const total = raw.skills + raw.assessment + raw.location + raw.experience + raw.salary;
  if (total <= 0) return DEFAULT_MATCHING_WEIGHTS;
  return {
    skills: Math.round((raw.skills / total) * 100),
    assessment: Math.round((raw.assessment / total) * 100),
    location: Math.round((raw.location / total) * 100),
    experience: Math.round((raw.experience / total) * 100),
    salary: Math.max(0, 100 - Math.round(((raw.skills + raw.assessment + raw.location + raw.experience) / total) * 100)),
  };
}

export function computeCandidateJobMatch(
  candidate: CandidateDoc,
  job: JobDoc,
  passports: SkillPassportDoc[] = [],
): MatchResult {
  const weights = normalizeWeights(job.matchingWeights);
  const factors: MatchFactor[] = [];

  // 1. Required Skills (default 40%)
  const reqSkills = (job.requiredSkills ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const candSkills = (candidate.skills ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  let skillsScore = 0;
  let skillsStatus: MatchFactorStatus = 'missing';
  let skillsDetail = '';

  if (reqSkills.length === 0) {
    skillsScore = 100;
    skillsStatus = 'met';
    skillsDetail = 'No specific mandatory skills listed for this vacancy.';
  } else if (candSkills.length === 0) {
    skillsScore = 0;
    skillsStatus = 'missing';
    skillsDetail = 'Candidate has not listed skills yet (missing information, not a failed check).';
  } else {
    const matched = reqSkills.filter((req) =>
      candSkills.some((cs) => cs === req || cs.includes(req) || req.includes(cs)),
    );
    skillsScore = Math.round((matched.length / reqSkills.length) * 100);
    skillsStatus = skillsScore === 100 ? 'met' : skillsScore >= 50 ? 'partial' : 'below_threshold';
    const missingNames = reqSkills.filter((req) => !matched.includes(req));
    skillsDetail =
      missingNames.length === 0
        ? `Matches all ${reqSkills.length} listed skills.`
        : `Matches ${matched.length} of ${reqSkills.length} required skills. Gaps: ${missingNames.join(', ')}.`;
  }
  factors.push({
    key: 'skills',
    label: 'Required Skills',
    weight: weights.skills,
    score: skillsScore,
    weightedPoints: Math.round((skillsScore * weights.skills) / 100),
    status: skillsStatus,
    detail: skillsDetail,
  });

  // 2. Role-specific Assessment (default 25%)
  const minAssessment = job.minAssessmentScore ?? 60;
  const relevantPassport = passports.find(
    (p) =>
      p.candidateId === candidate.userId &&
      (job.assessmentId ? p.assessmentId === job.assessmentId : true),
  );
  let assessScore = 0;
  let assessStatus: MatchFactorStatus = 'missing';
  let assessDetail = '';

  if (!relevantPassport) {
    if (typeof candidate.verifiedSkillScore === 'number' && candidate.verifiedSkillScore > 0) {
      assessScore = candidate.verifiedSkillScore;
      assessStatus = assessScore >= minAssessment ? 'met' : 'below_threshold';
      assessDetail = `Skill profile score ${assessScore}% (role minimum: ${minAssessment}%).`;
    } else {
      assessScore = 0;
      assessStatus = 'missing';
      assessDetail = 'Assessment not yet completed (missing information). Invite candidate before screening out.';
    }
  } else {
    const pct = relevantPassport.percentage;
    assessScore = pct;
    assessStatus = pct >= minAssessment ? 'met' : 'below_threshold';
    const methodLabel =
      relevantPassport.verificationMethod === 'human_reviewed'
        ? 'Human-reviewed'
        : relevantPassport.verificationMethod === 'auto_scored'
          ? 'Auto-scored'
          : 'Self-reported';
    assessDetail = `${relevantPassport.assessmentName}: ${pct}% (${methodLabel}; role target ${minAssessment}%).`;
  }
  factors.push({
    key: 'assessment',
    label: 'Role Assessment',
    weight: weights.assessment,
    score: assessScore,
    weightedPoints: Math.round((assessScore * weights.assessment) / 100),
    status: assessStatus,
    detail: assessDetail,
  });

  // 3. Location Compatibility (default 15%)
  const jobLoc = job.location.trim().toLowerCase();
  const candCity = (candidate.city || '').trim().toLowerCase();
  const prefLocs = (candidate.preferredLocations ?? []).map((l) => l.trim().toLowerCase());
  let locScore = 0;
  let locStatus: MatchFactorStatus = 'missing';
  let locDetail = '';
  if (!candCity && prefLocs.length === 0) {
    locScore = 0;
    locStatus = 'missing';
    locDetail = 'Candidate location preferences not specified.';
  } else if (jobLoc === candCity || prefLocs.some((l) => l.includes(jobLoc) || jobLoc.includes(l))) {
    locScore = 100;
    locStatus = 'met';
    locDetail = `Aligned with candidate location / preference (${job.location}).`;
  } else if (job.state && candidate.state && job.state.toLowerCase() === candidate.state.toLowerCase()) {
    locScore = 70;
    locStatus = 'partial';
    locDetail = `Same state (${job.state}), different city (${candidate.city} vs ${job.location}).`;
  } else {
    locScore = 30;
    locStatus = 'below_threshold';
    locDetail = `Candidate based in ${candidate.city}; vacancy is in ${job.location}. Confirm relocation readiness.`;
  }
  factors.push({
    key: 'location',
    label: 'Location Fit',
    weight: weights.location,
    score: locScore,
    weightedPoints: Math.round((locScore * weights.location) / 100),
    status: locStatus,
    detail: locDetail,
  });

  // 4. Experience (default 10%)
  const minExp = job.minExperienceYears ?? 0;
  const candExp = candidate.experienceYears ?? null;
  let expScore = 0;
  let expStatus: MatchFactorStatus = 'missing';
  let expDetail = '';
  if (candExp === null || candExp === undefined) {
    expScore = 0;
    expStatus = 'missing';
    expDetail = 'Experience years not specified (missing information).';
  } else if (candExp >= minExp) {
    expScore = 100;
    expStatus = 'met';
    expDetail = `${candExp} yrs experience meets requirement (${minExp}+ yrs).`;
  } else {
    expScore = Math.max(20, Math.round((candExp / Math.max(1, minExp)) * 100));
    expStatus = 'below_threshold';
    expDetail = `${candExp} yrs listed vs ${minExp}+ yrs preferred.`;
  }
  factors.push({
    key: 'experience',
    label: 'Experience',
    weight: weights.experience,
    score: expScore,
    weightedPoints: Math.round((expScore * weights.experience) / 100),
    status: expStatus,
    detail: expDetail,
  });

  // 5. Salary Compatibility (default 10%)
  const expMin = candidate.expectedSalaryMin ?? null;
  const expMax = candidate.expectedSalaryMax ?? null;
  let salScore = 0;
  let salStatus: MatchFactorStatus = 'missing';
  let salDetail = '';
  if (expMin === null && expMax === null) {
    salScore = 0;
    salStatus = 'missing';
    salDetail = 'Salary expectation not provided yet.';
  } else {
    const target = expMin ?? expMax ?? 0;
    if (target <= job.salaryMax && (expMax ?? target) >= job.salaryMin) {
      salScore = 100;
      salStatus = 'met';
      salDetail = `Expectation overlaps offered range (₹${(job.salaryMin / 1000).toFixed(0)}k–₹${(job.salaryMax / 1000).toFixed(0)}k/mo).`;
    } else if (target <= job.salaryMax * 1.15) {
      salScore = 65;
      salStatus = 'partial';
      salDetail = 'Slightly above offered range; negotiable based on incentives.';
    } else {
      salScore = 25;
      salStatus = 'below_threshold';
      salDetail = `Expected minimum (₹${(target / 1000).toFixed(0)}k) exceeds budget ceiling (₹${(job.salaryMax / 1000).toFixed(0)}k).`;
    }
  }
  factors.push({
    key: 'salary',
    label: 'Salary Fit',
    weight: weights.salary,
    score: salScore,
    weightedPoints: Math.round((salScore * weights.salary) / 100),
    status: salStatus,
    detail: salDetail,
  });

  const overallScore = factors.reduce((acc, f) => acc + f.weightedPoints, 0);
  const hasMissingData = factors.some((f) => f.status === 'missing');
  const mandatoryMet =
    (reqSkills.length === 0 || skillsStatus !== 'below_threshold') &&
    assessStatus !== 'below_threshold';

  const summary = hasMissingData
    ? `Advisory compatibility ${overallScore}%. Some profile/assessment fields are missing — review candidate details manually before deciding.`
    : mandatoryMet
      ? `Advisory compatibility ${overallScore}%. Meets core skill and assessment indicators for human review.`
      : `Advisory compatibility ${overallScore}%. One or more target thresholds are below the configured benchmark; consider training pathways or manual evaluation.`;

  return { overallScore, mandatoryMet, hasMissingData, factors, summary };
}
