# RuangRawat Sprint 0 — Foundation, Portable Schema & Glass UI Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up a working Laravel 13 + Inertia.js React (TypeScript) + Tailwind CSS v4 + Laravel Reverb monolith in `c:\laragon\www\ruangrawat` with a MySQL→TiDB-portable 11-table schema, 3-role Fortify authentication & RBAC, reusable Glass Bento UI shell adapted from `Dashboard-dribble.html`, and passing automated tests.

**Architecture:** Monolithic Laravel 13 application initialized from `laravel/react-starter-kit` (headless Fortify auth + Inertia React 19 + Tailwind v4) extended with Laravel Reverb WebSockets, 7 PHP Backed Enums mapped to `VARCHAR` columns (zero native SQL `ENUM` DDL) for seamless MySQL Laragon → TiDB migration, layered Role/Active middleware & Laravel Policies, and role-specific dashboards rendered inside a shared top-pill Glass Bento shell.

**Tech Stack:** PHP 8.5.9, Laravel 13, Laravel Fortify, Laravel Reverb, Inertia.js (`inertiajs/inertia-laravel`, `@inertiajs/react`), React 19, TypeScript, Tailwind CSS v4, `lucide-react`, `laravel-echo`, `pusher-js`, MySQL 8 (Laragon) / TiDB-portable DDL, Pest PHP.

**Spec:** `docs/superpowers/specs/2026-12-09-ruangrawat-design.md` (supported by `docs/PRD.md` and `docs/SPRINT-BACKLOG.md`).

---

## Global Constraints

- **Verified Local Toolchain:** Windows + Laragon (`PHP 8.5.9`, `Composer 2.11.1`, `Node.js v24.15.0`, `Git 2.53.0`, MySQL 8 at `C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe`).
- **Windows PowerShell npm Rule:** PowerShell ExecutionPolicy blocks `npm.ps1`; EVERY npm/npx command in PowerShell MUST invoke `npm.cmd` and `npx.cmd`.
- **Database Portability (MySQL Laragon → TiDB):** ALL 11 tables MUST use engine `InnoDB`, charset `utf8mb4`, collation `utf8mb4_unicode_ci`, an explicit Primary Key on every table, `VARCHAR` columns backed by PHP Backed Enums (NEVER `$table->enum(...)`), and zero triggers, views, or stored procedures.
- **TiDB TLS Config:** `config/database.php` (`mysql` connection) MUST wire `MYSQL_ATTR_SSL_CA` via `.env`, and `.env.example` MUST expose it alongside `DB_CONNECTION=mysql` and `DB_DATABASE=ruangrawat`.
- **Locale, Timezone & Copy:** `APP_LOCALE=id`, `APP_FALLBACK_LOCALE=id`, `APP_TIMEZONE=Asia/Jakarta`; ALL user-facing labels, form inputs, navigation pills, validation errors, and flash messages MUST be written in Bahasa Indonesia.
- **Auth & RBAC Rules:** Self-registration (`/register`) ALWAYS creates `role = pelapor` and `is_active = true`; email verification does NOT block login in v1 (`MAIL_MAILER=log`); `is_active = false` blocks login AND kicks out active sessions on the next request; login preserves intended redirect URL for QR scanning.
- **Glass Bento Visual Tokens (`Dashboard-dribble.html`):** Font `'Outfit', sans-serif` (weights `300, 400, 500, 600, 700`) + `tabular-nums`; shell gradient `bg-[radial-gradient(ellipse_62%_34%_at_32%_18%,rgba(148,190,188,0.34),transparent_70%),radial-gradient(ellipse_48%_30%_at_82%_14%,rgba(44,78,94,0.42),transparent_72%),linear-gradient(180deg,#1d4955_0%,#2b5c67_17%,#79a3a1_35%,#c4d8d6_47%,#edf2f3_56%,#f3f6f7_100%)]`; Tier 1 glass chrome (`border-white/[0.22] bg-white/[0.16] backdrop-blur-md`); Tier 2 operational bento white cards (`rounded-[22px] border border-white/85 bg-white/[0.95] shadow-[0_8px_24px_rgba(20,52,60,0.05)]`); Tier 3 dark spotlight card (`rounded-[22px] border border-white/15 bg-[radial-gradient(circle_at_92%_14%,rgba(130,118,176,0.72)_0%,rgba(62,84,110,0.35)_42%,rgba(24,56,66,0)_72%),linear-gradient(155deg,#1d4551_0%,#244956_52%,#1d3d48_100%)] text-white`); Top Navigation Pill per role (NO left sidebar).
- **8 Official Status Colors:** `menunggu` (`#fff7ed` / `#c2410c`), `ditugaskan` (`#eff6ff` / `#1d4ed8`), `dalam_perbaikan` (`#fef3c7` / `#92400e`), `tertunda` (`#f3e8ff` / `#6b21a8`), `menunggu_konfirmasi` (`#e0f2fe` / `#0369a1`), `selesai` (`#e4f6ee` / `#1b8a5a`), `ditolak` (`#fee2e2` / `#b91c1c`), `dibatalkan` (`#f1f5f9` / `#475569`).
- **7 Canonical Technician Specialties → 3 Dashboard Groups:** `Elektronik & Listrik` (`elektronik_vending`, `listrik`), `AC, Air & Gedung` (`pendingin_ac`, `sanitasi_air`, `furnitur_bangunan`), `Jaringan & Umum` (`jaringan_wifi`, `umum`).
- **Media Storage Limits:** Avatar/photo uploads stored on Laravel `public` disk (`storage:link`), validated `image`, `mimes:jpg,jpeg,png,webp`, max `5120` KB (5 MB).

---

## Review Focus

1. **Mid-session deactivation kick-out:** When an Admin flips `is_active = false` on an already authenticated user, that user's very next request MUST invalidate their session, log them out, and redirect to `/login` with an Indonesian error message (pinned in Task 4).
2. **Self-registration privilege escalation:** Passing `role: 'admin'`, `is_active: false`, or `specialty: 'listrik'` in `POST /register` MUST be ignored so created accounts are always `UserRole::Pelapor` and `is_active = true` (pinned in Task 4).
3. **Intended QR URL preservation across login:** An unauthenticated user hitting a protected route (e.g., `/dashboard?from=qr` or `/profile`) and logging in MUST land on that intended URL (pinned in Task 4).
4. **TiDB DDL schema violations:** Every migration across all 11 tables MUST avoid SQL `->enum(...)` and declare explicit primary keys (`id` or `report_date`) (pinned in Task 2).
5. **Null-safe guest shared props & strict role dashboard routing:** Unauthenticated `/login` and `/register` MUST succeed with `auth.user = null`, while authenticated `/dashboard` renders the exact role component (`dashboard/pelapor`, `dashboard/admin`, `dashboard/teknisi`) with typed `auth.user` and `unreadNotificationsCount` (pinned in Task 5 & Task 6).

---

## File Structure

