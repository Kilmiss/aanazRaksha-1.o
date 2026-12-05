# HarvestGuard Firestore Security Specification

## 1. Data Invariants
1. **Strict PII & Tenant Isolation**: Every farmer document (`/users/{userId}`) and all subcollections (`sales`, `transactions`, `notes`, `storageBookings`, `mandiLocks`, `transportBookings`) are readable and writable ONLY by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate Relational Sync**: Every subcollection document requires the parent `/users/{userId}` document to exist (`exists(/databases/$(database)/documents/users/$(userId))`) and requires `ownerId == request.auth.uid`.
3. **Strict Schema & No Shadow Fields**: Every `create` validates exact `hasAll` + `hasOnly` keys and enforces `.size()` bounds on every string and array (`checkedProtectionSteps.size() <= 10`).
4. **Action-Based Updates & Terminal State Locking**:
   - `sales`: Once `status == 'Paid'`, status is terminal and cannot be modified.
   - `storageBookings`, `mandiLocks`, `transportBookings`: Once `status == 'Cancelled'`, status is terminal and cannot be modified.
   - `transactions`: Append-only (no client updates; owner may delete).
   - `createdAt` and `ownerId`/`uid` are strictly immutable; `createdAt == request.time` on create and `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /users/uidA` with `auth = null`.
2. **Cross-Tenant PII Theft**: `GET /users/uidB` authenticated as `uidA`.
3. **Unverified Email Write**: `CREATE /users/uidA` with `email_verified = false`.
4. **Shadow Field Injection on Profile**: `CREATE /users/uidA` with extra ghost field `isAdmin: true`.
5. **Owner Spoofing on Sale**: `CREATE /users/uidA/sales/s1` with `ownerId: "uidB"`.
6. **Orphaned Subcollection Write**: `CREATE /users/uidA/notes/n1` when parent `/users/uidA` does not exist.
7. **ID Poisoning**: `CREATE /users/uidA/sales/bad$id!with*symbols` or ID > 128 chars.
8. **String/Array Denial-of-Wallet**: `UPDATE /users/uidA` with `name` of 500 chars or `checkedProtectionSteps` of 25 items.
9. **Client-Forged Timestamp**: `CREATE /users/uidA/sales/s2` with `createdAt` set to a past timestamp instead of `request.time`.
10. **Terminal State Reversal**: `UPDATE /users/uidA/sales/s1` changing `status` from `'Paid'` back to `'Pending'`.
11. **Value Poisoning on Allowed Update Key**: `UPDATE /users/uidA/notes/n1` setting `done: "yes"` (string instead of bool).
12. **Immutable Owner Tampering**: `UPDATE /users/uidA/storageBookings/b1` attempting to alter `ownerId` or `createdAt`.
