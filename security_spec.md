# Security Specification — HILA Notas Técnicas Quirúrgicas

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Verified Identity Required**: Every authenticated operation requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **RBAC Isolation for Master Cost Catalogs**: `master_th`, `master_farmacia_chunks`, `master_alerts_chunks`, and `master_meta` contain confidential payroll and pharmacy pricing. Only verified Super Admins (`isAdmin()`) may read or write them. Standard `viewer` users are strictly blocked (`PERMISSION_DENIED`) from reading or modifying them.
4. **Procedure Immutability for Viewers**: Verified viewers may read (`get` / bounded `list`) `procedures`, while only `isAdmin()` may create, update, or delete procedures.
5. **PII Isolation (Split Collection)**: User email/verification PII lives strictly under `/users/{userId}/private/info`, readable and writable only by the owner (`isOwner(userId)`) or `isAdmin()`, never via blanket signed-in reads.
6. **Self-Assigned Privilege Prevention**: Non-admin users creating `/users/{userId}/public/profile` can only assign `role == 'viewer'` and cannot write `/admins/{userId}`.
7. **Temporal & Key Strictness**: All writes require `updatedAt == request.time`, `updatedByUid == request.auth.uid`, strict `keys().hasAll(...)` / `keys().hasOnly(...)`, regex-validated document IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and bounded strings/lists.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read of `/procedures/proc-1-652802`**: `{ auth: null }` -> DENIED.
2. **Unverified email read of `/procedures/proc-1-652802`**: `{ auth: { uid: "u1", token: { email: "viewer@hinfantil.org", email_verified: false } } }` -> DENIED.
3. **Email spoofing admin without verified email**: `{ auth: { uid: "spoof", token: { email: "proyectos@hinfantil.org", email_verified: false } } }` on `/master_th/th-1` -> DENIED.
4. **Viewer reading Super-Admin payroll `/master_th/th-1`**: `{ auth: { uid: "v1", token: { email: "viewer@hinfantil.org", email_verified: true } } }` -> DENIED.
5. **Viewer reading pharmacy pricing `/master_farmacia_chunks/chunk_0`**: `{ auth: { uid: "v1", token: { email_verified: true } } }` -> DENIED.
6. **Viewer mutating `/procedures/proc-1-652802`**: `{ auth: { uid: "v1", token: { email_verified: true } } }` update `{ totalCostosDirectos: 0 }` -> DENIED.
7. **Self-escalation to `superadmin` in `/users/v1/public/profile`**: `{ uid: "v1", displayName: "Viewer", role: "superadmin", updatedAt: serverTime }` -> DENIED.
8. **Self-inserting into `/admins/v1`**: `{ uid: "v1", email: "viewer@hinfantil.org", grantedBy: "v1", grantedAt: serverTime }` -> DENIED.
9. **Cross-user PII read on `/users/otherUid/private/info`**: `{ auth: { uid: "v1", token: { email_verified: true } } }` -> DENIED.
10. **Shadow / Ghost field injection on `/procedures/proc-1-652802` by Admin**: `{ ...validProcedure, isApprovedSecretly: true }` -> DENIED (`hasOnly` rejects unknown key).
11. **Client-forged timestamp on `/master_th/th-1`**: `{ ...validTH, updatedAt: "2020-01-01T00:00:00Z" }` -> DENIED (`updatedAt == request.time` fails).
12. **Resource poisoning (oversized ID / array > limit)**: `/procedures/<150-char-id>` or `master_farmacia_chunks/chunk_0` with `items.size() > 300` -> DENIED.
