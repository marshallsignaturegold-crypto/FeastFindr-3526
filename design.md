# FeastFind — Design System

Premium, Apple-inspired food & hospitality discovery. Pinterest-style masonry with editorial polish. Fast, addictive, visually inspiring.

## Brand
FeastFind — "Discover what's worth a seat at the table." Warm, appetizing, editorial, calm confidence.

## Typography
- Display / headings: **Fraunces** (variable serif, opsz + soft weight) — expressive, editorial, appetizing. Loaded via Google Fonts.
- Body / UI: **Plus Jakarta Sans** — clean, modern, high legibility (avoid Inter/Roboto/Space Grotesk).
- Scale: hero 3rem–4.5rem (Fraunces 500, tight leading), section 1.75rem, card title 0.95rem/600, body 1rem, meta 0.8125rem.
- Generous line-height (1.5 body), tight for large display (1.05).

## Color (CSS variables in styles.css, OKLCH)
Warm neutral canvas + single confident terracotta/amber accent. Food-appropriate, never clinical.

Light:
- background: warm cream `oklch(0.985 0.006 75)`
- foreground: deep espresso `oklch(0.22 0.02 50)`
- card: pure white `oklch(1 0 0)`
- primary (accent): terracotta `oklch(0.63 0.17 40)`
- primary-foreground: white
- secondary/muted: `oklch(0.955 0.008 70)`
- muted-foreground: `oklch(0.55 0.02 55)`
- like/heart: rose `oklch(0.62 0.2 20)`
- border: `oklch(0.9 0.008 70)`

Dark:
- background: deep charcoal-brown `oklch(0.17 0.008 50)`
- foreground: warm off-white `oklch(0.96 0.006 75)`
- card: `oklch(0.21 0.01 50)`
- primary: warm amber `oklch(0.72 0.15 55)`
- border: `oklch(1 0 0 / 8%)`

Dark mode via `.dark` class on `<html>`, toggled + persisted to localStorage (`feastfind-theme`), respects `prefers-color-scheme` on first load.

## Layout
- Masonry (CSS columns) feed: responsive 2 → 6 columns by breakpoint, `gap-4`, cards break naturally. Aspect ratio preserved per pin (width/height from data) so no layout shift.
- Max content width 1600px, generous horizontal padding.
- Sticky top nav: frosted glass (backdrop-blur, translucent bg, hairline border) — logo, AI search bar (center, expands on focus), nav icons, theme toggle, avatar/sign-in.
- Sticky category filter bar under nav: horizontal scroll pills.
- Detail view: two-column on desktop (media left, meta/actions/comments right), stacked on mobile.

## Components
- **Pin card**: rounded-2xl, overflow-hidden, subtle shadow that lifts on hover (`shadow-sm` → `shadow-xl`), image scales 1.03 on hover, hover overlay reveals Save button (top-right) + title/author (bottom). Glassmorphism action chips.
- **Buttons**: primary = terracotta solid, rounded-full for pills / rounded-xl for blocks; ghost + outline variants. Loading spinner + disabled state on all mutations.
- **Save button**: pill, filled terracotta when saved. Heart like button with burst micro-animation.
- **Avatar**: initials in a color-hashed circle (no external image dependency); optional cover image on profiles.
- **Skeletons**: shimmering rounded blocks matching card shapes for every loading state.
- **Toast/notifications**: glass cards, top-right.

## Motion (Motion library — `motion/react`)
- Page load: staggered fade+rise of cards (small, fast: 0.4s, 30ms stagger, cap the stagger so long lists don't lag).
- Save/like: spring pop; heart burst particles on like.
- Category switch + route change: quick crossfade.
- Hover: transform/shadow via CSS transitions (cheap), not JS.
- Respect `prefers-reduced-motion`.

## UX principles
- Browse without account; gate save/like/comment/follow/create behind sign-in with a graceful prompt modal.
- Infinite scroll with IntersectionObserver + skeleton batch; optimistic updates for like/save/follow/comment.
- Everything keyboard-reachable; focus-visible rings in accent.
- Image lazy loading (`loading="lazy"`, decode async), fixed aspect box to prevent CLS.
