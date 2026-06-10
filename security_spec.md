# Security Specification: Attribute-Based Access Control & Zero-Trust Firestore Rules

This document specifies the security schemas, state invariants, threat profiles, and validation logic designed to protect user identity and resume data for the application.

## 1. Data Invariants

Our zero-trust security architecture guarantees the following core assertions at the database level:

1. **Identity Isolation (User Profiles):** 
   - A User document can only be created at path `/users/{userId}` if `userId == request.auth.uid`. No user can read, write, or query another user's database entry.
   - Profile creation is locked to the matching Authenticated User ID (`id`), conforming to strict schema shapes.

2. **Owner Restrictive Access (Resumes):**
   - Resumes reside in a flat, globally indexed collection `/resumes/{resumeId}`.
   - Any read, write, update, or search operation is gated by `resource.data.userId == request.auth.uid` or `incoming().userId == request.auth.uid`.
   - Access permission is non-transferable. Even if a user knows a third-party `resumeId`, Firestore denies all access if the request's `auth.uid` mismatch is detected.

3. **Schema Constraint & Key Preservation:**
   - On creation, user profiles and resumes must present all mandatory properties. No unmapped "ghost fields" (or custom RBAC escalations like `isAdmin`) can be injected.
   - Key attributes like `id` and `userId` are strictly immutable after initial creation.

4. **Temporal Consistency:**
   - Client-supplied timeline values (`createdAt`, `updatedAt`) are matched directly against the server-authoritative context (`request.time`). Clients cannot forge dates.

---

## 2. The "Dirty Dozen" Threat Vectors & Malicious Payloads

The following scenarios describe malicious payloads and state-shortcutting attempts. Our rules must mathematically deny every single one of these:

### Identity & Access Spoofing Attacks
1. **The Hijacker (User profile spoofing):** Authentication token contains UID `attacker_123`, but makes a `create` request to `/users/victim_456` with a registration payload for the victim's email.
2. **The Spy (Unowned resume extraction):** Auth token contains UID `attacker_123`, but executes a `get` document read on `/resumes/victim_resume_abc`.
3. **The Interceptor (List-query leakage sweep):** Authenticated reader `attacker_123` executes a broad collection query on `/resumes` without filtering by their own `userId` in hopes of broad scraping.

### Field Integrity & Value Poisoning
4. **The Ghost Field (Privilege escalation / shadow metadata):** Attacker writes a resume containing a shadow field `"isVerifiedPartner": true` or `"role": "admin"`.
5. **The Memory Poison (Overflow / Denial-of-Wallet):** Attacker submits a resume where `"title"` or `"id"` contains a 500KB random binary buffer to blow up storage costs or corrupt page layouts.
6. **The Orphaned Record (Owner mismatch):** Attacker writes a resume at `/resumes/resume_999` with document payload setting `"userId"` to `"victim_777"` instead of their own authenticated UID.

### Temporal Integrity & Verification
7. **The Retrofitter (Forged history creation):** Attacker creates a resume document setting `"createdAt"` manually to `"2020-01-01T00:00:00Z"` to fake professional longevity.
8. **The Timewarp (Forged update velocity):** Attacker updates a resume setting `"updatedAt"` to a static point or a date in the future, avoiding the required synchronous `request.time` server verification.
9. **The Unverified Hacker (Unverified Email Write):** Attacker registers with a forged or unverified email token (`request.auth.token.email_verified == false`) and attempts write operations against active user indices.

### Path & Field Immutability Hacks
10. **The ID Poison (Malformed path injection):** Attacker invokes write targeting document ID `/resumes/malicious$#_123` containing special characters to poison database indices.
11. **The Shape Shifter (Type spoofing):** Attacker registers a resume setting `"data"` to a plain string `"broken_string_value"` instead of a structured child map.
12. **The Immutable Switcher (Ownership stealing during patch):** Attacker patches a resume, changing the immutable `"userId"` property from their own UID to another user's UID.

---

## 3. Threat Assessment Matrix

| Vector ID | Target Collection | Threat Type | Vulnerability Checked | Expected Status |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `/users/{userId}` | ID Hijacking | Mismatched Auth UID vs Path Variable | **PERMISSION_DENIED** |
| **02** | `/resumes/{resumeId}` | PII Read Leak | Read unowned resume file | **PERMISSION_DENIED** |
| **03** | `/resumes` | Query Scrape | List query without owned userId constraint | **PERMISSION_DENIED** |
| **04** | `/resumes/{resumeId}` | Shadow Field | Append unrecognized structure fields | **PERMISSION_DENIED** |
| **05** | `/resumes/{resumeId}` | Denial of Wallet | Exceeding string length safety bounds | **PERMISSION_DENIED** |
| **06** | `/resumes/{resumeId}` | Relational Spoof | Document userId differs from write token | **PERMISSION_DENIED** |
| **07** | `/resumes/{resumeId}` | Timeline Forgery | Forged `createdAt` timestamp | **PERMISSION_DENIED** |
| **08** | `/resumes/{resumeId}` | Timewarp | Write update bypassing `request.time` | **PERMISSION_DENIED** |
| **09** | `/users/{userId}` | Identity Spoof | Creating users as unverified auth session | **PERMISSION_DENIED** |
| **10** | `/resumes/{resumeId}` | Index Poison | Document string ID violates regex bounds | **PERMISSION_DENIED** |
| **11** | `/resumes/{resumeId}` | Structure Poison | Casting structured child maps as string | **PERMISSION_DENIED** |
| **12** | `/resumes/{resumeId}` | Ownership theft | Mutating immutable owner userId during update | **PERMISSION_DENIED** |
