## Goal
Add a light/dark mode toggle to the app and remove the footer text "Built for graduation project · ResumeIQ" from the landing page.

## Changes

### 1. Add a light theme to the design system
- `src/index.css`: add a `.light` (or `:root` light variant) block with HSL tokens mirroring the existing dark palette — light background/card/popover, darker foreground, adjusted borders, muted, sidebar tokens. Keep primary indigo and accent cyan but tuned for contrast on light surfaces. Remove the fixed `background-image: var(--gradient-hero)` from `body` or scope it so it works on both themes (use a lighter radial gradient for light mode).
- Tailwind already has `darkMode: ["class"]` configured, so toggling the `dark` class on `<html>` will switch tokens. We'll invert the convention: define tokens under `:root` as light (default) and under `.dark` as the current dark values — this matches Tailwind's `darkMode: "class"` expectation.

### 2. Theme provider + persistence
- Create `src/components/ThemeProvider.tsx`: small context that reads/writes `localStorage` key `resumeiq-theme` (`"light" | "dark" | "system"`), applies the `dark` class to `document.documentElement`, and listens to system preference when set to `system`. Default = `system`.
- Wrap the app in `src/App.tsx` with `<ThemeProvider defaultTheme="dark">` so existing users keep the current dark look unless they toggle.

### 3. Toggle UI
- Create `src/components/ThemeToggle.tsx`: an icon button using `lucide-react` `Sun` / `Moon`, calling the provider to switch between light and dark. Use the existing `Button` component (`variant="ghost" size="icon"`).
- Place the toggle in:
  - `src/components/AppLayout.tsx` header, just before the email/logout area (visible on all authenticated pages).
  - `src/pages/Landing.tsx` header, next to the "Sign in" button (visible to logged-out visitors).
  - Optionally `src/pages/Auth.tsx` header area for consistency.

### 4. Remove footer text
- `src/pages/Landing.tsx`: delete the `<footer>` containing "Built for graduation project · ResumeIQ" (or remove just the text and keep an empty spacer — recommend removing the whole footer for a cleaner look).

## Technical notes
- No new dependencies needed (`lucide-react` already used).
- Existing components use semantic tokens (`bg-background`, `text-foreground`, `border-border`, etc.), so they will adapt automatically once light tokens are defined. We'll spot-check pages with strong custom gradients (Landing hero, ScoreRing, gradient buttons) to ensure contrast in light mode and tweak token values if needed.
- No backend, auth, or data changes.

## Out of scope
- Per-user theme preference stored in the database (localStorage only).
- Redesigning components beyond what's needed for light-mode contrast.