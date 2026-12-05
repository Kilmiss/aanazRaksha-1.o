/**
 * Dirty Dozen Security Rule Verification Matrix for HarvestGuard.
 * Mirrors security_spec.md invariants against firestore.rules.
 */
export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Read',
    operation: 'get',
    path: '/users/farmerA',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant PII Theft',
    operation: 'get',
    path: '/users/farmerB',
    authUid: 'farmerA',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/farmerA',
    authUid: 'farmerA',
    emailVerified: false,
    payload: { uid: 'farmerA', name: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Profile',
    operation: 'create',
    path: '/users/farmerA',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { uid: 'farmerA', name: 'Test', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Owner Spoofing on Sale',
    operation: 'create',
    path: '/users/farmerA/sales/sale1',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerB', crop: 'Wheat', buyer: 'Mandi', amount: 1000, status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned Subcollection Write Without Parent User Doc',
    operation: 'create',
    path: '/users/farmerNew/notes/note1',
    authUid: 'farmerNew',
    emailVerified: true,
    payload: { ownerId: 'farmerNew', category: 'pending_billing', text: 'Bill', amount: 100, dueOrTarget: '', done: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning with Invalid Symbols',
    operation: 'create',
    path: '/users/farmerA/sales/bad$id!with*symbols',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerA', crop: 'Wheat', buyer: 'Mandi', amount: 1000, status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'String & Array Denial-of-Wallet Oversize Payload',
    operation: 'update',
    path: '/users/farmerA',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { name: 'A'.repeat(500), checkedProtectionSteps: Array.from({ length: 25 }, (_, i) => `s${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Forged Timestamp on Sale Create',
    operation: 'create',
    path: '/users/farmerA/sales/sale2',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerA', crop: 'Wheat', buyer: 'Mandi', amount: 1000, status: 'Pending', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal State Reversal (Paid back to Pending)',
    operation: 'update',
    path: '/users/farmerA/sales/paidSale1',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning on Allowed Update Key',
    operation: 'update',
    path: '/users/farmerA/notes/note1',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { done: 'yes' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable Owner Tampering on Storage Booking',
    operation: 'update',
    path: '/users/farmerA/storageBookings/booking1',
    authUid: 'farmerA',
    emailVerified: true,
    payload: { ownerId: 'farmerB', status: 'Cancelled' },
    expected: 'PERMISSION_DENIED',
  },
];
