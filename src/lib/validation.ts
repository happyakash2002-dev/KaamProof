import { z } from 'zod';

// Validations mirrored directly from firebase-blueprint.json maxLength & pattern constraints
export const safeIdSchema = z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/);

export const candidateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  education: z.string().trim().min(2, 'Education is required').max(120),
  experienceLevel: z.enum(['fresher', '0_1_years', '1_3_years', '3_5_years', '5_plus_years']),
  experienceYears: z.number().min(0).max(40),
  headline: z.string().trim().max(160).optional(),
  expectedSalaryMin: z.number().min(0).max(10000000),
  expectedSalaryMax: z.number().min(0).max(10000000),
  availability: z.enum(['immediate', '15_days', '30_days', '60_days']),
  visibility: z.enum(['employers_only', 'public', 'private']),
  mobileNumber: z.string().trim().regex(/^[+0-9\-\s]{8,20}$/, 'Enter a valid 8–15 digit phone number').optional().or(z.literal('')),
});

export const employerOnboardingSchema = z.object({
  legalName: z.string().trim().min(2, 'Legal business name is required').max(160),
  brandName: z.string().trim().min(2, 'Brand name is required').max(120),
  industry: z.string().trim().min(2, 'Industry is required').max(100),
  companySize: z.enum(['1_10', '11_50', '51_200', '201_500', '500_plus']),
  registeredLocation: z.string().trim().min(2, 'Registered location is required').max(160),
  businessEmail: z.string().trim().email('Enter a valid business email').max(160),
  contactPerson: z.string().trim().min(2, 'Contact person is required').max(120),
  gstNumber: z.string().trim().max(24).optional(),
});

export const trainingPartnerSchema = z.object({
  organisationName: z.string().trim().min(2, 'Organisation name is required').max(160),
  accreditationBody: z.string().trim().max(160).optional(),
  location: z.string().trim().min(2, 'Location is required').max(120),
  contactEmail: z.string().trim().email('Enter a valid email').max(160),
});

export const jobFormSchema = z.object({
  title: z.string().trim().min(3, 'Job title is required').max(140),
  department: z.string().trim().max(100).optional(),
  industry: z.string().trim().min(2).max(100),
  description: z.string().trim().min(20, 'Provide a clear job description').max(4000),
  requiredEducation: z.string().trim().max(120).optional(),
  minExperienceYears: z.number().min(0).max(30),
  location: z.string().trim().min(2, 'Location is required').max(120),
  state: z.string().trim().max(80).optional(),
  salaryMin: z.number().min(0),
  salaryMax: z.number().min(0),
  employmentType: z.enum(['full_time', 'part_time', 'contract', 'field_commission']),
  minAssessmentScore: z.number().min(0).max(100),
  openings: z.number().int().min(1).max(500),
  deadline: z.string().max(40).optional(),
});

export function validateResumeFile(file: File): string | null {
  const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!allowed.includes(file.type) && !/\.(pdf|doc|docx)$/i.test(file.name)) {
    return 'Only PDF, DOC, or DOCX resume files are accepted.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'File exceeds the 5 MB limit.';
  }
  return null;
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}
