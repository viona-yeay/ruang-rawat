# RuangRawat Sprint 1 — Master Data Kampus, Fasilitas & QR Code, Manajemen Akun, Pelaporan Inti & Pembatalan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver all Sprint 1 (`S1-01`..`S1-07`) capabilities in `c:\laragon\www\ruangrawat` on top of the verified Sprint 0 foundation: Admin campus master data CRUD, Admin facilities + A4 QR label printing, Admin technician/user governance with active-task safety blockers, 3-role QR scanner & `/qr/{qr_token}` resolution, Pelapor damage reporting with multi-photo `before` uploads and zero-PII duplicate detection + *"Ikuti Laporan"*, plus report lists, detail lightbox/timeline, and `menunggu` self-cancellation.

**Architecture:** Extends the Laravel 13 + Inertia v3 + React 19 + Tailwind CSS v4 monolith with domain services (`FacilityConditionService`, `ReportCodeGenerator`, `UserManagementGuard`), layered RBAC (`role:...` middleware + `MasterDataPolicy` / `FacilityPolicy` / `UserPolicy` / `ReportPolicy`), `html5-qrcode` + `qrcode` client QR tooling, and light-first `RuangRawatShell` Glass Bento pages (`Dashboard-dribble.html` surface hierarchy).

**Tech Stack:** PHP 8.5.9, Laravel 13, Inertia.js v3 (`@inertiajs/react`), Wayfinder, React 19, TypeScript, Tailwind CSS v4, `lucide-react`, `html5-qrcode`, `qrcode`, `@types/qrcode`, Vite-Plus (`vp check`, `vp build`), Pint, PHPStan level 7, Pest PHP.

**Spec & Backlog:** `docs/superpowers/specs/2026-12-09-ruangrawat-design.md` (§3.1–3.4, §5) and `docs/SPRINT-BACKLOG.md` (`S1-01`–`S1-07`).

---

## Global Constraints

- **Verified Local Toolchain:** Windows + Laragon (`PHP 8.5.9`, `Composer 2.11.1`, `Node.js v24.15.0`, `Git 2.53.0`).
- **Windows PowerShell npm Rule:** ALWAYS invoke `npm.cmd` and `npx.cmd` instead of `npm`/`npx`.
- **Database Portability (MySQL Laragon → TiDB):** Zero new SQL `ENUM` columns, zero triggers/views/stored procedures; transactions use `lockForUpdate()` safely on `daily_report_sequences` (`Asia/Jakarta` date).
- **Locale, Timezone & Copy:** `APP_LOCALE=id`, `APP_FALLBACK_LOCALE=id`, `APP_TIMEZONE=Asia/Jakarta`; ALL user-facing labels, buttons, empty states, validation messages, and flash toasts MUST be written in idiomatic Bahasa Indonesia.
- **UI Architecture:** Light-first (`#f3f6f7` / `#17252c`) inside `RuangRawatShell` with `layout: null` in `resources/js/app.tsx` and `$isRuangRawatPage` in `resources/views/app.blade.php` covering `admin/*`, `facilities/*`, `reports/*`, `technician/*`, and `notifications/*`. Use `BentoCard`, `ModalDialog`, `StatusBadge`, `PriorityBadge`, `FacilityConditionBadge`, and mobile touch targets `>=44px` on QR/report creation/action controls.
- **Privacy & Safety Rules:**
  - Duplicate report alerts on `/reports/create` / `GET /facilities/{facility}/active-reports` and `/facilities/{facility}` NEVER expose reporter PII (`name`, `email`, `identity_number`, `phone`) or photos to non-owners/non-admins.
  - Watchers viewing `/reports/{report}` or `/reports` see `"Pelapor Terdaftar"` (including for timeline logs authored by `$report->reporter_id`) and zero reporter email/phone/NIM.
  - Technicians cannot open or receive links to other technicians' reports via `/facilities/{facility}` (`can_open_report = false`).
  - Admin cannot deactivate/demote self (`403`), and cannot deactivate/demote a technician holding active tasks (`ditugaskan`, `dalam_perbaikan`, `tertunda`, `menunggu_konfirmasi`) — blocked with HTTP `422` containing active count + link to `/reports?technician_id={id}`.
- **Media Storage Limits:** Photos (`before` 0–3 files) stored on Laravel `public` disk under `reports/{report_id}/before/`, validated `image|mimes:jpg,jpeg,png,webp|max:5120` (5 MB max per file).

---

## Review Focus

