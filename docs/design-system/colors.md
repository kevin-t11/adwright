# Colors

[← Back to overview](./README.md)

The palette has three groups: a **cool neutral ramp** (slightly blue-violet greys, never pure grey), **one accent** (cyan glow), and **two semantic colors** (brand violet, danger red). Source of truth: `app/globals.css`.

---

## 1. Neutral surfaces

Surfaces stack from back to front. In **dark mode**, things get *lighter* as they come forward (as if lit from above). In **light mode**, fills stay near-white and depth comes from shadows instead.

| Layer | Token | Light | Dark | Tailwind |
| --- | --- | --- | --- | --- |
| Canvas | `--background` | `#F7F7F8` | `#131316` | `bg-background` |
| Recessed well | `--inset` | `#F3F3F5` | `#18181B` | `bg-inset` |
| Card | `--card` | `#FFFFFF` | `#212126` | `bg-card` |
| Raised element | `--surface` | `#FFFFFF` | `#2A2A30` | `bg-surface` |
| Muted fill | `--muted` | `#EFEFF1` | `#2A2A30` | `bg-muted` |

```
DARK   canvas #131316 ─▶ inset #18181B ─▶ card #212126 ─▶ surface #2A2A30
LIGHT  canvas #F7F7F8 ─▶ inset #F3F3F5 ─▶ card #FFFFFF  =  surface #FFFFFF (+ shadow)
```

**Rules**

- Never put `bg-surface` straight on `bg-background`. A raised element always sits on a card.
- `bg-inset` is for things that should feel *pressed in*: inputs, OTP boxes, dials, LED wells. Always pair it with `shadow-inset`.
- In light mode `card` and `surface` are both white on purpose. The `shadow-raised` ring is what separates them.

---

## 2. Text

| Role | Token | Light | Dark | Tailwind |
| --- | --- | --- | --- | --- |
| Primary | `--foreground` | `#131316` | `#FFFFFF` | `text-foreground` |
| Secondary | `--muted-foreground` | `#5E5F6E` | `#9394A1` | `text-muted-foreground` |
| Accent text | `--glow-foreground` | `#0E7490` | `#5DE3FF` | `text-glow-foreground` |
| Eyebrow | `--brand` | `#6C47FF` | `#8F7CFF` | `text-brand` |

Opacity modifiers for de-emphasis inside visuals:

| Use | Class |
| --- | --- |
| Idle decorative icon (fingerprint, face outline) | `text-muted-foreground/40` to `/50` |
| Background noise (character matrix) | `text-muted-foreground/40` + radial mask |
| Idle dots / bars | `bg-muted-foreground/50` |
| Subtle emphasized label on hover | `text-foreground/80` |

---

## 3. Accent: Glow

The only saturated hue in the system. It stands for **"live / verified / connected"**.

| Token | Light | Dark | Use for |
| --- | --- | --- | --- |
| `--glow` | `#0AA5CF` | `#5DE3FF` | Light emission: `bg-glow`, `ring-glow`, `stroke-glow`, `glow-ring`, `glow-drop`, LEDs, carets, scan lines |
| `--glow-foreground` | `#0E7490` | `#5DE3FF` | Readable text and small UI icons in the accent color |

Why two tokens? `#0AA5CF` on white only reaches **2.88:1**, which is fine for a glowing stroke but fails WCAG for text. `--glow-foreground` is a deeper teal in light mode (**5.36:1** on white). In dark mode both are the same bright cyan (**10.6:1** on card).

**Tinted fills** use `color-mix` or Tailwind opacity:

```css
/* soft LED / selected state */
bg-glow/25
/* bloom used inside glow-ring */
color-mix(in oklab, var(--glow) 60%, transparent)
/* subtle ring for "complete" state */
shadow-[0_0_0_1px_color-mix(in_oklab,var(--glow)_45%,transparent)]
```

**Text on a solid glow fill** (such as the unlocked lock badge): use `text-black` (**13.9:1**).

---

## 4. Semantic colors

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--brand` | `#6C47FF` | `#8F7CFF` | Section eyebrows ("User authentication"). Never for interactive state. |
| `--danger` | `#EF4444` | `#EF4444` | Blocked, fraud, bot detected. Use as a fill with white icon, or as a stroke. |
| `--destructive` | `#EF4444` | `#EF4444` | shadcn alias for destructive buttons. |

Danger glow recipe:

```
bg-danger text-white shadow-[0_0_12px_color-mix(in_oklab,var(--danger)_50%,transparent)]
```

---

## 5. Lines

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--line` | `#E2E2E7` | `rgb(255 255 255 / 0.07)` | Row dividers, connector traces, radar rings, vertical guides |
| `--border` | `#E4E4E9` | `rgb(255 255 255 / 0.07)` | Default border for shadcn components |
| `--input` | `#E4E4E9` | `rgb(255 255 255 / 0.10)` | Form control borders |
| `--ring` | `#A1A1AA` | `#5E5F6E` | Default focus outline (use `outline-glow` on hero UI) |

In dark mode, lines are **white at low alpha** rather than a solid grey. That way they blend correctly over any surface level.

---

## 6. Spotlight

`--spot` is a translucent tint used only inside radial gradients to create a soft pool of light behind a visual (radar, horizon, laptop).

| Light | Dark |
| --- | --- |
| `rgb(19 19 22 / 0.04)` | `rgb(255 255 255 / 0.05)` |

```
bg-[radial-gradient(closest-side,var(--spot),transparent)]
```

---

## 7. Contrast audit (WCAG 2.1)

| Pair | Light | Dark | Passes |
| --- | --- | --- | --- |
| foreground on background | 17.32 | 18.54 | AAA |
| foreground on card | 18.54 | 16.03 | AAA |
| muted-foreground on card | 6.29 | 5.34 | AA |
| muted-foreground on background | 5.88 | 6.17 | AA |
| muted-foreground on inset / surface | 5.68 | 4.75 | AA |
| glow-foreground on card | 5.36 | 10.61 | AA |
| brand on background | 4.92 | 5.74 | AA |
| danger on card (graphics) | 3.76 | 4.26 | AA non-text (3:1) |
| glow on card (decorative only) | 2.88 | 10.61 | Decorative only in light |

---

## 8. Adding a new color

1. Add the variable to **both** `:root` and `.dark` in `globals.css`.
2. Expose it in `@theme inline` as `--color-<name>: var(--<name>);`.
3. Check contrast on `card`, `surface`, and `inset` in both themes.
4. Document it here.
