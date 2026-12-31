# FoodCore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity isolation**: Customer `users/{uid}`, `orders`, `reservations`, and `cateringEnquiries` documents can only be read by their owning `userId` (`request.auth.uid`) or a verified admin (`isAdmin()`).
2. **No self-escalation**: On `users/{uid}` create, `role` must equal `'customer'` unless `isAdmin()`. Users cannot update their own `role` field.
3. **Email verification gate**: Every authenticated write (and the bootstrapped admin email check `hogajacquesolivier@gmail.com`) strictly requires `request.auth.token.email_verified == true`.
4. **Immutable audit & creation fields**: `createdAt` equals `request.time` on create and never changes; `userId` / `ownerId` never changes on update; `auditLogs` are append-only (no update/delete).
5. **No fake payment completion from clients**: Customer-created orders must start with `paymentStatus` in `['pending_payment', 'awaiting_gateway']` and `status == 'new'`. Only `isAdmin()` can transition orders to `verified_paid` / `refunded` / `completed`.
6. **Terminal state locking**: Once an order reaches `completed` or `cancelled`, or a reservation reaches `completed` or `cancelled`, non-admin updates are blocked.
7. **Server-side pricing validation**: Before submitting an order, totals, taxes, discounts, delivery fees, and sold-out checks are verified on Express `/api/orders/calculate`.
8. **Size & array bounds**: Every string enforces a `.size()` ceiling; every array (`items`, `favouriteSlugs`) enforces a `.size()` cap; every document ID enforces `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. Dirty Dozen Payloads (Must All Be Denied)
1. **Self-Promote Role** (`users/u1` create): `{ uid: "u1", role: "owner" }` → DENIED.
2. **Spoofed Admin Email** (unverified token `email: "hogajacquesolivier@gmail.com", email_verified: false`): read `/expenses/e1` → DENIED.
3. **Shadow Field Injection** (`orders/o1` create): valid fields + `{ isPaid: true }` → DENIED (`hasOnly` check).
4. **Cross-User Order Read** (user `u2` gets `/orders/o1` owned by `u1`) → DENIED.
5. **Blanket Order List Scraping** (user `u2` lists `/orders` without `where('userId','==','u2')`) → DENIED.
6. **Client Forged Paid Status** (`orders/o1` create with `paymentStatus: "verified_paid"`) → DENIED.
7. **Status Shortcut** (`orders/o1` create with `status: "completed"`) → DENIED.
8. **Client Mutates Completed Order** (owner updates `orders/o1` when `existing.status == "completed"`) → DENIED.
9. **Spoofed Timestamp** (`reservations/r1` create with `createdAt: "2020-01-01"`) → DENIED (`== request.time`).
10. **ID Poisoning** (`orders/<1500-char-junk>` create) → DENIED (`isValidId`).
11. **Customer Reads Staff Inventory** (customer `u1` reads `/inventoryItems/i1`) → DENIED.
12. **Tampering Audit Log** (admin or user updates/deletes `/auditLogs/l1`) → DENIED.
