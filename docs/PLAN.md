# Nemo — 5-Phase Implementation Plan (MVP + Post-MVP Roadmap)

This plan outlines the end-to-end roadmap to take **Nemo** from its current foundation to a **75–80% complete, submission-ready functional prototype** across **Phases 1–5**, while deferring complex or non-core v1 features to **Phases 6–8**.

---

## Current Codebase Audit (Baseline)

### What is Already Built
- **Backend (`apps/server`)**:
  - Express + TypeScript + Drizzle ORM (PostgreSQL) + Better Auth (`@better-auth/expo`).
  - User routes (`GET /api/v1/user`, `GET /api/v1/user/me`) and `requireAuth` middleware.
  - Conversations & messages schema (`apps/server/src/db/schema/chat.ts`) and CRUD routes (`/api/v1/conversations`).
  - Streaming AI chat (`/api/v1/ai`) using Vercel AI SDK (`ai`) with Tavily `webSearch` and `scrapeUrl` tools (`apps/server/src/modules/ai/ai.service.ts`).
- **Mobile (`apps/mobile`)**:
  - Expo Router app with `AuthProvider`, splash intro (`splash-intro-screen.tsx`), welcome, login, and signup screens.
  - Animated SVG **Nemo Mascot** (`src/components/mascot/Mascot.tsx`) supporting 10 expression states (`idle`, `listening`, `thinking`, `speaking`, `working`, `happy`, `sad`, `sleeping`, `surprised`, `error`), blinking, breathing, and tap reactions.
  - 5-tab `FloatingBottomNav` (`dashboard`, `transactions`, `ai`, `profile`, `settings`).
  - Streaming AI chat screen (`src/modules/dashboard/screens/dashboard-screen.tsx`) with `HistoryDrawer`, `PromptChips`, `ToolExecutionCard`, and `ChatComposer`.

### Key Gaps to Address
1. **No Financial Database Schema or APIs**: Income, expenses, budgets, savings goals, debt, and onboarding profile data do not exist yet.
2. **No Financial Onboarding**: New users go straight to `/dashboard` without guided financial setup or bank statement upload.
3. **Mock/Placeholder UI Screens**:
   - `FinanceDashboardScreen` (`apps/mobile/src/modules/finance/screens/finance-dashboard-screen.tsx`) displays hardcoded banking mock data (`$12,480.50` card balance, "Send again" contacts, static transactions).
   - `TransactionsScreen` (`apps/mobile/src/modules/transactions/screens/transactions-screen.tsx`) is a "Coming Soon" placeholder.
   - `SettingsScreen` (`apps/mobile/src/modules/settings/screens/settings-screen.tsx`) uses local-only `useState` toggles with no backend persistence, currency picker, privacy view, or conversation management.
4. **AI Lacks Financial Context**: `ai.service.ts` has generic instructions and web tools, but no access to the user's financial profile, transactions, budgets, or goals.
5. **No Bank Statement PDF Extraction** and **No Notifications/Reminders**.

---

## Core Prototype Roadmap (Phases 1–5 · Target: ~75–80% Complete)

### Phase 1: Financial Data Foundation & Guided Manual Onboarding
**Goal:** Establish the PostgreSQL financial schema and guide new users through a clean, multi-step financial onboarding flow.

- **Backend (`apps/server`)**:
  - Create `apps/server/src/db/schema/finance.ts` and export from `schema/index.ts`:
    - `financial_profiles`: `userId`, `ageRange`, `employmentStatus`, `occupation`, `currency`, `primaryIncomeSource`, `payFrequency`, `currentSavings`, `existingDebt`, `monthlyDebtRepayment`, `financialGoals` (jsonb), `financialChallenges` (jsonb), `onboardingCompleted` (boolean), `onboardingStep` (text/int).
    - `incomes`: `id`, `userId`, `source`, `amount`, `frequency`, `isEstimated`, `createdAt`.
    - `transactions`: `id`, `userId`, `type` (`income` | `expense`), `amount`, `category`, `description`, `date`, `isEstimated`, `source` (`manual` | `statement` | `onboarding`), `createdAt`.
    - `budgets`: `id`, `userId`, `category` (`overall` or category name), `monthlyLimit`, `period`.
    - `savings_goals`: `id`, `userId`, `title`, `targetAmount`, `currentAmount`, `targetDate`, `createdAt`.
  - Push schema via `pnpm --filter server db:push`.
  - Build `/api/v1/finance/profile` (`GET`, `PUT`) and `/api/v1/finance/onboarding` (`POST` to save step progress or finalize onboarding and seed initial baseline income/expense/savings records).
