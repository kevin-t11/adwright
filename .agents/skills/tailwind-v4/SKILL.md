---
name: tailwind-v4
description: Write Tailwind CSS v4 from the live official docs, never from training data or v3 memory. Use when adding or editing className utilities, globals.css, @theme, @utility, @source, @custom-variant, PostCSS, dark mode, responsive variants, or when the user mentions Tailwind, CSS utilities, or styling.
---

# Tailwind CSS v4 (live docs)

This project uses **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/postcss`). Training data is usually v3 and is wrong here.

**Do not write Tailwind from memory.** Fetch the current v4 docs first, then write.

## Required first step (every time)

Before any Tailwind class, CSS directive, or config change:

1. Confirm the installed version: `node -p "require('tailwindcss/package.json').version"`
2. Fetch the matching **live** doc pages below (WebFetch/WebSearch). Prefer `https://tailwindcss.com/docs/...` — not blogs, not v3.tailwindcss.com.
3. If a fetched page conflicts with memory, **the fetched page wins**.
4. Only then write code.

Cache-bust if a fetch looks stale: re-request the same URL or search `site:tailwindcss.com/docs <topic>`.

## Which docs to fetch

Always fetch at least one page for the task. Fetch more when the task spans topics.

| Task | Fetch |
| --- | --- |
| Default / unsure | https://tailwindcss.com/docs/styling-with-utility-classes |
| Tokens, colors, fonts, breakpoints, `@theme` | https://tailwindcss.com/docs/theme |
| Custom CSS, `@utility`, `@layer`, variants | https://tailwindcss.com/docs/adding-custom-styles |
| `@import`, `@theme`, `@source`, `@plugin`, `theme()` | https://tailwindcss.com/docs/functions-and-directives |
| Hover, `data-*`, `group`, `peer`, stacked variants | https://tailwindcss.com/docs/hover-focus-and-other-states |
| Breakpoints, `max-*`, container queries | https://tailwindcss.com/docs/responsive-design |
| Dark mode | https://tailwindcss.com/docs/dark-mode |
| Source detection, `@source`, safelist | https://tailwindcss.com/docs/detecting-classes-in-source-files |
| Upgrade leftovers / breaking changes | https://tailwindcss.com/docs/upgrade-guide |
| Next.js + PostCSS install | https://tailwindcss.com/docs/installation/framework-guides/nextjs and https://tailwindcss.com/docs/installation/using-postcss |
| A specific utility (`line-clamp`, `size`, `text-shadow`, …) | `https://tailwindcss.com/docs/<utility>` |

Utility pages follow `/docs/<name>` (e.g. `https://tailwindcss.com/docs/background-color`).

## This repo

- CSS entry: `src/app/globals.css` — `@import "tailwindcss"`, `@theme inline`, `@custom-variant dark`
- PostCSS: `postcss.config.mjs` uses `"@tailwindcss/postcss"`
- **No** `tailwind.config.js` / `tailwind.config.ts`
- Theme tokens live in `:root` / `.dark`; map utilities with `@theme inline`
- Prefer semantic tokens already in CSS (`bg-background`, `text-foreground`, `text-primary`, `border-border`) over raw palettes unless the design needs a one-off

## Write like v4

After fetching, follow what the docs just said. Typical v4 shape (verify against the fetch):

```css
@import "tailwindcss";

@theme {
  --color-brand: #3767f4;
  --font-display: "Satoshi", sans-serif;
}

@utility tab-4 {
  tab-size: 4;
}
```

```tsx
<div className="bg-background text-foreground md:flex max-md:block dark:bg-card" />
```

- Configure in CSS (`@theme`, `@utility`, `@custom-variant`, `@source`), not a JS config
- Use CSS variables from the theme (`var(--color-primary)`), not deprecated `theme()` when docs say to prefer variables
- Use v4 variant stacking (`sm:dark:hover:bg-primary`, `max-md:flex`, `data-[state=open]:text-primary`)
- Use `size-*`, `w-*`, `h-*` as documented on the live utility page

## Forbidden v3 patterns

Do not introduce these unless the live upgrade guide still documents them as compatibility:

- `@tailwind base/components/utilities`
- `tailwind.config.js` theme/content/plugins as the source of truth
- `npx tailwindcss` CLI from the old `tailwindcss` package (v4 CLI is `@tailwindcss/cli`)
- `postcss` plugin name `tailwindcss` instead of `@tailwindcss/postcss`
- `darkMode: 'class'` in JS config (this repo uses `@custom-variant dark`)
- `content: ['./src/**']` in JS config (use `@source` if scanning must be explicit)
- `theme()` in CSS when a theme CSS variable exists

## After writing

- Keep classes in `className` strings that Tailwind can see (no dynamic string concatenation that hides names from scanning)
- If a class is built only at runtime, follow the live `@source inline()` docs
- Match existing file style (this app uses Tailwind utilities in TSX; leave `globals.css` for tokens and true base CSS)
