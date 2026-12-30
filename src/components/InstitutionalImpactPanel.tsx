import React, { useMemo, useState } from 'react';
import { Download, Printer, Info, Filter } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import {
  ApplicationDoc,
  AssessmentAttemptDoc,
  CandidateDoc,
  EmployerDoc,
  EmploymentRecordDoc,
  INDIAN_CITIES,
  INDIAN_STATES,
  InterviewDoc,
  JobDoc,
  OfferDoc,
  PerformanceFeedbackDoc,
  SkillPassportDoc,
  TrainingEnrolmentDoc,
  TrainingPartnerDoc,
  formatIST,
} from '../types/kaamproof';
import { sanitizeCsvCell } from '../lib/validation';

interface InstitutionalImpactPanelProps {
  candidates: CandidateDoc[];
  attempts: AssessmentAttemptDoc[];
  passports: SkillPassportDoc[];
  enrolments: TrainingEnrolmentDoc[];
  partners: TrainingPartnerDoc[];
  employers: EmployerDoc[];
  jobs: JobDoc[];
  applications: ApplicationDoc[];
  interviews: InterviewDoc[];
  offers: OfferDoc[];
  employments: EmploymentRecordDoc[];
  feedbacks: PerformanceFeedbackDoc[];
}

const METRIC_DEFINITIONS = [
  { metric: 'Total Candidates Registered', def: 'Unique candidate profiles onboarded. Never counted as placements.' },
  { metric: 'Candidates Assessed', def: 'Distinct candidates who submitted or completed at least one practical assessment.' },
  { metric: 'Verified Competencies', def: 'Skill Passports at Level 4 (human-reviewed) or Level 5 (employer-confirmed).' },
  { metric: 'Training Completions', def: 'Enrolments marked completed by approved training partners (distinct from government certifications).' },
  { metric: 'Successful Placements', def: 'Joining records segmented strictly into self-reported, employer-confirmed, and independently verified.' },
  { metric: '30 / 60 / 90-Day Retention', def: 'Confirmed active employment checkpoints recorded at each post-joining milestone.' },
];

