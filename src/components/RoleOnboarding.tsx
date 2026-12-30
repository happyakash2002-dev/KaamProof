import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, addDoc, collection } from 'firebase/firestore';
import { Briefcase, GraduationCap, ShieldCheck, ClipboardCheck, ArrowLeft } from 'lucide-react';
import { db, handleFirestoreError, OperationType, makeSafeId } from '../lib/firebase';
import { INDIAN_CITIES, INDIAN_STATES, UserRole } from '../types/kaamproof';
import { candidateProfileSchema, employerOnboardingSchema, trainingPartnerSchema } from '../lib/validation';

type OnboardingRole = Exclude<UserRole, 'super_admin' | 'employer_recruiter'>;

interface RoleOnboardingProps {
  user: User;
  onComplete: (role: UserRole) => void;
  onSignOut: () => void;
}

export const RoleOnboarding: React.FC<RoleOnboardingProps> = ({ user, onComplete, onSignOut }) => {
  const [selectedRole, setSelectedRole] = useState<OnboardingRole | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Candidate fields
  const [fullName, setFullName] = useState(user.displayName || '');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('Pune');
  const [stateName, setStateName] = useState('Maharashtra');
  const [education, setEducation] = useState('Graduate');
  const [experienceLevel, setExperienceLevel] = useState<'fresher' | '0_1_years' | '1_3_years' | '3_5_years' | '5_plus_years'>('1_3_years');
  const [expectedSalaryMin, setExpectedSalaryMin] = useState(20000);
  const [availability, setAvailability] = useState<'immediate' | '15_days' | '30_days' | '60_days'>('15_days');
  const [languages, setLanguages] = useState('English, Hindi');
  const [consentAssess, setConsentAssess] = useState(false);
  const [consentVisibility, setConsentVisibility] = useState(false);
  const [consentDocs, setConsentDocs] = useState(false);

  // Employer fields
  const [legalName, setLegalName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [industry, setIndustry] = useState('FMCG & Retail Distribution');
  const [companySize, setCompanySize] = useState<'1_10' | '11_50' | '51_200' | '201_500' | '500_plus'>('11_50');
  const [registeredLocation, setRegisteredLocation] = useState('Mumbai, Maharashtra');
  const [businessEmail, setBusinessEmail] = useState(user.email || '');
  const [contactPerson, setContactPerson] = useState(user.displayName || '');
  const [gstNumber, setGstNumber] = useState('');

  // Training Partner fields
  const [orgName, setOrgName] = useState('');
  const [accreditation, setAccreditation] = useState('');
  const [tpLocation, setTpLocation] = useState('Bengaluru, Karnataka');

  const submitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    setError(null);
    setSubmitting(true);

    try {
      const uid = user.uid;
      const email = user.email || '';

      if (selectedRole === 'candidate') {
        if (!consentAssess || !consentVisibility || !consentDocs) {
          setError('Please accept the required DPDP consent notices before creating your candidate profile.');
          setSubmitting(false);
          return;
        }
        const parsed = candidateProfileSchema.safeParse({
          fullName,
          city,
          state: stateName,
          education,
          experienceLevel,
          experienceYears: experienceLevel === 'fresher' ? 0 : experienceLevel === '0_1_years' ? 0.5 : experienceLevel === '1_3_years' ? 2 : experienceLevel === '3_5_years' ? 4 : 6,
          expectedSalaryMin: Number(expectedSalaryMin),
          expectedSalaryMax: Number(expectedSalaryMin) + 12000,
          availability,
          visibility: 'employers_only',
          mobileNumber: mobile,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message || 'Please check your profile fields.');
          setSubmitting(false);
          return;
        }

        await setDoc(doc(db, 'users', uid), {
          uid,
          email,
          displayName: parsed.data.fullName,
          role: 'candidate',
          status: 'active',
          photoURL: user.photoURL || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'candidates', uid), {
          userId: uid,
          fullName: parsed.data.fullName,
          city: parsed.data.city,
          state: parsed.data.state,
          education: parsed.data.education,
          experienceLevel: parsed.data.experienceLevel,
          experienceYears: parsed.data.experienceYears,
          headline: 'Field Sales & Growth Candidate',
          preferredCategories: ['Field Sales'],
          preferredLocations: [parsed.data.city],
          skills: ['Field Sales', 'Communication'],
          languages: languages.split(',').map((l) => l.trim()).filter(Boolean).slice(0, 10),
          certifications: [],
          expectedSalaryMin: parsed.data.expectedSalaryMin,
          expectedSalaryMax: parsed.data.expectedSalaryMax,
          availability: parsed.data.availability,
          visibility: 'employers_only',
          profileCompletion: 65,
          verifiedSkillScore: 0,
          assessmentStatus: 'not_started',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'candidates', uid, 'private', 'contact'), {
          userId: uid,
          email,
          mobileNumber: mobile || '',
          shareWithShortlisted: true,
          updatedAt: serverTimestamp(),
        });

        for (const purpose of ['assessment_processing', 'profile_visibility', 'document_processing', 'employer_sharing'] as const) {
          await addDoc(collection(db, 'consent_records'), {
            userId: uid,
            purpose,
            granted: true,
            noticeVersion: 'DPDP-MVP-1.0',
            createdAt: serverTimestamp(),
          });
        }
        onComplete('candidate');
      } else if (selectedRole === 'employer_owner') {
        const parsed = employerOnboardingSchema.safeParse({
          legalName,
          brandName,
          industry,
          companySize,
          registeredLocation,
          businessEmail,
          contactPerson,
          gstNumber,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message || 'Please check your business fields.');
          setSubmitting(false);
          return;
        }
        const empId = makeSafeId('emp');
        await setDoc(doc(db, 'users', uid), {
          uid,
          email,
          displayName: parsed.data.contactPerson,
          role: 'employer_owner',
          status: 'active',
          employerId: empId,
          photoURL: user.photoURL || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'employers', empId), {
          ownerId: uid,
          legalName: parsed.data.legalName,
          brandName: parsed.data.brandName,
          industry: parsed.data.industry,
          companySize: parsed.data.companySize,
          registeredLocation: parsed.data.registeredLocation,
          businessEmail: parsed.data.businessEmail,
          contactPerson: parsed.data.contactPerson,
          gstNumber: parsed.data.gstNumber || '',
          verificationStatus: 'pending',
          planId: 'free_trial',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onComplete('employer_owner');
      } else if (selectedRole === 'training_partner') {
        const parsed = trainingPartnerSchema.safeParse({
          organisationName: orgName,
          accreditationBody: accreditation,
          location: tpLocation,
          contactEmail: businessEmail,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message || 'Please check your organisation details.');
          setSubmitting(false);
          return;
        }
        const partnerId = makeSafeId('tp');
        await setDoc(doc(db, 'users', uid), {
          uid,
          email,
          displayName: parsed.data.organisationName,
          role: 'training_partner',
          status: 'pending',
          partnerId,
          photoURL: user.photoURL || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'training_partners', partnerId), {
          ownerId: uid,
          organisationName: parsed.data.organisationName,
          accreditationBody: parsed.data.accreditationBody || '',
          location: parsed.data.location,
          contactEmail: parsed.data.contactEmail,
          specialisations: ['Field Sales', 'Communication'],
          approvalStatus: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onComplete('training_partner');
      } else if (selectedRole === 'evaluator') {
        await setDoc(doc(db, 'users', uid), {
          uid,
          email,
          displayName: user.displayName || email,
          role: 'evaluator',
          status: 'pending',
          photoURL: user.photoURL || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onComplete('evaluator');
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'onboarding');
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Unable to save onboarding details.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-5 md:px-8 h-16 flex items-center justify-between">
        <span className="text-lg font-extrabold text-[#142B4A]">KaamProof</span>
        <button
          onClick={onSignOut}
          className="text-xs font-semibold text-slate-600 hover:text-[#142B4A] cursor-pointer"
        >
          Sign out ({user.email})
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center p-5 md:p-8">
        <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          {!selectedRole ? (
            <>
              <h1 className="text-2xl font-bold text-[#142B4A]">Choose how you will use KaamProof</h1>
              <p className="mt-2 text-sm text-slate-600">
                Select your account portal. Administrator access cannot be self-assigned.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    role: 'candidate' as OnboardingRole,
                    icon: ShieldCheck,
                    title: 'Candidate',
                    desc: 'Take practical assessments, build your skill passport, and apply to verified jobs for free.',
                  },
                  {
                    role: 'employer_owner' as OnboardingRole,
                    icon: Briefcase,
                    title: 'Employer',
                    desc: 'Verify your organisation, publish vacancies, inspect skill evidence, and hire.',
                  },
                  {
                    role: 'training_partner' as OnboardingRole,
                    icon: GraduationCap,
                    title: 'Training Partner',
                    desc: 'Offer skill-gap modules, enrol learners, and track completion outcomes.',
                  },
                  {
                    role: 'evaluator' as OnboardingRole,
                    icon: ClipboardCheck,
                    title: 'Human Evaluator',
                    desc: 'Request access to review assigned written, practical, and communication tasks.',
                  },
                ].map((item) => (
                  <button
                    key={item.role}
                    onClick={() => setSelectedRole(item.role)}
                    className="text-left p-5 rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-blue-50/30 transition-colors cursor-pointer"
                  >
                    <item.icon className="w-5 h-5 text-[#2563EB] mb-3" />
                    <div className="text-base font-bold text-[#142B4A]">{item.title}</div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={submitOnboarding} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#142B4A] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change portal
              </button>

              <h1 className="text-xl font-bold text-[#142B4A]">
                {selectedRole === 'candidate'
                  ? 'Candidate registration'
                  : selectedRole === 'employer_owner'
                    ? 'Employer onboarding'
                    : selectedRole === 'training_partner'
                      ? 'Training partner application'
                      : 'Evaluator access request'}
              </h1>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              {selectedRole === 'candidate' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block text-xs font-semibold text-slate-700">
                      Full name
                      <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A]" />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Mobile number (private)
                      <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 98XXXXXXXX" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A]" />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      City
                      <select value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A] bg-white">
                        {INDIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      State
                      <select value={stateName} onChange={(e) => setStateName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A] bg-white">
                        {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Highest education
                      <input required value={education} onChange={(e) => setEducation(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A]" />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Experience level
                      <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value as typeof experienceLevel)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A] bg-white">
                        <option value="fresher">Fresher</option>
                        <option value="0_1_years">0–1 years</option>
                        <option value="1_3_years">1–3 years</option>
                        <option value="3_5_years">3–5 years</option>
                        <option value="5_plus_years">5+ years</option>
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Expected monthly salary (₹ min)
                      <input type="number" min={0} value={expectedSalaryMin} onChange={(e) => setExpectedSalaryMin(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A] font-mono tabular-nums" />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Availability
                      <select value={availability} onChange={(e) => setAvailability(e.target.value as typeof availability)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A] bg-white">
                        <option value="immediate">Immediate</option>
                        <option value="15_days">Within 15 days</option>
                        <option value="30_days">Within 30 days</option>
                        <option value="60_days">Within 60 days</option>
                      </select>
                    </label>
                  </div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Languages (comma-separated)
                    <input value={languages} onChange={(e) => setLanguages(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#142B4A]" />
                  </label>
                  <div className="pt-2 space-y-2.5 border-t border-slate-200 text-xs text-slate-600">
                    <p className="font-semibold text-[#142B4A]">DPDP Privacy & Consent Notices</p>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input type="checkbox" checked={consentAssess} onChange={(e) => setConsentAssess(e.target.checked)} className="mt-0.5" />
                      <span>I consent to KaamProof processing my assessment responses to compute advisory skill evidence.</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input type="checkbox" checked={consentVisibility} onChange={(e) => setConsentVisibility(e.target.checked)} className="mt-0.5" />
                      <span>I consent to verified employers viewing my non-contact skill profile and passport (phone & email remain private until authorised).</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input type="checkbox" checked={consentDocs} onChange={(e) => setConsentDocs(e.target.checked)} className="mt-0.5" />
                      <span>I consent to secure processing of documents I choose to upload, and understand I can request correction or deletion anytime.</span>
                    </label>
                  </div>
                </>
              )}

              {selectedRole === 'employer_owner' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    Legal business name
                    <input required value={legalName} onChange={(e) => setLegalName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Brand name
                    <input required value={brandName} onChange={(e) => setBrandName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Industry
                    <input required value={industry} onChange={(e) => setIndustry(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Company size
                    <select value={companySize} onChange={(e) => setCompanySize(e.target.value as typeof companySize)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                      <option value="1_10">1–10 employees</option>
                      <option value="11_50">11–50 employees</option>
                      <option value="51_200">51–200 employees</option>
                      <option value="201_500">201–500 employees</option>
                      <option value="500_plus">500+ employees</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Registered location
                    <input required value={registeredLocation} onChange={(e) => setRegisteredLocation(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Business email
                    <input required type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Contact person
                    <input required value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    GSTIN (optional for review)
                    <input value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} placeholder="27AABCS1234F1Z5" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                  </label>
                  <p className="sm:col-span-2 text-xs text-slate-500">
                    Employer accounts start in <strong>pending</strong> verification state. Super Admin verification is required before publishing public vacancies.
                  </p>
                </div>
              )}

              {selectedRole === 'training_partner' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    Organisation name
                    <input required value={orgName} onChange={(e) => setOrgName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Accreditation body (optional)
                    <input value={accreditation} onChange={(e) => setAccreditation(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Location
                    <input required value={tpLocation} onChange={(e) => setTpLocation(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Contact email
                    <input required type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                  <p className="sm:col-span-2 text-xs text-slate-500">
                    Training partners require administrator approval and cannot modify independently verified assessment scores.
                  </p>
                </div>
              )}

              {selectedRole === 'evaluator' && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Evaluator accounts are approved by a Super Admin before gaining access to assigned subjective assessment submissions. Click below to submit your request for <strong>{user.email}</strong>.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 min-h-[44px] rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Creating account...' : 'Complete setup'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