| Path | Responsibility |
| :--- | :--- |
| `docs/references/` | Archived `Dashboard-dribble.html` and `RuangRawat_revisi_role_admin_teknisi (1).html`. |
| `.env`, `.env.example`, `phpunit.xml`, `composer.json`, `config/database.php` | Laragon MySQL + TiDB SSL configuration, Reverb `dev` script, and fast test environment. |
| `app/Enums/*.php` | 7 PHP Backed Enums (`UserRole`, `TechnicianSpecialty`, `FacilityCondition`, `ReportPriority`, `ReportStatus`, `ReportLogAction`, `PhotoType`). |
| `database/migrations/*.php` | 11 TiDB-portable migrations (`users` columns + 10 new domain/system tables). |
| `app/Models/*.php` & `database/factories/*.php` | 10 domain Eloquent models with enum casts, relations, SLA/role helpers, and test factories. |
| `database/seeders/CampusDemoSeeder.php`, `DatabaseSeeder.php` | Idempotent campus demo seed data (accounts for 3 roles, buildings, rooms, categories, `VM-GDA-01`, sample reports). |
| `app/Providers/FortifyServiceProvider.php`, `app/Actions/Fortify/CreateNewUser.php` | Headless Fortify authentication checking `is_active` and enforcing `pelapor` self-registration. |
| `app/Http/Middleware/EnsureUserHasRole.php`, `EnsureUserIsActive.php`, `HandleInertiaRequests.php` | RBAC route guard, active-session guard, and typed Inertia shared props (`auth`, `unreadNotificationsCount`, `flash`). |
| `app/Policies/*.php` & `routes/channels.php` | `ReportPolicy`, `FacilityPolicy`, `MasterDataPolicy`, `UserPolicy`, and Reverb private channel authorization. |
| `app/Http/Controllers/DashboardController.php`, `ProfileController.php` & `app/Http/Requests/Profile/*.php` | Role-dispatched `/dashboard` and `/profile` CRUD + avatar upload/delete + password update. |
| `resources/views/app.blade.php`, `resources/css/app.css` | Indonesian `<html lang="id">`, Google Font `Outfit`, and Tailwind v4 Glass Bento styles. |
| `resources/js/types/ruangrawat.ts`, `resources/js/lib/echo.ts` | Shared TypeScript contracts and Laravel Echo Reverb client + connection hook. |
| `resources/js/components/ruangrawat/*.tsx` | Reusable Glass KPI, Bento White, Dark Spotlight, Status/Priority badges, Live pill, Modal, Toast. |
| `resources/js/layouts/ruangrawat-shell.tsx`, `auth-glass-layout.tsx` | Top-pill Glass Bento authenticated layout and centered atmospheric Auth layout. |
| `resources/js/pages/dashboard/{pelapor,admin,teknisi}.tsx`, `auth/{login,register}.tsx`, `profile/edit.tsx` | Role-specific Sprint 0 dashboards, Indonesian auth views, and profile page. |
| `tests/Feature/**/*Test.php` | Automated Pest feature tests covering schema portability, seeder, auth/RBAC, dashboards, and profile. |

---

### Task 1: Archive Reference HTMLs, Scaffold Laravel 13 React Starter Kit + Reverb & Configure MySQL/TiDB

**Files:**
- Move: `Dashboard-dribble.html` → `docs/references/Dashboard-dribble.html`
- Move: `RuangRawat_revisi_role_admin_teknisi (1).html` → `docs/references/RuangRawat_revisi_role_admin_teknisi.html`
- Create/Modify: Laravel 13 project skeleton, `composer.json`, `config/database.php`, `.env`, `.env.example`, `phpunit.xml`, `routes/web.php`

**Interfaces:**
- Consumes: Clean `c:\laragon\www\ruangrawat` workspace containing `docs/`
- Produces: Bootable Laravel 13 + Inertia React (TS) + Tailwind v4 + Fortify + Reverb + Pest codebase with `composer run dev` script and verified `storage:link`

- [ ] **Step 1: Archive reference HTML files into `docs/references/`**

Move both HTML files into `docs/references/` so the workspace root is ready for Laravel scaffolding without losing the design/domain prototypes.

Run in PowerShell:
```powershell
New-Item -ItemType Directory -Force c:\laragon\www\ruangrawat\docs\references
Move-Item "c:\laragon\www\ruangrawat\Dashboard-dribble.html" "c:\laragon\www\ruangrawat\docs\references\Dashboard-dribble.html"
Move-Item "c:\laragon\www\ruangrawat\RuangRawat_revisi_role_admin_teknisi (1).html" "c:\laragon\www\ruangrawat\docs\references\RuangRawat_revisi_role_admin_teknisi.html"
```
Expected: Root directory contains only `docs/`.

- [ ] **Step 2: Scaffold Laravel 13 React Starter Kit into `_scaffold` and merge cleanly into workspace root**

Run `composer create-project laravel/react-starter-kit _scaffold --no-interaction` inside `c:\laragon\www\ruangrawat`, delete `_scaffold\.git` if present, move all contents including dotfiles (`.env.example`, `.gitignore`, `.editorconfig`, etc.) from `_scaffold` to `c:\laragon\www\ruangrawat` without overwriting `docs/`, remove `_scaffold`, and ensure `pestphp/pest` + `pestphp/pest-plugin-laravel` are installed (`composer require pestphp/pest pestphp/pest-plugin-laravel --dev --with-all-dependencies` if absent from `composer.json`).

- [ ] **Step 3: Initialize Git on `main` (unless executing inside a separate worktree)**

Run `git init -b main`, verify `.gitignore` excludes `/node_modules`, `/vendor`, `.env`, `/public/storage`, `/public/build`, and `.superpowers/`.

- [ ] **Step 4: Install Laravel Reverb and frontend dependencies**

Run:
```powershell
php artisan install:broadcasting --reverb --no-interaction
npm.cmd install
npm.cmd install laravel-echo pusher-js lucide-react
```
Expected: `config/reverb.php`, `config/broadcasting.php`, `routes/channels.php` created; `laravel-echo`, `pusher-js`, and `lucide-react` listed in `package.json`.

- [ ] **Step 5: Configure `.env`, `.env.example`, `config/database.php`, `phpunit.xml`, `composer.json`, and `storage:link`**

1. Create local MySQL databases if MySQL service is running (`C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS ruangrawat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS ruangrawat_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`).
2. Configure `.env` and `.env.example` with:
   - `APP_NAME=RuangRawat`, `APP_LOCALE=id`, `APP_FALLBACK_LOCALE=id`, `APP_TIMEZONE=Asia/Jakarta`
   - `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=ruangrawat`, `DB_USERNAME=root`, `DB_PASSWORD=`, `MYSQL_ATTR_SSL_CA=`
   - `MAIL_MAILER=log`, `FILESYSTEM_DISK=public`