export const InstitutionalImpactPanel: React.FC<InstitutionalImpactPanelProps> = ({
  candidates,
  attempts,
  passports,
  enrolments,
  partners,
  employers,
  jobs,
  applications,
  interviews,
  offers,
  employments,
  feedbacks,
}) => {
  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [partnerFilter, setPartnerFilter] = useState('All');
  const [employerFilter, setEmployerFilter] = useState('All');
  const [periodFilter, setPeriodFilter] = useState<'all' | '30d' | '90d' | '180d'>('all');
  const [showDefs, setShowDefs] = useState(false);

  const industries = useMemo(
    () => Array.from(new Set(employers.map((e) => e.industry).filter(Boolean))).sort(),
    [employers],
  );
  const roles = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.title).filter(Boolean))).sort(),
    [jobs],
  );

  const withinPeriod = (ts: unknown) => {
    if (periodFilter === 'all') return true;
    let d: Date | null = null;
    if (typeof ts === 'string' || typeof ts === 'number') d = new Date(ts);
    else if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
      d = (ts as { toDate: () => Date }).toDate();
    }
    if (!d || Number.isNaN(d.getTime())) return true;
    const days = periodFilter === '30d' ? 30 : periodFilter === '90d' ? 90 : 180;
    return Date.now() - d.getTime() <= days * 24 * 60 * 60 * 1000;
  };

  const metrics = useMemo(() => {
    const fCandidates = candidates.filter((c) => {
      if (stateFilter !== 'All' && c.state !== stateFilter) return false;
      if (districtFilter !== 'All' && c.city !== districtFilter) return false;
      return withinPeriod(c.createdAt);
    });
    const candIds = new Set(fCandidates.map((c) => c.userId || c.id));

    const fEmployers = employers.filter((e) => {
      if (employerFilter !== 'All' && e.id !== employerFilter) return false;
      if (industryFilter !== 'All' && e.industry !== industryFilter) return false;
      if (stateFilter !== 'All' && !e.registeredLocation.toLowerCase().includes(stateFilter.toLowerCase())) return false;
      if (districtFilter !== 'All' && !e.registeredLocation.toLowerCase().includes(districtFilter.toLowerCase())) return false;
      return withinPeriod(e.createdAt);
    });
    const empIds = new Set(fEmployers.map((e) => e.id));

    const fJobs = jobs.filter((j) => {
      if (j.status !== 'published') return false;
      if (employerFilter !== 'All' && j.employerId !== employerFilter) return false;
      if (industryFilter !== 'All' && j.industry !== industryFilter) return false;
      if (roleFilter !== 'All' && j.title !== roleFilter) return false;
      if (stateFilter !== 'All' && j.state && j.state !== stateFilter) return false;
      if (districtFilter !== 'All' && !j.location.toLowerCase().includes(districtFilter.toLowerCase())) return false;
      return withinPeriod(j.createdAt);
    });
    const jobIds = new Set(fJobs.map((j) => j.id));

    const fAttempts = attempts.filter((a) => candIds.has(a.candidateId) && withinPeriod(a.startedAt));
    const assessedCandIds = new Set(fAttempts.filter((a) => a.status !== 'in_progress').map((a) => a.candidateId));
    const completedAssessments = fAttempts.filter((a) => a.status === 'submitted' || a.status === 'evaluated' || a.status === 'review_requested').length;

    const fPassports = passports.filter((p) => candIds.has(p.candidateId));
    const verifiedCompetencies = new Set(
      fPassports
        .filter((p) => (p.verificationLevel ?? (p.verificationMethod === 'human_reviewed' ? 4 : 2)) >= 4)
        .map((p) => p.candidateId),
    ).size;

    const fEnrolments = enrolments.filter((en) => {
      if (partnerFilter !== 'All' && en.partnerId !== partnerFilter) return false;
      if (!candIds.has(en.candidateId) && (stateFilter !== 'All' || districtFilter !== 'All')) return false;
      return withinPeriod(en.createdAt);
    });
    const trainingCompletions = fEnrolments.filter((en) => en.status === 'completed').length;

    const fApps = applications.filter((a) => {
      if (employerFilter !== 'All' && a.employerId !== employerFilter) return false;
      if (roleFilter !== 'All' && !jobIds.has(a.jobId)) return false;
      if ((stateFilter !== 'All' || districtFilter !== 'All') && !candIds.has(a.candidateId)) return false;
      return withinPeriod(a.createdAt);
    });
    const fInterviews = interviews.filter((i) => {
      if (employerFilter !== 'All' && i.employerId !== employerFilter) return false;
      if ((stateFilter !== 'All' || districtFilter !== 'All') && !candIds.has(i.candidateId)) return false;
      return true;
    });
    const fOffers = offers.filter((o) => {
      if (employerFilter !== 'All' && o.employerId !== employerFilter) return false;
      if ((stateFilter !== 'All' || districtFilter !== 'All') && !candIds.has(o.candidateId)) return false;
      return true;
    });
    const fEmployments = employments.filter((em) => {
      if (employerFilter !== 'All' && em.employerId !== employerFilter) return false;
      if (stateFilter !== 'All' && em.state && em.state !== stateFilter) return false;
      if (districtFilter !== 'All' && em.district && em.district !== districtFilter) return false;
      if (industryFilter !== 'All' && em.industry && em.industry !== industryFilter) return false;
      if (roleFilter !== 'All' && em.roleTitle !== roleFilter) return false;
      return true;
    });

    const selfReportedPlacements = fEmployments.filter((e) => e.verificationType === 'self_reported').length;
    const employerConfirmedPlacements = fEmployments.filter((e) => !e.verificationType || e.verificationType === 'employer_confirmed').length;
    const independentlyVerifiedPlacements = fEmployments.filter((e) => e.verificationType === 'independently_verified').length;

    const empRecIds = new Set(fEmployments.map((e) => e.id));
    const ret30 = Math.max(
      fEmployments.filter((e) => e.retention30).length,
      feedbacks.filter((f) => empRecIds.has(f.employmentId) && f.milestone === '30_day' && f.status !== 'initiated').length,
    );
    const ret60 = Math.max(
      fEmployments.filter((e) => e.retention60).length,
      feedbacks.filter((f) => empRecIds.has(f.employmentId) && f.milestone === '60_day' && f.status !== 'initiated').length,
    );
    const ret90 = Math.max(
      fEmployments.filter((e) => e.retention90).length,
      feedbacks.filter((f) => empRecIds.has(f.employmentId) && f.milestone === '90_day' && f.status !== 'initiated').length,
    );

    return {
      totalCandidates: fCandidates.length,
      candidatesAssessed: assessedCandIds.size,
      assessmentsCompleted: completedAssessments,
      verifiedCompetencies,
      trainingCompletions,
      employersOnboarded: empIds.size,
      activeVacancies: fJobs.length,
      applicationsSubmitted: fApps.length,
      interviewsFacilitated: fInterviews.length,
      offersIssued: fOffers.length,
      successfulPlacements: fEmployments.length,
      selfReportedPlacements,
      employerConfirmedPlacements,
      independentlyVerifiedPlacements,
      ret30,
      ret60,
      ret90,
    };
  }, [
    candidates, attempts, passports, enrolments, employers, jobs, applications, interviews, offers, employments, feedbacks,
    stateFilter, districtFilter, industryFilter, roleFilter, partnerFilter, employerFilter, periodFilter,
  ]);

  const funnelData = [
    { stage: 'Registered', count: metrics.totalCandidates },
    { stage: 'Assessed', count: metrics.candidatesAssessed },
    { stage: 'Verified (L4+)', count: metrics.verifiedCompetencies },
    { stage: 'Applications', count: metrics.applicationsSubmitted },
    { stage: 'Interviews', count: metrics.interviewsFacilitated },
    { stage: 'Offers', count: metrics.offersIssued },
    { stage: 'Joined', count: metrics.successfulPlacements },
  ];

  const handleExportCsv = () => {
    const rows = [
      ['KaamProof Institutional Impact Report (Aggregated & Anonymised)', ''],
      ['Generated At (IST)', formatIST(Date.now())],
      ['Filters', `State=${stateFilter}; District=${districtFilter}; Industry=${industryFilter}; Role=${roleFilter}; Period=${periodFilter}`],
      ['Disclaimer', 'Registrations are NOT counted as placements. Data is aggregated and anonymised.'],
      ['Metric', 'Value'],
      ['Total candidates registered', String(metrics.totalCandidates)],
      ['Candidates assessed', String(metrics.candidatesAssessed)],
      ['Assessments completed', String(metrics.assessmentsCompleted)],
      ['Candidates with verified competencies (L4+)', String(metrics.verifiedCompetencies)],
      ['Training completions', String(metrics.trainingCompletions)],
      ['Employers onboarded', String(metrics.employersOnboarded)],
      ['Active job vacancies', String(metrics.activeVacancies)],
      ['Applications submitted', String(metrics.applicationsSubmitted)],
      ['Interviews facilitated', String(metrics.interviewsFacilitated)],
      ['Offers issued', String(metrics.offersIssued)],
      ['Successful placements (Total)', String(metrics.successfulPlacements)],
      ['  - Self-reported employment', String(metrics.selfReportedPlacements)],
      ['  - Employer-confirmed joining', String(metrics.employerConfirmedPlacements)],
      ['  - Independently verified employment', String(metrics.independentlyVerifiedPlacements)],
      ['30-day retention', String(metrics.ret30)],
      ['60-day retention', String(metrics.ret60)],
      ['90-day retention', String(metrics.ret90)],
    ];
    const csv = rows.map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaamproof_institutional_impact_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0D9488]">Aggregated & Anonymised Institutional View</p>
          <h1 className="text-2xl font-bold text-[#142B4A]">Institutional Impact Dashboard</h1>
          <p className="text-sm text-slate-600">
            Strictly separates registrations, assessment evidence, interviews, and verified employment outcomes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button
            onClick={() => setShowDefs((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#142B4A] cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" /> Definitions
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#142B4A] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#142B4A] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Save PDF / Print
          </button>
        </div>
      </div>

      {showDefs && (
        <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {METRIC_DEFINITIONS.map((m) => (
            <div key={m.metric}>
              <p className="font-bold text-[#142B4A]">{m.metric}</p>
              <p className="text-slate-600 mt-0.5">{m.def}</p>
            </div>
          ))}
        </div>
      )}

      {/* Multi-dimension Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 no-print">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#142B4A] mb-3">
          <Filter className="w-3.5 h-3.5" /> Filter Impact Aggregates
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="All">All States</option>
            {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="All">All Districts</option>
            {INDIAN_CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="All">All Industries</option>
            {industries.map((i) => <option key={i}>{i}</option>)}
          </select>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="All">All Job Roles</option>
            {roles.map((r) => <option key={r}>{r}</option>)}
          </select>
          <select value={partnerFilter} onChange={(e) => setPartnerFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="All">All Partners</option>
            {partners.map((p) => <option key={p.id} value={p.id}>{p.organisationName}</option>)}
          </select>
          <select value={employerFilter} onChange={(e) => setEmployerFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="All">All Employers</option>
            {employers.map((em) => <option key={em.id} value={em.id}>{em.brandName}</option>)}
          </select>
          <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value as typeof periodFilter)} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
            <option value="all">All Time</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="180d">Last 180 Days</option>
          </select>
        </div>
      </div>

      {/* 14 Core Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Candidates Registered', value: metrics.totalCandidates },
          { label: 'Candidates Assessed', value: metrics.candidatesAssessed },
          { label: 'Assessments Completed', value: metrics.assessmentsCompleted },
          { label: 'Verified (L4/L5)', value: metrics.verifiedCompetencies },
          { label: 'Training Completions', value: metrics.trainingCompletions },
          { label: 'Employers Onboarded', value: metrics.employersOnboarded },
          { label: 'Active Vacancies', value: metrics.activeVacancies },
          { label: 'Applications', value: metrics.applicationsSubmitted },
          { label: 'Interviews', value: metrics.interviewsFacilitated },
          { label: 'Offers Issued', value: metrics.offersIssued },
          { label: 'Total Placements', value: metrics.successfulPlacements },
          { label: '30-Day Retention', value: metrics.ret30 },
          { label: '60-Day Retention', value: metrics.ret60 },
          { label: '90-Day Retention', value: metrics.ret90 },
        ].map((m) => (
          <div key={m.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
            <p className="text-[11px] text-slate-500 leading-tight">{m.label}</p>
            <p className="mt-1.5 text-xl font-extrabold font-mono text-[#142B4A] tabular-nums">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Placement Verification Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Self-Reported Employment</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-slate-700 tabular-nums">{metrics.selfReportedPlacements}</p>
          <p className="mt-1 text-[11px] text-slate-500">Declared by candidate; awaiting employer or third-party confirmation.</p>
        </div>
        <div className="bg-white border border-blue-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-[#2563EB]">Employer-Confirmed Joining</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-[#142B4A] tabular-nums">{metrics.employerConfirmedPlacements}</p>
          <p className="mt-1 text-[11px] text-slate-500">Recorded directly by an admin-verified employer inside KaamProof.</p>
        </div>
        <div className="bg-white border border-teal-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-[#0D9488]">Independently Verified Employment</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-[#0D9488] tabular-nums">{metrics.independentlyVerifiedPlacements}</p>
          <p className="mt-1 text-[11px] text-slate-500">Verified via independent audit/documentation (when authorised).</p>
        </div>
      </div>

      {/* Funnel Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-[#142B4A] mb-1">Aggregated candidate-to-employment funnel</h2>
        <p className="text-xs text-slate-500 mb-4">Note: Registrations represent platform intake and are strictly separated from joining outcomes.</p>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} barSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
