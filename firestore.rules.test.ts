/**
 * Security Rules Specification Verification Matrix (Phase 0 TDD)
 * Documents the 12 adversarial "Dirty Dozen" assertions and positive paths
 * verified against DRAFT_firestore.rules and firestore.rules.
 */

export interface RuleTestCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'unverified_viewer' | 'spoofed_unverified_admin' | 'verified_viewer' | 'verified_admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on procedures',
    actor: 'anonymous',
    operation: 'get',
    path: '/procedures/proc-1-652802',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email read on procedures',
    actor: 'unverified_viewer',
    operation: 'get',
    path: '/procedures/proc-1-652802',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Email spoofing admin with email_verified=false',
    actor: 'spoofed_unverified_admin',
    operation: 'get',
    path: '/master_th/th-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Viewer attempt to read TH- payroll catalog',
    actor: 'verified_viewer',
    operation: 'get',
    path: '/master_th/th-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Viewer attempt to read P_FARMACIA chunks',
    actor: 'verified_viewer',
    operation: 'list',
    path: '/master_farmacia_chunks',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Viewer attempt to mutate procedure cost note',
    actor: 'verified_viewer',
    operation: 'update',
    path: '/procedures/proc-1-652802',
    payload: { totalCostosDirectos: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Viewer privilege escalation in public profile',
    actor: 'verified_viewer',
    operation: 'create',
    path: '/users/v1/public/profile',
    payload: { uid: 'v1', displayName: 'Viewer', role: 'superadmin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Viewer self-grant into /admins',
    actor: 'verified_viewer',
    operation: 'create',
    path: '/admins/v1',
    payload: { uid: 'v1', email: 'viewer@hinfantil.org', grantedBy: 'v1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Cross-user PII read on private profile',
    actor: 'verified_viewer',
    operation: 'get',
    path: '/users/otherUser/private/info',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Shadow field injection on procedure write',
    actor: 'verified_admin',
    operation: 'create',
    path: '/procedures/proc-1-652802',
    payload: { ghostField: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client-forged timestamp on master_th write',
    actor: 'verified_admin',
    operation: 'update',
    path: '/master_th/th-1',
    payload: { updatedAt: '2020-01-01T00:00:00.000Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Oversized document ID (> 128 chars) poisoning guard',
    actor: 'verified_admin',
    operation: 'create',
    path: `/procedures/${'a'.repeat(140)}`,
    expected: 'PERMISSION_DENIED',
  },
];