3. Verify `config/database.php` (`connections.mysql`) sets `charset => 'utf8mb4'`, `collation => 'utf8mb4_unicode_ci'`, `engine => 'InnoDB'`, and `options` filtering `MYSQL_ATTR_SSL_CA` (preserve Laravel 13's `Pdo\Mysql::ATTR_SSL_CA` on PHP 8.5 so no deprecation notice triggers).
4. Verify `phpunit.xml` defaults to `<env name="DB_CONNECTION" value="sqlite"/>` + `<env name="DB_DATABASE" value=":memory:"/>` (with commented MySQL `ruangrawat_testing` lines for explicit MySQL parity runs).
5. Ensure `composer.json` `scripts.dev` launches `php artisan serve`, `php artisan reverb:start`, and `npm.cmd run dev` (using `npx concurrently` / starter kit script).
6. Run `php artisan key:generate` and `php artisan storage:link`.

- [ ] **Step 6: Verify baseline build & starter tests pass, then commit**

Run:
```powershell
php artisan --version
php artisan test
npm.cmd run build
```
Expected: Laravel `13.x`, starter tests PASS, Vite production build exits 0.

```powershell
git add -A
git commit -m "chore: scaffold laravel 13 react starter kit with reverb and mysql-tidb config"
```

---

### Task 2: Implement 7 PHP Backed Enums & 11 Portable MySQL→TiDB Migrations

**Files:**
- Create: `app/Enums/UserRole.php`, `TechnicianSpecialty.php`, `FacilityCondition.php`, `ReportPriority.php`, `ReportStatus.php`, `ReportLogAction.php`, `PhotoType.php`
- Create: `database/migrations/2026_12_09_000100_add_ruangrawat_columns_to_users_table.php`
- Create: `database/migrations/2026_12_09_000101_create_buildings_table.php`
- Create: `database/migrations/2026_12_09_000102_create_rooms_table.php`
- Create: `database/migrations/2026_12_09_000103_create_damage_categories_table.php`
- Create: `database/migrations/2026_12_09_000104_create_facilities_table.php`
- Create: `database/migrations/2026_12_09_000105_create_daily_report_sequences_table.php`
- Create: `database/migrations/2026_12_09_000106_create_reports_table.php`
- Create: `database/migrations/2026_12_09_000107_create_report_logs_table.php`
- Create: `database/migrations/2026_12_09_000108_create_report_photos_table.php`
- Create: `database/migrations/2026_12_09_000109_create_report_watchers_table.php`
- Create: `database/migrations/2026_12_09_000110_create_notifications_table.php` (create only if starter kit did not already create `notifications`)
- Test: `tests/Feature/Database/SchemaPortabilityTest.php`

**Interfaces:**
- Consumes: `Illuminate\Database\Migrations\Migration`, `Illuminate\Support\Facades\Schema`
- Produces: 7 Backed Enums in `App\Enums\*` and all 11 spec tables in `database/migrations/`

- [ ] **Step 1: Write the failing schema portability & enum test (`tests/Feature/Database/SchemaPortabilityTest.php`)**

```php
<?php

use App\Enums\FacilityCondition;
use App\Enums\PhotoType;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;

uses(RefreshDatabase::class);

test('all eleven core tables and expected columns exist without sql enum columns', function () {
    $expectedTables = [
        'users' => ['role', 'identity_number', 'phone', 'specialty', 'avatar_path', 'is_active'],
        'buildings' => ['id', 'code', 'name', 'floors_count', 'description', 'is_active'],
        'rooms' => ['id', 'building_id', 'name', 'floor', 'is_active'],
        'damage_categories' => ['id', 'name', 'slug', 'icon', 'is_active'],
        'facilities' => ['id', 'asset_code', 'name', 'room_id', 'default_category_id', 'qr_token', 'condition_status', 'notes', 'is_active'],
        'daily_report_sequences' => ['report_date', 'last_number', 'updated_at'],
        'reports' => ['id', 'code', 'reporter_id', 'facility_id', 'damage_category_id', 'assigned_technician_id', 'location_detail', 'priority', 'status', 'description', 'rejection_reason', 'resolution_note', 'invalid_flagged_at', 'invalid_flag_note', 'sla_due_at', 'assigned_at', 'started_at', 'submitted_at', 'resolved_at', 'rejected_at', 'cancelled_at', 'rating', 'rating_comment', 'rated_at'],
        'report_logs' => ['id', 'report_id', 'actor_id', 'action', 'from_status', 'to_status', 'note', 'metadata', 'created_at'],
        'report_photos' => ['id', 'report_id', 'uploaded_by', 'type', 'path', 'original_name', 'created_at'],
        'report_watchers' => ['id', 'report_id', 'user_id', 'created_at'],
        'notifications' => ['id', 'type', 'notifiable_type', 'notifiable_id', 'data', 'read_at'],
    ];

    foreach ($expectedTables as $table => $columns) {
        expect(Schema::hasTable($table))->toBeTrue("Missing table {$table}");
        expect(Schema::hasColumns($table, $columns))->toBeTrue("Missing columns on {$table}");
    }

    foreach (glob(database_path('migrations/*.php')) as $migrationFile) {
        $content = file_get_contents($migrationFile);
        expect($content)->not->toContain('->enum(');
    }
});

test('backed enums expose exact spec values, sla hours, terminal flags, and specialty groups', function () {
    expect(array_column(UserRole::cases(), 'value'))->toBe(['pelapor', 'admin', 'teknisi']);
    expect(array_column(ReportStatus::cases(), 'value'))->toBe([
        'menunggu', 'ditugaskan', 'dalam_perbaikan', 'tertunda',
        'menunggu_konfirmasi', 'selesai', 'ditolak', 'dibatalkan',
    ]);
    expect(ReportPriority::Tinggi->slaHours())->toBe(4);
    expect(ReportPriority::Sedang->slaHours())->toBe(24);
    expect(ReportPriority::Rendah->slaHours())->toBe(72);

    expect(ReportStatus::Selesai->isTerminal())->toBeTrue();
    expect(ReportStatus::Ditolak->isTerminal())->toBeTrue();
    expect(ReportStatus::Dibatalkan->isTerminal())->toBeTrue();
    expect(ReportStatus::DalamPerbaikan->isTerminal())->toBeFalse();

    expect(TechnicianSpecialty::ElektronikVending->dashboardGroup())->toBe('Elektronik & Listrik');
    expect(TechnicianSpecialty::Listrik->dashboardGroup())->toBe('Elektronik & Listrik');
    expect(TechnicianSpecialty::PendinginAc->dashboardGroup())->toBe('AC, Air & Gedung');
    expect(TechnicianSpecialty::SanitasiAir->dashboardGroup())->toBe('AC, Air & Gedung');
    expect(TechnicianSpecialty::FurniturBangunan->dashboardGroup())->toBe('AC, Air & Gedung');
    expect(TechnicianSpecialty::JaringanWifi->dashboardGroup())->toBe('Jaringan & Umum');
    expect(TechnicianSpecialty::Umum->dashboardGroup())->toBe('Jaringan & Umum');

    expect(array_column(FacilityCondition::cases(), 'value'))->toBe(['normal', 'rusak', 'dalam_perbaikan']);
    expect(array_column(PhotoType::cases(), 'value'))->toBe(['before', 'after', 'inspection']);
    expect(count(ReportLogAction::cases()))->toBe(13);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Feature/Database/SchemaPortabilityTest.php`
Expected: FAIL (`Class "App\Enums\UserRole" not found` and missing tables).

- [ ] **Step 3: Implement the 7 PHP Backed Enums in `app/Enums/`**

Implement string-backed enums matching the exact spec values and test signatures:
- `App\Enums\UserRole` (`label(): string` returning `'Pelapor' | 'Admin' | 'Teknisi'`).
- `App\Enums\TechnicianSpecialty` (`label(): string`, `dashboardGroup(): string`).
- `App\Enums\FacilityCondition` (`label(): string`).
- `App\Enums\ReportPriority` (`label(): string`, `slaHours(): int`).
- `App\Enums\ReportStatus` (`label(): string`, `isTerminal(): bool`, `isActive(): bool`).
- `App\Enums\ReportLogAction` (`created`, `assigned`, `reassigned`, `status_changed`, `priority_changed`, `invalid_flagged`, `invalid_flag_dismissed`, `completion_submitted`, `revision_requested`, `completed`, `rejected`, `cancelled`, `rated`).
- `App\Enums\PhotoType` (`before`, `after`, `inspection`).

- [ ] **Step 4: Implement all portable migrations in `database/migrations/`**

Create each migration using `VARCHAR` columns (matching lengths from spec Section 4), explicit primary keys (`$table->id()`, `$table->date('report_date')->primary()` on `daily_report_sequences`, `$table->uuid('id')->primary()` on `notifications`), foreign keys with exact delete behaviors (`cascadeOnDelete`, `restrictOnDelete`, `nullOnDelete`), `InnoDB` + `utf8mb4_unicode_ci`, and all composite indexes:
- `users`: `(role, is_active)`
- `rooms`: `(building_id, floor)`
- `facilities`: `(room_id, is_active)`, `(condition_status)`
- `reports`: `(status, priority, sla_due_at)`, `(reporter_id, created_at)`, `(assigned_technician_id, status)`, `(facility_id, status)`, `(invalid_flagged_at)`
- `report_logs`: `(report_id, created_at)`
- `report_photos`: `(report_id, type)`
- `report_watchers`: unique `(report_id, user_id)`

- [ ] **Step 5: Run schema portability test and MySQL migration sanity check, then commit**

Run:
```powershell
php artisan test tests/Feature/Database/SchemaPortabilityTest.php
php artisan migrate:fresh --force
```
Expected: `SchemaPortabilityTest` PASSES (2 tests), and `php artisan migrate:fresh --force` succeeds cleanly against local MySQL `ruangrawat` (note: if Laragon MySQL service is paused, start MySQL service before running `migrate:fresh`).

```powershell
git add app/Enums database/migrations tests/Feature/Database/SchemaPortabilityTest.php
git commit -m "feat: add backed enums and tidb-portable schema migrations"
```

---

### Task 3: Implement 10 Eloquent Models, Factories & `CampusDemoSeeder`

**Files:**
- Modify: `app/Models/User.php`
- Create: `app/Models/Building.php`, `Room.php`, `DamageCategory.php`, `Facility.php`, `DailyReportSequence.php`, `Report.php`, `ReportLog.php`, `ReportPhoto.php`, `ReportWatcher.php`
- Modify: `database/factories/UserFactory.php`
- Create: `database/factories/BuildingFactory.php`, `RoomFactory.php`, `DamageCategoryFactory.php`, `FacilityFactory.php`, `ReportFactory.php`
- Create: `database/seeders/CampusDemoSeeder.php`
- Modify: `database/seeders/DatabaseSeeder.php`
- Test: `tests/Feature/Database/CampusDemoSeederTest.php`

**Interfaces:**
- Consumes: `App\Enums\*` and migrations from Task 2
- Produces:
  - `User::isActive(): bool`, `User::hasRole(UserRole|string ...$roles): bool`, `User::avatarUrl(): ?string`
  - `Report::isOverdue(): bool`
  - Eloquent relations (`Facility::room()`, `Room::building()`, `Report::facility()`, `Report::reporter()`, `Report::assignedTechnician()`, `Report::damageCategory()`, `Report::logs()`, `Report::photos()`, `Report::watchers()`)
  - Idempotent `CampusDemoSeeder`

- [ ] **Step 1: Write the failing model & seeder test (`tests/Feature/Database/CampusDemoSeederTest.php`)**

```php
<?php

use App\Enums\FacilityCondition;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Facility;
use App\Models\Report;
use App\Models\User;
use Database\Seeders\CampusDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('campus demo seeder is idempotent and creates all roles plus vending machine lantai 1', function () {
    $this->seed(CampusDemoSeeder::class);
    $this->seed(CampusDemoSeeder::class);

    expect(User::where('role', UserRole::Admin->value)->count())->toBe(1);
    expect(User::where('role', UserRole::Pelapor->value)->count())->toBeGreaterThanOrEqual(2);
    expect(User::where('role', UserRole::Teknisi->value)->count())->toBe(4);

    $vending = Facility::with('room.building', 'defaultCategory')
        ->where('asset_code', 'VM-GDA-01')
        ->first();

    expect($vending)->not->toBeNull();
    expect($vending->name)->toBe('Vending Machine Gedung A Lantai 1');
    expect($vending->qr_token)->toMatch('/^[0-9a-f-]{36}$/i');
    expect($vending->room->building->code)->toBe('GD-A');
    expect($vending->condition_status)->toBeInstanceOf(FacilityCondition::class);
});

test('report isOverdue respects terminal statuses and sla_due_at', function () {
    $activeOverdue = Report::factory()->create([
        'status' => ReportStatus::DalamPerbaikan,
        'priority' => ReportPriority::Tinggi,
        'sla_due_at' => now()->subHour(),
    ]);
    $completedPastDue = Report::factory()->create([
        'status' => ReportStatus::Selesai,
        'sla_due_at' => now()->subHour(),
        'resolved_at' => now(),
    ]);
    $cancelledPastDue = Report::factory()->create([
        'status' => ReportStatus::Dibatalkan,
        'sla_due_at' => now()->subHour(),
        'cancelled_at' => now(),
    ]);

    expect($activeOverdue->isOverdue())->toBeTrue();
    expect($completedPastDue->isOverdue())->toBeFalse();
    expect($cancelledPastDue->isOverdue())->toBeFalse();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Feature/Database/CampusDemoSeederTest.php`
Expected: FAIL (`Class "Database\Seeders\CampusDemoSeeder" not found` / missing models).

- [ ] **Step 3: Implement/update the 10 Eloquent models and factories**

- Configure `$fillable`, `$casts` (enum casts, `datetime`, `boolean`, `array` for `report_logs.metadata`), and bidirectional relationships across `User`, `Building`, `Room`, `DamageCategory`, `Facility`, `DailyReportSequence` (`$primaryKey = 'report_date'`, `$incrementing = false`, `$keyType = 'string'`, `const CREATED_AT = null`), `Report`, `ReportLog` (`const UPDATED_AT = null`), `ReportPhoto` (`const UPDATED_AT = null`), and `ReportWatcher` (`const UPDATED_AT = null`).
- Implement `User::isActive(): bool`, `User::hasRole(UserRole|string ...$roles): bool`, `User::avatarUrl(): ?string` (`Storage::disk('public')->url($this->avatar_path)` when non-empty), and `Report::isOverdue(): bool` (`! $this->status->isTerminal() && $this->sla_due_at?->isPast()`).
- Ensure `Facility` auto-generates `qr_token` (`Str::uuid()`) on `creating` if unset.
- Implement factories for `User` (states `admin()`, `teknisi(?TechnicianSpecialty $specialty = null)`, `pelapor()`, `inactive()`), `Building`, `Room`, `DamageCategory`, `Facility`, and `Report`.

- [ ] **Step 4: Implement `CampusDemoSeeder` and wire `DatabaseSeeder`**

Use `firstOrCreate` / `updateOrCreate` keyed by `email` / `code` / `slug` / `asset_code` so re-seeding is 100% idempotent:
- Accounts (password `Hash::make('password')`):
  - `admin@ruangrawat.test` (Admin Sarpras)
  - `pelapor@ruangrawat.test` (Andi Saputra — Mahasiswa) & `siti@ruangrawat.test` (Siti Rahma — Dosen)
  - `budi@ruangrawat.test` (Budi Santoso, `elektronik_vending`)
  - `andi@ruangrawat.test` (Andi Pratama, `pendingin_ac`)
  - `rudi@ruangrawat.test` (Rudi Hartono, `jaringan_wifi`)
  - `dimas@ruangrawat.test` (Dimas Saputra, `umum`)
- Buildings: `GD-A` (Gedung A Perkuliahan), `GD-B` (Gedung B Lab & Multimedia).
- Rooms: `Koridor Lantai 1` (`Lantai 1`, `GD-A`), `Ruang Kelas A-201` (`Lantai 2`, `GD-A`), `Toilet Umum Lantai 1` (`Lantai 1`, `GD-A`), `Ruang Multimedia B-102` (`Lantai 1`, `GD-B`).
- 6 Damage Categories (`elektronik-listrik`, `pendingin-ruangan`, `perabot-furnitur`, `sanitasi-air`, `bangunan`, `jaringan-internet`) with Lucide icon identifiers.
- Facilities: **`VM-GDA-01` (`Vending Machine Gedung A Lantai 1`)**, `AC-GDA-201` (`AC Ruang Kelas A-201`), `PROJ-GDB-102` (`Proyektor Ruang Multimedia`), `TOI-GDA-01` (`Toilet Umum Lantai 1`), `WIFI-GDA-01` (`Access Point Wi-Fi Lantai 1`), `KUR-GDA-201` (`Kursi & Meja Kelas A-201`).
- Seed 4 realistic sample reports with fixed idempotent codes (`RR-20261209-0001` through `RR-20261209-0004` via `firstOrCreate(['code' => ...])`) spanning `menunggu`, `ditugaskan`, `dalam_perbaikan`, and `selesai`, sync `daily_report_sequences` via `updateOrCreate(['report_date' => '2026-12-09'], ...)` keeping `last_number >= 4`, write initial `report_logs` only when newly created (`wasRecentlyCreated`), and synchronize `facilities.condition_status`.

- [ ] **Step 5: Run tests and seed local MySQL DB, then commit**

Run:
```powershell
php artisan test tests/Feature/Database/CampusDemoSeederTest.php
php artisan migrate:fresh --seed --force
```
Expected: Both tests PASS; `migrate:fresh --seed` completes cleanly on local MySQL `ruangrawat`.

```powershell
git add app/Models database/factories database/seeders tests/Feature/Database/CampusDemoSeederTest.php
git commit -m "feat: add domain models, factories, and idempotent campus demo seeder"
```

---

### Task 4: Configure Fortify Auth, RBAC Middleware, Core Policies, Reverb Channels & Auth Tests

**Files:**
- Modify: `app/Providers/FortifyServiceProvider.php`
- Modify: `app/Actions/Fortify/CreateNewUser.php`
- Create: `app/Http/Middleware/EnsureUserHasRole.php`, `app/Http/Middleware/EnsureUserIsActive.php`
- Modify: `bootstrap/app.php`
- Modify: `app/Http/Middleware/HandleInertiaRequests.php`
- Create: `app/Policies/ReportPolicy.php`, `FacilityPolicy.php`, `MasterDataPolicy.php`, `UserPolicy.php`
- Modify: `routes/channels.php`
- Test: `tests/Feature/Auth/AuthAndRbacTest.php`

**Interfaces:**
- Consumes: `App\Enums\UserRole`, `App\Models\User`, `App\Models\Report`, `App\Models\Facility`
- Produces:
  - Middleware aliases `role` (`EnsureUserHasRole`) & `active` (`EnsureUserIsActive`)
  - Shared Inertia props shape: `auth.user`, `unreadNotificationsCount`, `flash: { success?: string, error?: string }`
  - `ReportPolicy`, `FacilityPolicy`, `MasterDataPolicy`, `UserPolicy`
  - Reverb private channels: `App.Models.User.{id}`, `admin.reports`, `report.{reportId}`

- [ ] **Step 1: Write the failing Auth, RBAC, Session Kick-out & Policy tests (`tests/Feature/Auth/AuthAndRbacTest.php`)**

Include explicit coverage for Review Focus items #1, #2, and #3:
```php
<?php

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;

uses(RefreshDatabase::class);

beforeEach(function () {
    Route::middleware(['web', 'auth', 'active', 'role:admin'])
        ->get('/_test/admin-only', fn () => 'ok');
});

test('self registration forces pelapor role and active status even when escalated fields are submitted', function () {
    $response = $this->post('/register', [
        'name' => 'Mahasiswa Baru',
        'email' => 'mhs@kampus.test',
        'identity_number' => '2401001',
        'phone' => '08123456789',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'role' => 'admin',
        'is_active' => false,
        'specialty' => 'listrik',
    ]);

    $response->assertRedirect('/dashboard');
    $user = User::where('email', 'mhs@kampus.test')->firstOrFail();
    expect($user->role)->toBe(UserRole::Pelapor);
    expect($user->is_active)->toBeTrue();
    expect($user->specialty)->toBeNull();
});

test('inactive user cannot log in and active session is invalidated when deactivated mid-session', function () {
    $inactive = User::factory()->inactive()->create(['password' => 'Password123!']);
    $this->post('/login', ['email' => $inactive->email, 'password' => 'Password123!'])
        ->assertSessionHasErrors('email');
    $this->assertGuest();

    $active = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $this->post('/login', ['email' => $active->email, 'password' => 'Password123!'])
        ->assertRedirect('/dashboard');
    $this->get('/dashboard')->assertOk();

    $active->forceFill(['is_active' => false])->save();
    $this->get('/dashboard')->assertRedirect('/login');
    $this->assertGuest();
});

test('role middleware forbids cross-role access with 403 and preserves intended url across login', function () {
    $pelapor = User::factory()->pelapor()->create(['password' => 'Password123!']);
    $admin = User::factory()->admin()->create();

    $this->actingAs($pelapor)->get('/_test/admin-only')->assertForbidden();
    $this->actingAs($admin)->get('/_test/admin-only')->assertOk();

    auth()->logout();
    $this->get('/profile')->assertRedirect('/login');

    $this->post('/login', ['email' => $pelapor->email, 'password' => 'Password123!'])
        ->assertRedirect('/profile');
});

test('report policy enforces owner, watcher, assigned technician, and admin visibility boundaries', function () {
    $owner = User::factory()->pelapor()->create();
    $watcher = User::factory()->pelapor()->create();
    $stranger = User::factory()->pelapor()->create();
    $assignedTech = User::factory()->teknisi()->create();
    $otherTech = User::factory()->teknisi()->create();
    $admin = User::factory()->admin()->create();

    $report = Report::factory()->create([
        'reporter_id' => $owner->id,
        'assigned_technician_id' => $assignedTech->id,
        'status' => ReportStatus::Ditugaskan,
    ]);
    $report->watchers()->attach($watcher->id);

    expect($owner->can('view', $report))->toBeTrue();
    expect($watcher->can('view', $report))->toBeTrue();
    expect($assignedTech->can('view', $report))->toBeTrue();
    expect($admin->can('view', $report))->toBeTrue();
    expect($stranger->can('view', $report))->toBeFalse();
    expect($otherTech->can('view', $report))->toBeFalse();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Feature/Auth/AuthAndRbacTest.php`
Expected: FAIL (missing middleware, policies, or `CreateNewUser` role forcing).

- [ ] **Step 3: Implement Fortify customizations, RBAC middleware, policies, shared Inertia props, and Reverb channels**

1. In `app/Actions/Fortify/CreateNewUser.php`: validate `name` (required, string, max 255), `email` (required, email, unique `users`), `identity_number` (nullable, string, max 64), `phone` (nullable, string, max 32), `password`; ignore any request `role`/`is_active`/`specialty` and explicitly set `'role' => UserRole::Pelapor`, `'is_active' => true`.
2. In `app/Providers/FortifyServiceProvider.php`: configure `Fortify::loginView(fn () => Inertia::render('auth/login'))`, `Fortify::registerView(fn () => Inertia::render('auth/register'))`, and `Fortify::authenticateUsing` to locate user by email, verify `Hash::check`, and throw `ValidationException::withMessages(['email' => 'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.'])` when `! $user->isActive()`. Ensure `App\Models\User` does NOT implement `MustVerifyEmail` and remove `verified` middleware from routes so new Pelapor accounts access `/dashboard` immediately.
3. Create `EnsureUserIsActive` (if `! $request->user()?->isActive()`, call `Auth::guard('web')->logout()`, invalidate/regenerate session token, redirect `/login` with `'error'` flash `'Akun Anda sedang dinonaktifkan. Hubungi Admin Sarpras.'`) and `EnsureUserHasRole` (`abort_unless($request->user()?->hasRole(...$roles), 403)`). Register `'active'` and `'role'` aliases in `bootstrap/app.php`.
4. Implement `ReportPolicy`, `FacilityPolicy`, `MasterDataPolicy`, and `UserPolicy`:
   - `ReportPolicy@view`: admin, `$report->reporter_id === $user->id`, `$report->assigned_technician_id === $user->id`, or `$report->watchers()->where('user_id', $user->id)->exists()`.
   - `ReportPolicy@cancel`: `$user->hasRole(UserRole::Pelapor) && $report->reporter_id === $user->id && $report->status === ReportStatus::Menunggu`.
   - `FacilityPolicy@view`: any active authenticated user (`$user->isActive()`).
   - `MasterDataPolicy`: admin only.
   - `UserPolicy@deactivate` / `updateRole`: admin only, cannot target self (`$target->id !== $user->id`).
5. Update `HandleInertiaRequests::share()` to output null-safe `auth.user` (`id`, `name`, `email`, `role` string value, `role_label`, `identity_number`, `phone`, `specialty` string value, `specialty_label`, `avatar_url`, `is_active`), `unreadNotificationsCount` (`fn () => $request->user()?->unreadNotifications()->count() ?? 0`), and `flash` (`success`, `error`).
6. Register private channels in `routes/channels.php`: `App.Models.User.{id}`, `admin.reports`, and `report.{reportId}` (`$user->can('view', Report::findOrFail($reportId))`).

- [ ] **Step 4: Wire `['auth', 'active']` middleware onto `/dashboard` and temporary `/profile` stub in `routes/web.php` (before Task 5–6 replace them), then run tests**

Run: `php artisan test tests/Feature/Auth/AuthAndRbacTest.php`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```powershell
git add app/Providers/FortifyServiceProvider.php app/Actions/Fortify app/Http/Middleware app/Policies bootstrap/app.php routes/channels.php tests/Feature/Auth/AuthAndRbacTest.php
git commit -m "feat: configure fortify rbac, active-session guard, policies, and reverb channels"
```

---

### Task 5: Implement Glass Bento Design System, `RuangRawatShell`, Echo Client & Role Dashboards

**Files:**
- Modify: `resources/views/app.blade.php`
- Modify: `resources/css/app.css`
- Create: `resources/js/types/ruangrawat.ts`, `resources/js/lib/echo.ts`
- Create: `resources/js/components/ruangrawat/glass-kpi-card.tsx`, `bento-card.tsx`, `dark-spotlight-card.tsx`, `status-badge.tsx`, `priority-badge.tsx`, `live-status-pill.tsx`, `toast-banner.tsx`, `modal-dialog.tsx`
- Create: `resources/js/layouts/ruangrawat-shell.tsx`
- Create: `app/Http/Controllers/DashboardController.php`
- Modify: `routes/web.php`
- Create: `resources/js/pages/dashboard/pelapor.tsx`, `resources/js/pages/dashboard/admin.tsx`, `resources/js/pages/dashboard/teknisi.tsx`
- Test: `tests/Feature/Dashboard/DashboardShellTest.php`

**Interfaces:**
- Consumes: Shared props from `HandleInertiaRequests`, Enums & Models from Tasks 2–3, `laravel-echo`, `pusher-js`, `lucide-react`
- Produces:
  - `RuangRawatShell` (`resources/js/layouts/ruangrawat-shell.tsx`) accepting `{ title: string; headerSearchPlaceholder?: string; onSearch?: (q: string) => void; children: ReactNode }`
  - UI components in `resources/js/components/ruangrawat/*`
  - `GET /dashboard` (`DashboardController`) rendering role views `dashboard/pelapor`, `dashboard/admin`, `dashboard/teknisi` with typed `stats` and `recentReports` / `spotlightReport` props

- [ ] **Step 1: Write the failing Dashboard & Shell rendering test (`tests/Feature/Dashboard/DashboardShellTest.php`)**

```php
<?php

use App\Models\User;
use Database\Seeders\CampusDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests visiting dashboard are redirected to login', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

test('dashboard renders role-specific glass bento inertia views with real stats', function () {
    $this->seed(CampusDemoSeeder::class);

    $pelapor = User::where('email', 'pelapor@ruangrawat.test')->firstOrFail();
    $admin = User::where('email', 'admin@ruangrawat.test')->firstOrFail();
    $teknisi = User::where('email', 'budi@ruangrawat.test')->firstOrFail();

    $this->actingAs($pelapor)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/pelapor')
            ->where('auth.user.role', 'pelapor')
            ->has('stats', fn (Assert $s) => $s->hasAll(['total', 'menunggu', 'diproses', 'selesai']))
            ->has('recentReports')
        );

    $this->actingAs($admin)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/admin')
            ->where('auth.user.role', 'admin')
            ->has('stats', fn (Assert $s) => $s->hasAll(['total', 'diproses', 'menunggu_tindakan', 'kritis_sla']))
            ->has('technicianCapacity')
        );

    $this->actingAs($teknisi)->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/teknisi')
            ->where('auth.user.role', 'teknisi')
            ->where('auth.user.specialty', 'elektronik_vending')
            ->has('stats', fn (Assert $s) => $s->hasAll(['aktif', 'perlu_dimulai', 'tertunda', 'selesai_bulan_ini']))
        );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Feature/Dashboard/DashboardShellTest.php`
Expected: FAIL (starter kit `dashboard` route returns starter component without role dispatch or props).

- [ ] **Step 3: Configure `app.blade.php`, `app.css`, TypeScript types, and Echo client**

1. Update `resources/views/app.blade.php`: `<html lang="id">`, load Google Font `Outfit` (`weights 300;400;500;600;700`), preserve Vite React refresh + `@vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])` (verify starter kit `app.blade.php` pattern!).
2. Update `resources/css/app.css`: set `--font-sans: 'Outfit', ui-sans-serif, system-ui, sans-serif;` inside `@theme` and add utility classes matching `Dashboard-dribble.html` (`.bg-ruangrawat-shell`, `.glass-chrome`, `.bento-card`, `.dark-spotlight-card`).
3. Create `resources/js/types/ruangrawat.ts`: define `UserRole`, `ReportStatus`, `ReportPriority`, `TechnicianSpecialty`, `AuthUser`, `SharedPageProps`, `ReportSummary`, and `DashboardKpi`.
4. Create `resources/js/lib/echo.ts`: lazy-initialized `Echo` singleton using `PUSHER` protocol pointed at `import.meta.env.VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT`, `VITE_REVERB_SCHEME`, plus `useEchoConnectionState(): 'connected' | 'connecting' | 'disconnected'`.

- [ ] **Step 4: Build the reusable Glass Bento UI kit & `RuangRawatShell`**

Implement components directly matching `docs/references/Dashboard-dribble.html` visual tokens:
- `glass-kpi-card.tsx`: `rounded-[18px] border border-white/[0.22] bg-white/[0.16] px-4 py-3.5 backdrop-blur-md` with icon container, `text-[26px] font-light text-white tabular-nums`, optional delta badge, and vertical sparkline bars.
- `bento-card.tsx`: `rounded-[22px] border border-white/85 bg-white/[0.95] p-5 shadow-[0_8px_24px_rgba(20,52,60,0.05)]`.
- `dark-spotlight-card.tsx`: `rounded-[22px] border border-white/15 bg-[radial-gradient(circle_at_92%_14%,rgba(130,118,176,0.72)_0%,rgba(62,84,110,0.35)_42%,rgba(24,56,66,0)_72%),linear-gradient(155deg,#1d4551_0%,#244956_52%,#1d3d48_100%)] p-5 text-white shadow-[0_12px_28px_rgba(18,44,52,0.16)]`.
- `status-badge.tsx`: exact 8-status hex colors & Indonesian labels (`Menunggu`, `Ditugaskan`, `Dalam Perbaikan`, `Tertunda`, `Menunggu Konfirmasi`, `Selesai`, `Ditolak`, `Dibatalkan`).
- `priority-badge.tsx`, `live-status-pill.tsx`, `toast-banner.tsx` (auto-display `page.props.flash`), `modal-dialog.tsx`.
- `ruangrawat-shell.tsx`: Top-pill glass navigation (`Pelapor`: Ringkasan, Laporan Saya, Buat Laporan, Fasilitas & QR; `Admin`: Ringkasan, Laporan Masuk, Fasilitas & QR, Teknisi, Master Data; `Teknisi`: Ringkasan, Tugas Saya, Riwayat Selesai), search glass pill, notification bell with `unreadNotificationsCount` dot & popover, avatar dropdown (`/profile`, `/logout` via Inertia `router.post`), responsive `<768px` horizontal pill scroll. Note: For Sprint 0 routes that are implemented in Sprints 1–2 (`/reports`, `/facilities`, `/admin/*`, `/technician/*`, `/notifications`), link safely or render clean placeholder navigation targets defined only when needed—or better: check `url` cleanly with `href` strings so TypeScript compiles with zero errors without referencing non-existent Wayfinder exports!

- [ ] **Step 5: Implement `DashboardController` and the 3 Role Dashboard Pages (`pelapor.tsx`, `admin.tsx`, `teknisi.tsx`)**

- `DashboardController::__invoke(Request $request)` inspects `$request->user()->role` and queries accurate Sprint 0 metrics:
  - **Pelapor:** `stats` (`total`, `menunggu`, `diproses`, `selesai`), `recentReports` (latest 5 with facility & assigned technician name), `spotlightReport` (latest active report with 4-stage stepper progress).
  - **Admin:** `stats` (`total`, `diproses`, `menunggu_tindakan`, `kritis_sla`), `recentReports`, `technicianCapacity` (`activeTasks`, `maxSlots` based on `activeTechs * 4`, `technicians` summary list), `statusBreakdown`.
  - **Teknisi:** `stats` (`aktif`, `perlu_dimulai`, `tertunda`, `selesai_bulan_ini`), `assignedTasks`, `urgentTask`.
- Update `routes/web.php`: `Route::middleware(['auth', 'active'])->group(...)` serving `GET /dashboard` -> `DashboardController::class` (and redirect `/` -> `/dashboard` for authenticated users or `/login` for guests).
- Render all 3 React pages inside `RuangRawatShell` using Hero Header + `LiveStatusPill` + 4 `GlassKpiCard` + `BentoCard` + `DarkSpotlightCard` matching `Dashboard-dribble.html`.

- [ ] **Step 6: Run tests, TypeScript check, and Vite build, then commit**

Run:
```powershell
php artisan test tests/Feature/Dashboard/DashboardShellTest.php
npx.cmd tsc --noEmit
npm.cmd run build
```
Expected: All tests PASS, `tsc --noEmit` exits 0, `npm.cmd run build` exits 0.

```powershell
git add app/Http/Controllers/DashboardController.php resources/views/app.blade.php resources/css/app.css resources/js routes/web.php tests/Feature/Dashboard/DashboardShellTest.php
git commit -m "feat: implement glass bento design system, shell layout, and role dashboards"
```

---

### Task 6: Implement Indonesian Glass Auth Pages (`/login`, `/register`), Profile Management (`/profile`) & Final Sprint 0 Verification

**Files:**
- Create: `resources/js/layouts/auth-glass-layout.tsx`
- Create/Modify: `resources/js/pages/auth/login.tsx`, `resources/js/pages/auth/register.tsx`
- Create: `app/Http/Controllers/ProfileController.php`
- Create: `app/Http/Requests/Profile/UpdateProfileRequest.php`, `app/Http/Requests/Profile/UpdatePasswordRequest.php`
- Modify: `routes/web.php`
- Create: `resources/js/pages/profile/edit.tsx`
- Test: `tests/Feature/Profile/ProfileManagementTest.php`

**Interfaces:**
- Consumes: `RuangRawatShell`, `BentoCard`, `User::avatarUrl()`, Fortify `/login` & `/register` endpoints
- Produces:
  - `GET /profile` (`profile.edit`), `PATCH /profile` (`profile.update`), `DELETE /profile/avatar` (`profile.avatar.destroy`), `PUT /profile/password` (`profile.password.update`)
  - Clean Indonesian `/login`, `/register`, and `/profile` pages

- [ ] **Step 1: Write the failing Auth Page & Profile Management tests (`tests/Feature/Profile/ProfileManagementTest.php`)**

Include explicit coverage for Review Focus #5 (guest props `auth.user = null`) plus profile & avatar upload rules:
```php
<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guest auth pages render with null auth user', function () {
    $this->get('/login')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('auth.user', null)
        );

    $this->get('/register')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/register')
            ->where('auth.user', null)
        );
});

test('authenticated user can update profile, upload valid avatar, and reject oversized or non-image avatars', function () {
    Storage::fake('public');
    $user = User::factory()->pelapor()->create();

    $this->actingAs($user)->get('/profile')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('profile/edit'));

    $this->actingAs($user)->patch('/profile', [
        'name' => 'Andi Updated',
        'identity_number' => '2401999',
        'phone' => '081999888777',
        'avatar' => UploadedFile::fake()->image('avatar.png', 256, 256),
    ])->assertRedirect('/profile');

    $user->refresh();
    expect($user->name)->toBe('Andi Updated');
    expect($user->avatar_path)->not->toBeNull();
    Storage::disk('public')->assertExists($user->avatar_path);

    $this->actingAs($user)->patch('/profile', [
        'name' => 'Andi Updated',
        'avatar' => UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf'),
    ])->assertSessionHasErrors('avatar');

    $this->actingAs($user)->patch('/profile', [
        'name' => 'Andi Updated',
        'avatar' => UploadedFile::fake()->image('huge.jpg')->size(6000),
    ])->assertSessionHasErrors('avatar');

    $oldPath = $user->avatar_path;
    $this->actingAs($user)->delete('/profile/avatar')->assertRedirect('/profile');
    expect($user->fresh()->avatar_path)->toBeNull();
    Storage::disk('public')->assertMissing($oldPath);
});

test('user can update password only with valid current password', function () {
    $user = User::factory()->pelapor()->create(['password' => 'OldPass123!']);

    $this->actingAs($user)->put('/profile/password', [
        'current_password' => 'WrongPass!',
        'password' => 'NewPass123!',
        'password_confirmation' => 'NewPass123!',
    ])->assertSessionHasErrors('current_password');

    $this->actingAs($user)->put('/profile/password', [
        'current_password' => 'OldPass123!',
        'password' => 'NewPass123!',
        'password_confirmation' => 'NewPass123!',
    ])->assertRedirect('/profile');

    expect(Hash::check('NewPass123!', $user->fresh()->password))->toBeTrue();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php artisan test tests/Feature/Profile/ProfileManagementTest.php`
Expected: FAIL (missing `/profile` routes & controller, or starter kit auth component paths differ).

- [ ] **Step 3: Implement `AuthGlassLayout`, `auth/login.tsx`, `auth/register.tsx`, `ProfileController`, and `profile/edit.tsx`**

1. Build `resources/js/layouts/auth-glass-layout.tsx` using the exact RuangRawat teal-slate gradient shell and centered `rounded-[24px] border border-white/85 bg-white/[0.95] shadow-[0_20px_50px_rgba(12,35,42,0.18)]` card.
2. Implement `resources/js/pages/auth/login.tsx` and `resources/js/pages/auth/register.tsx` in Bahasa Indonesia (email/password + remember me + status/error alert on login; Nama Lengkap, Email Kampus, NIM/NIP opsional, No. HP opsional, Password & Konfirmasi pada register). Remove unused starter-kit WorkOS/two-factor links if not configured in v1.
3. Implement `UpdateProfileRequest` (`name` required, `identity_number` nullable max 64, `phone` nullable max 32, `avatar` nullable `image|mimes:jpg,jpeg,png,webp|max:5120`), `UpdatePasswordRequest` (`current_password` `current_password`, `password` confirmed `Password::defaults()`), and `ProfileController` (storing avatar in `avatars/` on `public` disk, deleting old avatar file upon replacement or `destroyAvatar()`, returning `redirect()->route('profile.edit')->with('success', ...)`).
4. Wire `/profile`, `/profile/avatar`, and `/profile/password` routes inside `['auth', 'active']` in `routes/web.php`, create `resources/js/pages/profile/edit.tsx` inside `RuangRawatShell`, and remove/update any starter-kit placeholder imports if unused so `npx.cmd tsc --noEmit` stays completely clean.

- [ ] **Step 4: Run complete Sprint 0 verification suite (Pest, TypeScript, Vite build, and MySQL parity)**

Run:
```powershell
php artisan test
npx.cmd tsc --noEmit
npm.cmd run build
```
Expected: ALL tests in `tests/` PASS (`0` failures), `tsc --noEmit` exits 0, `npm.cmd run build` exits 0.

- [ ] **Step 5: Commit**

```powershell
git add app/Http/Controllers/ProfileController.php app/Http/Requests/Profile resources/js/layouts/auth-glass-layout.tsx resources/js/pages/auth resources/js/pages/profile routes/web.php tests/Feature/Profile/ProfileManagementTest.php
git commit -m "feat: add indonesian glass auth pages and profile avatar management"
```
