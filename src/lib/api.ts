// Client wrapper for KaamProof server-side API endpoints

export async function draftJobDescriptionAI(input: {
  jobTitle: string;
  industry: string;
  location: string;
  requiredSkills: string[];
  experienceYears: number;
}): Promise<{ draft: string; aiAssisted: boolean; requiresHumanApproval: boolean }> {
  const res = await fetch('/api/ai/job-description', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not draft job description');
  return data;
}

export async function draftQuestionsAI(input: {
  jobRole: string;
  category: string;
  count: number;
}): Promise<{
  questions: Array<{
    type: 'mcq' | 'situational' | 'written';
    prompt: string;
    options?: string[];
    correctIndex?: number;
    rubric: string;
    maxMarks: number;
  }>;
  aiAssisted: boolean;
}> {
  const res = await fetch('/api/ai/draft-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not draft assessment questions');
  return data;
}

export async function draftAssessmentFeedbackAI(input: {
  assessmentTitle: string;
  categoryScores: Record<string, number>;
  writtenHighlights?: string;
}): Promise<{ feedback: string; aiAssisted: boolean }> {
  const res = await fetch('/api/ai/assessment-feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not generate feedback draft');
  return data;
}

export async function explainCompatibilityAI(input: {
  jobTitle: string;
  candidateName: string;
  factors: Array<{ label: string; status: string; detail: string; score: number }>;
  overallScore: number;
}): Promise<{ summary: string; aiAssisted: boolean }> {
  const res = await fetch('/api/ai/compatibility-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not generate compatibility summary');
  return data;
}

export async function generateInterviewQuestionsAI(input: {
  jobTitle: string;
  audience: 'candidate' | 'employer';
  skillGaps: string[];
}): Promise<{ questions: string[]; aiAssisted: boolean }> {
  const res = await fetch('/api/ai/interview-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not generate interview questions');
  return data;
}

export async function getPaymentConfig() {
  const res = await fetch('/api/payments/config');
  if (!res.ok) throw new Error('Unable to load payment configuration');
  return res.json() as Promise<{
    provider: 'razorpay_test' | 'development_simulation';
    keyId: string | null;
    currency: 'INR';
  }>;
}

export async function createPaymentOrder(input: {
  planId: 'starter' | 'growth';
  employerId: string;
  billingCycle: 'monthly' | 'annual';
}) {
  const res = await fetch('/api/payments/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create payment order');
  return data;
}

export async function verifyPaymentServer(input: {
  orderId: string;
  paymentId: string;
  signature: string;
  mode: 'razorpay_test' | 'development_simulation';
  planId: 'starter' | 'growth';
  billingCycle: 'monthly' | 'annual';
}) {
  const res = await fetch('/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok || !data.verified) throw new Error(data.error || 'Payment verification failed');
  return data;
}

export async function dispatchNotificationServer(input: {
  recipientEmail?: string;
  eventType: string;
  subject: string;
  message: string;
}) {
  const res = await fetch('/api/notifications/dispatch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return res.json();
}
