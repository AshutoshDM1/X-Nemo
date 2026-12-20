# Nemo Mobile Design System & UI Template

> Canonical design reference derived from the **Profile**, **Settings**, and **Notifications** screens. All future screen redesigns (Dashboard, Transactions, AI Chat, Auth, Onboarding) must follow this document.

---

## 1. Design Philosophy

- **Style:** **Monochrome Mobile UI with Pastel Accents**
- **Core Rules:**
  - Crisp `#FFFFFF` page canvas with soft `#F5F5F7` grouped section cards.
  - High-contrast `#111827` monochrome ink and primary pill actions.
  - **Zero shadows / elevations:** No `shadow-*` classes anywhere. Use `shadow-none` and `style={{ shadowOpacity: 0, elevation: 0 }}` on HeroUI `Card` / `Surface` components.
  - **Minimal copy & no clutter:** Keep list rows to a clean icon + single-line title + right control/chevron. Avoid multi-line subtitle descriptions inside settings/action rows.
  - **HeroUI Native everywhere:** Use `heroui-native` components (`Button`, `Dialog`, `PressableFeedback`, `Switch`, `Chip`, `Avatar`, `Spinner`, `TextField`, `Input`, `Label`) instead of raw React Native `<Modal>`, `Alert.alert()`, or plain `<Pressable>` on interactive cards/rows.

---

## 2. Color Tokens

### Surfaces & Canvas
| Token | Hex | Usage |
|---|---|---|
| Canvas | `#FFFFFF` | Page background, SafeAreaView, modal/dialog surfaces |
| Card Surface | `#F5F5F7` | Grouped section cards (`rounded-3xl`), inactive list options |
| Secondary Control | `#F3F4F6` | Circular header back buttons, secondary pills |
| Input Surface | `#F8FAFC` | Text input fill (`border-[#E5E7EB]`) |

### Ink & Primary Actions
| Token | Hex | Usage |
|---|---|---|
| Primary Ink / Fill | `#111827` | Headings, row titles, primary monochrome pill buttons |
| Secondary Ink | `#374151` / `#4B5563` | Dialog body text, secondary labels |
| Muted Ink | `#6B7280` | Section overlines, emails, chevrons |
| Brand Blue | `#0047FF` | Floating bottom nav dock, active links, financial goal chips |
| Destructive Fill | `#EB3B3B` | Primary destructive CTA (`Log Out`, `Clear All`) |
| Destructive Ink | `#DC2626` | Destructive icons (`Trash9`) and alert text |
| Positive / Income | `#10B981` / `#059669` | Income amounts and positive indicators |

### Pastel Bento & Icon Badge Accents
| Accent | Hex | Usage |
|---|---|---|
| Lavender | `#F3BAFF` | Account status, Alerts / Notifications bento & icon badges |
| Lavender Ring | `#E879F9` | Double-ring border around centered profile `Avatar` |
| Butter Yellow | `#FEF09C` | Pay Frequency, Currency, Calendar bento & icon badges |
| Mint Green | `#B3F7D0` | Employment, Smart AI, Active status chips & badges |
| Sky Blue | `#BFE3FF` | Occupation, Privacy, Financial Summaries badges |
| Soft Coral | `#FEE2E2` | Destructive actions & Spending Limit Alerts icon badges |

---

## 3. Typography

