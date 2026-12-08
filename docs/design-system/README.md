# Bento Design System

The visual language behind the "Auth that keeps evolving" feature bento. It's built for **quiet, dense product surfaces**: near-neutral greys, physical-feeling depth from layered shadows, hairline borders, and one luminous accent (cyan "glow") that only appears when something is happening.

Every value here is already defined as a CSS variable in [`app/globals.css`](../app/globals.css) and exposed as a Tailwind v4 utility. You never type a hex code in a component.

---

## Contents

| Document | What it covers |
| --- | --- |
| [Colors](./colors.md) | Every color token in light and dark mode, what it's for, and contrast ratios |
| [Elevation](./elevation.md) | The 3-level depth model: shadows, borders, and corner radius |
| [Typography](./typography.md) | Font families, the type scale, and when to use mono |
| [Layout](./layout.md) | Spacing scale, the bento grid, card anatomy, and breakpoints |
| [Motion](./motion.md) | Easing curves, durations, stagger, looping keyframes, and the `card-active` trigger |
| [Patterns](./patterns.md) | Copy-paste recipes: card, raised chip, inset field, icon node, status pill, traces |

---

## Design principles

1. **Neutral first, accent last.** About 95% of pixels are greys. Cyan `glow` is a signal, not decoration. If more than one or two elements per card glow while idle, something's wrong.
2. **Depth comes from shadows, not color.** Surfaces are told apart by a mix of a 1px ring, a highlight, and a soft drop shadow. Fill color barely changes between levels.
3. **Hairlines over heavy borders.** Dividers and connector lines are 1px and sit at 6-8% opacity. They should read as structure you feel rather than lines you notice.
4. **Idle is calm, active is alive.** Every card has a resting state that looks finished. Hover (or scrolling into view on touch) plays a short story: something types, unlocks, connects, or gets verified.
5. **Same tokens, both themes.** Components never branch on theme. Light and dark only differ in the variable values, so `bg-surface shadow-raised` is correct in both modes.

---

## Token quick reference

### Surfaces (back to front)

| Token | Utility | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| `--background` | `bg-background` | `#F7F7F8` | `#131316` | Page / section canvas |
| `--card` | `bg-card` | `#FFFFFF` | `#212126` | Bento cards |
| `--inset` | `bg-inset` | `#F3F3F5` | `#18181B` | Recessed wells: inputs, code boxes, dials |
| `--surface` | `bg-surface` | `#FFFFFF` | `#2A2A30` | Raised elements on a card: chips, pills, panels, icon nodes |

### Text

| Token | Utility | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| `--foreground` | `text-foreground` | `#131316` | `#FFFFFF` | Headings, titles, values |
| `--muted-foreground` | `text-muted-foreground` | `#5E5F6E` | `#9394A1` | Descriptions, labels, idle icons |
| `--glow-foreground` | `text-glow-foreground` | `#0E7490` | `#5DE3FF` | Accent **text** (status, highlighted values) |
| `--brand` | `text-brand` | `#6C47FF` | `#8F7CFF` | Section eyebrow only |

### Accent and status

| Token | Utility | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| `--glow` | `bg-glow` `ring-glow` `stroke-glow` | `#0AA5CF` | `#5DE3FF` | Light emission: rings, traces, LEDs, drop glows |
| `--danger` | `bg-danger` `stroke-danger` | `#EF4444` | `#EF4444` | Blocked / fraudulent states |

### Lines and elevation

| Token | Utility | Purpose |
| --- | --- | --- |
| `--line` | `bg-line` `border-line` `stroke-line` | Hairline dividers and connector traces |
| `--border` | `border` (default) | Generic component borders (shadcn) |
| `--card-shadow` | `shadow-card` | Level 1: card on canvas |
| `--raised-shadow` | `shadow-raised` | Level 2: element raised off a card |
| `--inset-shadow` | `shadow-inset` | Level 0: element pressed into a card |
| — | `glow-ring` | Active focus/verified ring (1px glow + bloom) |
| — | `glow-drop` | Glow filter for SVG strokes and icons |
| `--spot` | `var(--spot)` in gradients | Soft radial spotlight behind visuals |

---

## Quick start

```tsx
// A card with a raised chip and an inset field, correct in both themes
<article className="rounded-2xl bg-card p-6 shadow-card">
  <div className="inline-flex h-10 items-center gap-2 rounded-lg bg-surface px-3.5 font-mono text-xs text-muted-foreground shadow-raised">
    Authenticating...
  </div>

  <div className="mt-4 h-7 w-56 rounded-md bg-inset shadow-inset" />

  <h3 className="mt-6 text-[15px] font-medium leading-5 text-foreground">Passwords</h3>
  <p className="mt-2 text-[13.5px] leading-5 text-muted-foreground">
    Simple and secure password authentication.
  </p>
</article>
```

### Theming

- Theme switching uses `next-themes` with `attribute="class"`. `:root` holds the light values and `.dark` overrides them.
- Use the `dark:` variant **only** for things that physically differ between themes and can't be tokenized, such as the laptop's metallic base gradient. Everything else should go through a token.

### Do / Don't

| Do | Don't |
| --- | --- |
| `bg-surface shadow-raised` for anything that sits on a card | `bg-white dark:bg-zinc-800 border` |
| `text-glow-foreground` for readable accent text | `text-glow` on body text in light mode (fails contrast) |
| `bg-line` / `stroke-line` for 1px structure | `border-gray-200 dark:border-gray-800` |
| Show accent only on `card-active:` | Glowing elements in the idle state |
| Two font families max (Geist + Geist Mono) | Adding a display font for headlines |