- **Mobile (`apps/mobile`)**:
  - Add onboarding route group (`src/app/onboarding/...`) and update `RootLayoutNav` in `src/app/_layout.tsx` to redirect authenticated users with `onboardingCompleted === false` to onboarding.
  - Build a 5-step guided onboarding flow (with progress bar, Nemo mascot encouragement, and save-and-resume):
    1. **Personal Info**: Name, age range, employment status, occupation.
    2. **Income**: Monthly/annual income, primary source, additional sources, pay frequency.
    3. **Monthly Expenses**: Quick-fill sliders/inputs for Housing/Rent, Groceries, Transport, Utilities, Shopping, Entertainment, Subscriptions, Healthcare, Other.
    4. **Savings & Commitments**: Current savings, existing debt, monthly debt repayments.
    5. **Goals & Challenges**: Multi-select chips for financial goals & current challenges + option to jump to Bank Statement Upload (Phase 2) or Finish.

---

### Phase 2: Bank Statement PDF Upload & AI Extraction
**Goal:** Allow users to upload a PDF bank statement during onboarding (or anytime later), extract structured transactions using AI, and review/edit before importing.

- **Backend (`apps/server`)**:
  - Add PDF text extraction library (e.g., `unpdf` or `pdf-parse`) and file upload handling (multipart via `multer` or base64 JSON payload with size validation).
  - Create `apps/server/src/modules/statements/`:
    - `POST /api/v1/statements/parse`: Extracts text from the uploaded PDF, uses Vercel AI SDK structured output (`generateText` with `Output.object` + Zod schema) to extract:
      - Transactions (`date`, `description`, `amount`, `type: income | expense`, `category`).
      - Summary (`totalIncome`, `totalExpenses`, `topCategories`, `detectedSubscriptions`).
    - Return clear, user-friendly error codes for encrypted, image-only/scanned, or malformed PDFs.
    - `POST /api/v1/statements/confirm`: Saves user-reviewed/edited transactions into `transactions` (`source: "statement"`) and updates `financial_profiles`.
- **Mobile (`apps/mobile`)**:
  - Install `expo-document-picker` for selecting PDF bank statements.
  - Build Statement Upload & Review screens (`src/modules/onboarding/screens/statement-upload-screen.tsx` & review modal/screen):
    - File picker + selected document preview card (filename, size, page/status).
    - Animated upload & AI parsing state featuring Nemo in `working` / `thinking` state.
    - Editable review list where users can fix categories, amounts, or remove transactions before confirming import.
    - Clear fallback allowing users to skip statement upload and complete onboarding manually.

---

### Phase 3: Financial Dashboard Overhaul & Income/Expense/Budget Management
**Goal:** Replace the mock dashboard and placeholder transactions screen with live, database-backed personal finance tracking.

