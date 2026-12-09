# Phaze AI — Design System

Direction: **soft monochrome SaaS with a single lime accent.** White cards float on a
light grey canvas, separated by generous rounding and soft shadows rather than borders.
Near-black is the primary (pill buttons, active nav, emphasis); lime green is the only
real color and is spent sparingly on positive state and the brand mark. The sidebar is
a narrow dark icon rail. Type is geometric (Poppins), numbers are big and bold.

This is a tool recruiters sit in all day: calm, airy, dense only where data is dense.
The previous glassmorphic/gradient theme is gone.

> **Updated mid-build** to match a reference the client supplied. If you previously read
> a version of this file describing hairline borders, an indigo accent and `rounded-md`
> controls, that is superseded by everything below. Your page *layout* work still stands —
> only the surface treatment changed, and it changed in the token layer, so most of it
> carries over for free.

## Non-negotiables

1. **Borderless floating surfaces.** A card is white (`bg-card`), `rounded-2xl`, and
   lifted with `shadow-card` — **no border**. The light grey `canvas` behind it does the
   separating. Reach for a border only to divide content *inside* a surface, and then
   only `border-border`, which is nearly invisible by design. No `backdrop-blur`, no
   gradient fills as structure, no glow. Never use the legacy `glass-effect`,
   `glass-card`, `gradient-primary`, `card-shadow*`, `hover-lift`, `smooth-transition`
   classes — they are temporary aliases and must not appear in redesigned code.
2. **Tokens, never raw colors.** No `bg-blue-50`, `text-green-600`, `#hex`, or
   arbitrary `hsl()`. Use `primary`/`primary-subtle` (near-black), `brand`/`brand-subtle`
   (lime), `success`/`success-subtle`, `warning`/`warning-subtle`,
   `destructive`/`destructive-subtle`, `muted`, `surface`, `card`, `canvas`, `border`,
   `border-strong`, `foreground`, `muted-foreground`. These all work in light and dark
   mode. Raw Tailwind palette colors do not.
3. **Near-black leads, lime punctuates.** The primary button, the active nav item and
   emphasised numbers are `primary` (near-black). `brand` (lime) is reserved for the
   positive/healthy signal — a good match score, an active job, a success state, the
   new-job action. If more than one or two things on a screen are lime, cut back.
4. **Elevation is soft and wide.** `shadow-card` for resting cards, `shadow-raised` for
   something genuinely lifted, `shadow-overlay` for popovers/dialogs only. Shadows are
   low-opacity and diffuse — never a hard drop shadow, never a colored one.
5. **Generous rounding.** `rounded-2xl` (20px) for cards and panels, `rounded-xl` (16px)
   for inputs and inner wells, `rounded-full` for every button, badge, pill and avatar.
   Buttons and badges are **fully pill-shaped** — this is a signature of the look.
6. **No hover transforms.** No `hover:scale-*`, no `translateY` lifts. Hover changes
   background or border color, nothing moves. Transitions are `duration-150`/`200`.

## Type

The scale is redefined in `tailwind.config.ts` and is tighter than Tailwind's default
(`base` is 14px, not 16px). Use it as-is.

- Page title: handled by `DashboardLayout` — do not add your own `<h1>`.
- Section/card heading: `CardTitle`, or `text-lg font-semibold`.
- **Big numbers.** A KPI figure is the point of its card: `text-2xl`/`text-3xl`
  `font-bold tracking-tight`, with the label above it in `text-base text-muted-foreground`.
- Body / table cells: `text-base` (14px).
- Secondary and helper text: `text-sm text-muted-foreground` (13px).
- Overline labels: the `.section-label` class.
- Metrics and any number in a table: add `tabular` so digits don't jitter.
- Don't go above `text-2xl` anywhere in the authenticated app.

## Spacing & layout

- 4px grid. Prefer `gap-*` on a flex/grid parent over margins on children.
- Card padding `p-4`/`p-5`. Between sections `space-y-6`. Inside a card `space-y-4`.
- Dense data (tables, lists) gets tighter padding than marketing-ish surfaces.
- Use a 12-column grid (`grid-cols-12`) for asymmetric page layouts; KPI rows are
  `grid gap-4 sm:grid-cols-2 xl:grid-cols-4`.
- Everything must work from 1280px down to 390px. Tables need a horizontal scroll
  container or a card layout on mobile — never a squashed table.

## Components to reuse (do not reinvent, do not restyle)

| Need | Use |
|---|---|
| Page title, subtitle, header actions | `DashboardLayout` props `title` / `description` / `actions` |
| Candidate or job status | `<StatusBadge status={...} />` |
| KPI tile | `<MetricCard title value icon tone trend trendDirection hint />` — `tone` is `brand\|success\|warning\|danger\|neutral` |
| Match score bar | `<RoleMatchProgress percentage={n} />` |
| Recruiter verdict | `<CandidateRating vote={...} showLabel />` |
| Public page header | `<BrandHeader />` |
| Semantic chip | `<Badge variant="success\|warning\|info\|brand\|muted\|destructive\|outline" />` |
| Buttons | `<Button variant="default\|brand\|outline\|secondary\|ghost\|subtle\|destructive\|link" size="default\|sm\|lg\|icon\|icon-sm" />` — `default` is near-black, `brand` is lime |

## Required states

Every data surface must handle all four, not just the happy path:

- **Loading** — `<Skeleton />` shaped like the real content. Never a bare spinner
  where a layout can be implied, and never a layout shift when data lands.
- **Empty** — use `.empty-state`: an icon, one line of what's missing, one line of
  why/what to do, and the action button that fixes it.
- **Error** — inline, actionable, with a retry. Not a toast alone.
- **Populated** — the normal case.

Also: every icon-only button needs an `aria-label`; every input needs a real
`<Label htmlFor>`; focus rings are global, don't remove them.

## Dark mode

Every token has a dark value. Never hardcode `text-white` or `bg-white` — use
`text-primary-foreground` / `bg-card` etc. Don't add `dark:` variants for colors
that are already tokens. Note `primary` inverts in dark mode (near-black becomes
near-white) while `brand` stays lime — so "the primary button" stays correct either way.
