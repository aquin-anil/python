# Security Specification — PyStep Firestore Rules

## 1. Data Invariants
1. A user can only read, create, update, or delete documents under `/users/{userId}` where `userId == request.auth.uid` and `request.auth.token.email_verified == true`.
2. Every document under `/users/{userId}` enforces strict key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) so shadow fields are impossible.
3. No PII (`email`, `phone`, `address`) is stored in Firestore user profile documents.
4. All path variables (`userId`, `progressId`, `itemId`, `activityId`) are validated with `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, length <= 128).
5. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`; `createdAt`, `uid`, and `ownerId` are immutable after creation.
6. All arrays (`completedLessons`, `completedChallenges`, `completedQuizzes`, `completedProjects`) are strictly size-bounded (`<= 100`) and element-type-checked when non-empty.
7. `activity` events are append-only (`create` and `read`, no arbitrary edits to XP history).

## 2. Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice`.
2. Authenticated user `bob` reading `/users/alice/progress/main`.
3. Unverified email user (`email_verified: false`) writing `/users/alice`.
4. User `alice` creating `/users/alice` with `uid: "bob"` (identity spoofing).
5. User `alice` creating `/users/alice` with shadow field `isAdmin: true`.
6. User `alice` updating `/users/alice` and mutating immutable `createdAt`.
7. User `alice` writing `/users/alice/progress/main` with `xp: -50` or `xp: 999999999`.
8. User `alice` writing `/users/alice/progress/main` with `completedLessons` array of size 101.
9. User `alice` writing `/users/alice/progress/main` with `completedLessons: [123]` (non-string item).
10. User `alice` writing `/users/alice/savedCode/ch1-l1` with a 50KB `code` string (> 20000 chars).
11. User `alice` writing `/users/alice/activity/ev1` with client-forged `createdAt` not equal to `request.time`.
12. User `alice` listing `/users` collection (no blanket list on `/users`).
