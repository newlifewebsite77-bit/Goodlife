# GOOD SCAN IMAGING — Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity Isolation (PII)**: `users/{userId}` and `appointments/{appointmentId}` contain PII (email, phone, customer name). Only the document owner (`request.auth.uid`) or a verified admin (`isAdmin()`) may read or list these documents.
2. **Zero Self-Assigned Admin Roles (Custom Claims + Protected Registry)**: Admin authorization requires an email-verified Firebase token matching either (a) signed Firebase custom claims (`admin == true` or `role in ['admin', 'super_admin']`), (b) a protected `/admins/{uid}` role document (`role in ['admin', 'super_admin']`), or (c) the verified owner bootstrap account. No non-admin user may write to `/admins/{userId}` or inject `role`/`isAdmin` fields into `/users/{userId}`.
3. **Public Booking Integrity**: Public booking creation (`appointments/{appointmentId}`) MUST enforce `appointmentId == bookingId.lower()`, `status == 'Pending'`, `adminNotes == ''`, valid `bookingId` regex (`^GSI-[0-9]{8}-[A-Z0-9]{4,8}$`), bounded strings, non-negative `priceAtBooking`, and server timestamp `createdAt == request.time && updatedAt == request.time`. If email-verified signed-in user, `userId` must match `request.auth.uid`; if unauthenticated or unverified guest, `userId` must be `""`.
4. **Price Snapshot & Immutability**: Once an appointment is created, `bookingId`, `userId`, `priceAtBooking`, and `createdAt` are immutable across updates.
5. **Customer Cancellation Guard & Terminal State Lock**: Customers may ONLY transition their own booking from `Pending` or `Confirmed` to `Cancellation Requested` (updating only `['status', 'updatedAt']`). Customers may NEVER set `status` to `Confirmed` or `Completed`, modify `adminNotes`, or modify a `Completed`/`Cancelled` booking.
6. **Catalogue & Settings Governance**: Public visitors may ONLY read published services (`active == true`), `gallery` items, and `businessSettings/main` (list disabled). All write/update/delete operations and draft/inactive service reads are strictly restricted to verified admins (`isAdmin()`).
7. **Immutable Audit Trail**: `activityLogs` are append-only by admins (`allow update, delete: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Self-Admin Escalation**: Customer writes `/admins/{uid}` with `{ uid, email, role: "super_admin" }`.
2. **Shadow Field Injection on User**: Customer updates `/users/{uid}` adding `{ isAdmin: true }`.
3. **Unverified Admin Email Spoof**: User with `email: "dinanath8899kumar@gmail.com"` and `email_verified: false` tries to list `/appointments`.
4. **PII Blanket Read**: Customer A tries `get` on `/users/{customerB}` or `/appointments/{customerB_booking}`.
5. **Client-Delegated List Scraping**: Customer A runs unfiltered `list` on `/appointments` without `where("userId", "==", auth.uid)`.
6. **Public Booking Status Forgery**: Public form attempts to create an appointment with `{ status: "Confirmed" }`.
7. **Public Booking Admin Notes Forgery**: Public form attempts to create an appointment with `{ adminNotes: "Free VIP" }`.
8. **Identity Spoofing on Booking**: Signed-in Customer A creates an appointment with `{ userId: "customer-B-uid" }`.
9. **Customer Self-Confirmation**: Customer updates own booking `{ status: "Completed" }`.
10. **Price Snapshot Tampering**: Update request attempts to change `priceAtBooking` from `3500` to `0`.
11. **Terminal State Violation**: Customer tries to alter a booking whose `status` is already `"Completed"`.
12. **ID Poisoning & Resource Exhaustion**: Write to `/appointments/{1500-char-id}` or payload with 50KB `additionalMessage`.
