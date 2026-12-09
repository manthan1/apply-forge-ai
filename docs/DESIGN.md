# Phaze AI — Design System

Direction: **modern SaaS, clean and flat.** Think Linear, Vercel, Stripe dashboards.
This is a tool recruiters sit in all day; it should feel calm, dense where data is
dense, and quiet everywhere else. The previous glassmorphic/gradient theme is gone.

## Non-negotiables

1. **Flat surfaces only.** Every surface is an opaque token color plus a `1px`
   border. No `backdrop-blur`, no gradient fills as structure, no glow.
   Never use the legacy `glass-effect`, `glass-card`, `gradient-primary`,
   `card-shadow*`, `hover-lift`, `smooth-transition` classes — they are
   temporary aliases and must not appear in redesigned code.
2. **Tokens, never raw colors.** No `bg-blue-50`, `text-green-600`, `#hex`, or
   arbitrary `hsl()`. Use `primary`, `primary-subtle`, `success`/`success-subtle`,
   `warning`/`warning-subtle`, `info`/`info-subtle`, `destructive`/`destructive-subtle`,
   `muted`, `surface`, `card`, `canvas`, `border`, `border-strong`, `foreground`,
   `muted-foreground`. These all work in light and dark mode. Raw Tailwind palette
   colors do not.
3. **One accent.** `primary` (indigo) marks the single most important action or
   the active nav item on a screen. If three things on screen are indigo, two are wrong.
   Everything else is neutral; color beyond that is reserved for semantic state.
4. **Elevation is restrained.** `shadow-xs` for resting cards, `shadow-card` for
   something lifted, `shadow-overlay` for popovers/dialogs only. Depth should come
   from the border first.
5. **Radius from the scale.** `rounded-md` for controls, `rounded-lg` for cards and
   panels. Never `rounded-2xl`/`rounded-3xl`/`rounded-full` on a container (pills and
   avatars excepted).
6. **No hover transforms.** No `hover:scale-*`, no `translateY` lifts. Hover changes
   background or border color, nothing moves. Transitions are `duration-150`/`200`.

## Type

The scale is redefined in `tailwind.config.ts` and is tighter than Tailwind's default
(`base` is 14px, not 16px). Use it as-is.

- Page title: handled by `DashboardLayout` — do not add your own `<h1>`.
- Section/card heading: `CardTitle`, or `text-md font-semibold`.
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
| Buttons | `<Button variant="default\|outline\|secondary\|ghost\|subtle\|destructive\|link" size="default\|sm\|lg\|icon\|icon-sm" />` |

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
that are already tokens.