- **Font Family:** **Plus Jakarta Sans** (`PlusJakartaSans_400Regular`, `PlusJakartaSans_500Medium`, `PlusJakartaSans_600SemiBold`, `PlusJakartaSans_700Bold`), loaded in [apps/mobile/src/app/_layout.tsx](file:///c:/Users/runak/Coding/Work/Nemo/apps/mobile/src/app/_layout.tsx) and mapped in [apps/mobile/src/global.css](file:///c:/Users/runak/Coding/Work/Nemo/apps/mobile/src/global.css).
- **Rule:** Always include `font-sans` on every `<Text>` and `<TextInput>` so React Native Web and native Android/iOS never fall back to system fonts (`Segoe UI` / `Roboto`).

### Type Scale
| Role | Classes |
|---|---|
| Page Header Title | `font-sans text-[22px] font-bold tracking-tight text-[#111827]` |
| Hero Display Name | `font-sans text-[22px] font-bold text-[#111827]` |
| Bento Metric Value | `font-sans text-[18px] font-bold text-[#111827]` |
| Section Card Title | `font-sans text-[17px] font-bold text-[#111827]` |
| Section Overline | `font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]` |
| Row Title | `font-sans text-[14px] font-semibold text-[#111827]` (or `text-[15px] font-bold` for featured link cards) |
| Bento Label | `font-sans text-[12px] font-medium text-[#1F2937]/80` |
| Chip / Badge | `font-sans text-[11px] font-semibold` |

---

## 4. Layout & Shape Patterns

### Top Bar Header
- Left-aligned row (`px-5 pt-2 pb-3`, `gap-3`, `bg-white`):
  - `Button` (`isIconOnly`, `variant="secondary"`, `h-10 w-10 rounded-full bg-[#F3F4F6]`) with `<ArrowLeft size={18} color="#111827" />`.
  - `22px` Bold page title.

### 2×2 Pastel Bento Grid
- Container: `gap-3`, two `flex-row gap-3` rows.
- Card: `flex-1 overflow-hidden rounded-2xl bg-[pastel] px-4 py-3.5`, wrapped in `PressableFeedback` + `PressableFeedback.Highlight` when interactive.
- Left: `12px` label + `18px` bold value (`numberOfLines={1}`).
- Right: `h-10 w-10 items-center justify-center rounded-xl bg-white/60` icon badge.

### Grouped Section Cards
- Container: `gap-4 rounded-3xl bg-[#F5F5F7] p-5`.
- Icon badge: `h-11 w-11 items-center justify-center rounded-2xl` with `bg-white` or pastel accent fill.
- Interactive rows: Wrapped in `PressableFeedback` + `PressableFeedback.Highlight` (`overflow-hidden rounded-2xl p-1`) with `<ChevronRight size={16} color="#6B7280" />` on navigation/picker rows.

### Pill Action Buttons
- Full-width or equal-split `flex-row gap-2.5` pills (`rounded-full`, `h-12` or `h-[52px]`).
- Use `numberOfLines={1}` on `Button.Label` inside split-width rows so labels never wrap onto two lines.

### Floating Bottom Navigation Clearance
- Tab screens use `SafeAreaView` with `edges={["top"]}` and `ScrollView` `contentContainerStyle={{ paddingBottom: 108 }}` so content scrolls cleanly behind the floating `#0047FF` bottom nav dock.

---

## 5. Standard Component & Icon Stack

- **UI Kit:** `heroui-native` (`Button`, `Dialog`, `PressableFeedback`, `Switch`, `Chip`, `Avatar`, `Spinner`, `TextField`, `Input`, `Label`, `Card`, `Separator`, `Surface`)
- **Popups & Confirmations:** Always use HeroUI `Dialog` (`Dialog.Portal`, `Dialog.Overlay`, `Dialog.Content`, `Dialog.Title`, `Dialog.Description`, `Dialog.Close`) instead of raw `<Modal>` or `Alert.alert()`.
- **Icons:** `reicon-react-native` (`ArrowLeft`, `ChevronRight`, `Bell`, `BellRing`, `Autobrightness`, `DollarCircle`, `Shield`, `Briefcase`, `Calendar`, `Check`, `Envelope`, `User`, `Pen`, `Document`, `Download`, `Logout`, `Trash9`, `FaceScanCircle`, `Home`, `ChartBarTrendUp`, `Settings`, etc.).

---

## 6. Reference Implementations

- [profile-screen.tsx](file:///c:/Users/runak/Coding/Work/Nemo/apps/mobile/src/modules/profile/screens/profile-screen.tsx)
- [settings-screen.tsx](file:///c:/Users/runak/Coding/Work/Nemo/apps/mobile/src/modules/settings/screens/settings-screen.tsx)
- [notifications-screen.tsx](file:///c:/Users/runak/Coding/Work/Nemo/apps/mobile/src/modules/settings/screens/notifications-screen.tsx)
- [floating-bottom-nav.tsx](file:///c:/Users/runak/Coding/Work/Nemo/apps/mobile/src/components/navigation/floating-bottom-nav.tsx)