1. **RBAC, Self-Protection & Active-Task Blocker:** Non-admin hits to `/admin/*` return `403`; self-deactivation/self-role-change returns `403`; technician deactivation/role-change with active tasks returns `422` naming active task count and `/reports?technician_id={id}`; child dependencies on delete return clean validation/error feedback (not SQL 500).
2. **QR Security & Cross-Role Routing:** `/qr/{qr_token}` sends unauthenticated guests through `/login` preserving `url.intended`; invalid/inactive facility returns `404`; `Pelapor` lands on `/reports/create?facility={id}`; `Admin` lands on `/facilities/{facility}`; `Teknisi` lands on `/reports/{id}` ONLY with 1 active assigned task on that facility, else `/facilities/{facility}`.
3. **Zero-PII Duplicate Alerts & Watcher Privacy:** `GET /facilities/{facility}/active-reports`, `/facilities/{facility}`, `/reports?tab=watched`, and `/reports/{report}` mask reporter identity (`"Pelapor Terdaftar"`), omit PII (`email`, `phone`, `identity_number`), and keep timeline actors masked for watchers.
4. **Atomic Report Code & Facility Condition Precedence:** Concurrent-safe `ReportCodeGenerator` produces `RR-YYYYMMDD-XXXX` (`Asia/Jakarta`), creates `ReportLog` (`Created` / `Cancelled`), and updates `facilities.condition_status` via `FacilityConditionService` (`dalam_perbaikan`/`tertunda` > `menunggu`/`ditugaskan`/`menunggu_konfirmasi` > `normal`) across both `POST /reports` and `POST /reports/{report}/cancel`.
5. **Cancel Boundary & Light-First Rendering:** Only owning active Pelapor while status is `menunggu` can cancel (`403` for non-owners/other roles, `422` for progressed/terminal reports); all Sprint 1 Inertia component prefixes are registered in both `app.blade.php` and `app.tsx` (`layout: null`).

---

## Tasks Overview

- **Task 1 (`S1-Prep` + `S1-01`):** Install QR npm packages (`html5-qrcode`, `qrcode`, `@types/qrcode`), carry over Sprint 0 plumbing (`EnsureUserIsActive` guest guard, `MasterDataPolicy` Gate bindings, `app.blade.php` + `app.tsx` light-mode/layout prefixes, `RuangRawatShell` `matchPrefixes` + `router.flushAll()`, `ModalDialog` `aria-describedby`), implement `FacilityConditionService` & `ReportCodeGenerator`, and build Admin Master Data CRUD (`/admin/buildings`, `/admin/rooms`, `/admin/categories`) + `AdminMasterTabs` + TDD tests.
- **Task 2 (`S1-02`):** Implement `FacilityConditionBadge`, `QrCodeCard` (SVG + PNG download), `Admin\FacilityController` + FormRequests (read-only `condition_status`, safe delete guard, `qrPrint`), `/admin/facilities` CRUD UI, `/admin/facilities/qr-print` printable A4 grid + `FacilityManagementTest`.
- **Task 3 (`S1-03`):** Implement `UserManagementGuard`, `Admin\TechnicianController`, `Admin\UserController` + FormRequests (lowercase email normalization, self-guard `403`, active-task blocker `422` linking `/reports?technician_id={id}`), `/admin/technicians` & `/admin/users` UI + `UserAndTechnicianManagementTest`.
- **Task 4 (`S1-04`):** Implement `QrResolveController` (`/qr/{qr_token}`), `FacilityDirectoryController` (`/facilities`, `/facilities/{facility}` with privacy masking and `can_open_report`), `QrScannerModal` (`html5-qrcode` + manual code/token jump), `/facilities/index` & `/facilities/show` UI + `QrAndFacilityViewTest`.
- **Task 5 (`S1-05` & `S1-06`):** Implement `StoreReportRequest`, `ReportController` (`create`, `store`, `activeDuplicates`), `ReportWatcherController` (`POST/DELETE /reports/{report}/watch`), cascading `/reports/create` form with live safe Duplicate Alert Card & 0–3 `before` photo uploader + `ReportCreationAndDuplicateTest`.
- **Task 6 (`S1-07`):** Implement `ReportController` (`index` with Pelapor `mine`/`watched` tabs & Admin filtered queue supporting `?technician_id=`, `show` with watcher masking across report & timeline logs, `cancel` with `403`/`422` separation & condition sync), `PhotoLightboxModal`, `/reports/index`, `/reports/admin-index`, `/reports/show` UI + `ReportListDetailAndCancelTest`.
