# Security Specification — รวบรวมคำถามให้คุณหมอ

## Data Invariants
1. **No PII Storage**: `questions` documents contain only classroom nicknames (or `ไม่ประสงค์ออกนาม`), topic tags, question text, status, and optional doctor notes. No emails, phone numbers, or user accounts are stored.
2. **Strict Schema & Bounds**: Every string field enforces exact `maxLength` matching `firebase-blueprint.json` (`studentName <= 80`, `topicTag <= 80`, `questionText <= 4000`, `doctorNote <= 3000`). Shadow fields are blocked via `hasOnly`.
3. **Path Variable Hardening**: Single-document operations validate document IDs against `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
4. **Temporal & Creation Integrity**: New questions must set `createdAt == request.time`, `isAnswered == false`, and `orderNumber >= 1 && orderNumber <= 100000`.
5. **Immutable Audit Fields**: `createdAt` is immutable on update. `meta/seed` is create-once and immutable thereafter.
6. **PIN Privacy**: Raw Doctor PIN is never written to Firestore; `appSettings/doctor` stores only a 64-character lowercase hex SHA-256 hash.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Ghost/Shadow Field Injection**: Create question with extra `isAdmin: true` field.
2. **ID Poisoning**: Create question at `/questions/../../../bad$id` or 200-char ID.
3. **Resource Exhaustion (1MB String)**: Create question with 5000-char `questionText`.
4. **Type Poisoning**: Create question with `orderNumber: "1"` (string instead of int).
5. **Pre-Answered Spoofing**: Create question with `isAnswered: true`.
6. **Timestamp Forgery**: Create question with client-forged `createdAt` not equal to `request.time`.
7. **Immutable Timestamp Tampering**: Update question modifying `createdAt`.
8. **Anonymous Name Mismatch**: Create question with `isAnonymous: true` and `studentName: "FakeName"`.
9. **Empty Question Submission**: Create question with `questionText: ""`.
10. **Invalid PIN Hash Format**: Write plaintext `"1234"` into `appSettings/doctor.pinHash`.
11. **Seed Sentinel Deletion/Mutation**: Attempt to update or delete `/meta/seed`.
12. **Arbitrary Collection Write**: Attempt to read or write `/unauthorized/doc1`.
