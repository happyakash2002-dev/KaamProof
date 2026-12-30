# KaamProof Security Specification

## Data Invariants
1. **Identity & Anti-Escalation**: No user may self-assign `super_admin` or modify their own `role` or `status`. Only verified `happyakash2002@gmail.com` or records in `/admins/{uid}` hold `super_admin`.
2. **PII Isolation**: Candidate `email`, `mobileNumber`, and resume metadata reside strictly in `/candidates/{candidateId}/private/contact`, never in the discoverable `/candidates/{candidateId}` document.
3. **Employer Verification Gate**: Non-admin employers cannot publish a job (`status: 'published'`) unless their `/employers/{employerId}` document has `verificationStatus == 'verified'`.
4. **Score Integrity**: Training partners cannot create or mutate `/skill_passports` or `/assessment_results`.
5. **Cross-Tenant Scoping**: Applications, interviews, offers, employment records, feedback, subscriptions, and payments are readable and writable only by the owning candidate, owning employer, or `super_admin`.
6. **Immutable Audit Trail**: `/audit_logs` are append-only (`update` and `delete` denied for all clients).
7. **Temporal Integrity**: `createdAt` on create and `updatedAt` on update must equal `request.time`.
8. **Terminal State Locks**: Applications marked `joined` or `withdrawn` cannot be modified by non-admin clients.

## Dirty Dozen Adversarial Payloads
1. **Role Escalation**: `POST /users/{uid}` with `{ role: "super_admin" }` -> `PERMISSION_DENIED`.
2. **Unverified Admin Spoof**: Token email equals admin string with `email_verified: false` -> `PERMISSION_DENIED`.
3. **PII Cross-Read**: Employer calls `get /candidates/{otherUid}/private/contact` -> `PERMISSION_DENIED`.
4. **Unverified Employer Job Publish**: Pending employer creates `/jobs/{id}` with `{ status: "published" }` -> `PERMISSION_DENIED`.
5. **Training Partner Score Tampering**: Training partner updates `/skill_passports/{id}` with `{ percentage: 99 }` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Candidate updates `/candidates/{uid}` adding `{ isVerified: true }` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Document ID of 200+ junk characters or spaces -> `PERMISSION_DENIED`.
8. **Cross-Candidate Application Spoof**: User A creates `/applications/{id}` with `{ candidateId: userB }` -> `PERMISSION_DENIED`.
9. **Immutable Owner Rewrite**: Employer updates `/jobs/{id}` changing `ownerId` -> `PERMISSION_DENIED`.
10. **Terminal Pipeline Reopen**: Candidate updates application after `status: "joined"` -> `PERMISSION_DENIED`.
11. **Audit Log Tampering**: User calls `delete /audit_logs/{id}` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creating a document with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