- **Backend (`apps/server`)**:
  - Build `/api/v1/finance/summary` (`GET`): Computes monthly income, monthly expenses, available balance, total savings, category breakdown, budget utilization, and explicitly flags **actual** (logged/statement) vs **estimated** (onboarding baseline) figures.
  - Build full CRUD endpoints:
    - `/api/v1/finance/incomes` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)
    - `/api/v1/finance/transactions` (`GET` with category & period filters, `POST`, `PATCH /:id`, `DELETE /:id`)
    - `/api/v1/finance/budgets` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)
    - `/api/v1/finance/goals` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id` — including adding contributions)
- **Mobile (`apps/mobile`)**:
  - **Redesign `FinanceDashboardScreen`** (`src/modules/finance/screens/finance-dashboard-screen.tsx`):
    - Remove mock "card balance" and "Send again" contacts.
    - Display **Available Balance**, **Monthly Income vs Expenses**, **Savings & Debt snapshot**, and **Actual vs Estimated** data badges.
    - Add visual **Expense Breakdown** (category bars/progress) and **Monthly Budget** progress bar.
    - Show **Savings Goals** progress cards, **Recent Transactions**, and a **Quick Access to Nemo** / **Insights** card.
  - **Redesign `TransactionsScreen`** (`src/modules/transactions/screens/transactions-screen.tsx`):
    - Replace "Coming Soon" placeholder with a 3-segment view: **Transactions** | **Budgets** | **Goals**.
    - **Transactions tab**: Filter by type (All / Income / Expense), category, and time period; add/edit/delete bottom sheet (`@gorhom/bottom-sheet`) with amount, category picker, date, and description; quick trigger to upload a bank statement.
    - **Budgets tab**: Set overall monthly budget and per-category limits; view spent vs remaining with color-coded progress indicators.
    - **Goals tab**: Create savings goals, log contributions, and celebrate milestones.

---

### Phase 4: Context-Aware Nemo AI, Personalized Insights & Mascot Integration
**Goal:** Connect Nemo AI directly to the user's live financial data, surface proactive insights, and bring the mascot to life across the app.

- **Backend (`apps/server`)**:
  - Enhance `apps/server/src/modules/ai/ai.service.ts`:
    - Require auth on chat/stream routes (or pass `userId`) and inject a structured **Financial Context Snapshot** into Nemo's system instructions (monthly income, expenses, budgets, goals, top categories).
    - Add **Financial AI Tools** (`apps/server/src/ai/tools/finance.tool.ts`) so Nemo can query `getFinancialSummary`, `getTransactions`, `getBudgetStatus`, and `getSavingsGoals` on demand during multi-step reasoning.
    - Enforce strict grounding: Nemo must never invent figures or claim unrecorded data.
  - Create `GET /api/v1/finance/insights`: Generates 3–5 personalized, data-backed insights (e.g., largest expense category, over-budget warning, recurring subscription total, remaining discretionary room) cached or computed from live DB data.
- **Mobile (`apps/mobile`)**:
  - Wire the Dashboard Insights card to `/api/v1/finance/insights` with tap-to-ask-Nemo follow-up.
  - Update `PromptChips` in `src/modules/dashboard/components/prompt-chips.tsx` with financial questions from `PROJECT.md` ("How much money do I have left this month?", "Where am I spending most?", etc.).
  - Make **Nemo Mascot** contextually reactive:
    - Dashboard: `happy` when under budget / hitting goals, `surprised` or `sad` when over budget, `idle` with tap bounce otherwise.
    - AI Chat: `thinking` → `working` (tool calls) → `speaking` (streaming response) → `happy` / `error`.
    - Add subtle haptic feedback (`expo-haptics`) on mascot interactions and goal milestones.

---

### Phase 5: Notifications, User Settings, Profile Editing & Final Polish
**Goal:** Complete settings, profile/onboarding editing, notification reminders, and polish the prototype for demo & APK/TestFlight submission.

- **Backend (`apps/server`)**:
  - Add `user_preferences` table (`notificationsEnabled`, `budgetReminders`, `goalReminders`, `spendingAlerts`, `monthlySummary`, `aiTipsEnabled`, `currency`, `expoPushToken`).
  - Add `GET/PATCH /api/v1/user/preferences` and `DELETE /api/v1/conversations` (clear all history).
  - Return budget-threshold warning flags when a new expense pushes a category or monthly total over 80% / 100% of its limit.
- **Mobile (`apps/mobile`)**:
  - **Settings Screen Overhaul** (`src/modules/settings/screens/settings-screen.tsx`):
    - Persist notification preferences, Smart AI Insights toggle, and Default Currency selector (`USD`, `INR`, `EUR`, `GBP`, etc.) to `/api/v1/user/preferences`.
    - Add **Manage Conversation History** (view/clear chats), **Privacy & Data** modal/sheet, and **Account Management** (edit name, log out).
  - **Profile Screen Overhaul** (`src/modules/profile/screens/profile-screen.tsx`):
    - Display financial profile summary (occupation, pay frequency, goals, challenges) with **"Edit Financial Profile"** and **"Re-run Onboarding"** actions.
  - **Notifications (`expo-notifications`)**:
    - Request notification permissions and schedule local reminders (monthly budget check-in, savings goal reminder, monthly summary) + trigger instant local alerts when an expense crosses a spending limit.
    - Handle notification tap deep-linking to `/dashboard`, `/transactions`, or `/ai`.
  - **UI/UX & Build Polish**:
    - Audit all screens for loading skeletons, empty states, error banners, keyboard handling, and consistent typography/spacing.
    - Verify TypeScript (`tsc --noEmit`), linting (`pnpm lint`), and Expo EAS build configuration (`app.json` / `eas.json`) for Android APK & TestFlight.

---

## Deferred / Post-MVP Phases (Phases 6–8 · Remaining ~20–25%)

These features are either high-complexity, hardware/native-heavy, or non-essential for v1 and can be tackled after the core 5 phases are complete:

### Phase 6: Voice-Based Onboarding & Conversational Voice Mode
- Microphone recording (`expo-av` / `expo-audio`), Speech-to-Text (Whisper / Deepgram), and Text-to-Speech playback.
- Interactive voice onboarding mode alongside manual mode.
- Real-time `audioLevel` binding to Nemo Mascot's `listening` and `speaking` mouth animations.

### Phase 7: Advanced Analytics, Recurring Detection & Biometric Security
- Multi-month cashflow trend charts (Victory Native / React Native Skia).
- Automatic recurring bill & subscription detection engine across historical transactions.
- Functional Biometric Lock (`expo-local-authentication` for Face ID / Fingerprint app unlock).

### Phase 8: Camera Receipt OCR, Multi-Currency FX & Web Companion
- Camera/gallery receipt scanning (`expo-image-picker`) with AI line-item extraction.
- Live exchange rate conversion for multi-currency accounts.
- Syncing `apps/web` as a companion web dashboard sharing the same backend APIs.
