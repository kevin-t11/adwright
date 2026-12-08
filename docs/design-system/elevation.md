# Elevation: Shadows, Borders and Radius

[← Back to overview](./README.md)

Depth carries most of the work in this design. Instead of visible borders, every layer is defined by a **composite shadow**: a 1px ring for the edge, a highlight or contact shadow, and a soft ambient drop. Each theme gets its own recipe, but they share one utility name.

---

## 1. The depth model

```
            ┌──────────────── shadow-raised ────────────────┐   Level 2  chips, pills, panels, icon nodes
  ┌──────────────────────────── shadow-card ──────────────────────────────┐   Level 1  bento cards
  │      ┌──── shadow-inset ────┐                                          │   Level 0  inputs, OTP boxes, dials
──┴──────┴──────────────────────┴──────────────────────────────────────────┴── canvas (bg-background)
```

| Level | Utility | Fill | Feels like |
| --- | --- | --- | --- |
| 0 (pressed) | `shadow-inset` | `bg-inset` | Carved into the card |
| 1 (card) | `shadow-card` | `bg-card` | A tile resting on the page |
| 2 (raised) | `shadow-raised` | `bg-surface` | An object sitting on the tile |
| Active | `glow-ring` | any | Lit from inside |

---

## 2. Shadow tokens

### `shadow-card` (Level 1)

| Theme | Value | Why |
| --- | --- | --- |
| Light | `0 0 0 1px rgb(19 19 22 / 0.06), 0 1px 2px rgb(19 19 22 / 0.04), 0 12px 32px -16px rgb(19 19 22 / 0.12)` | Hairline edge, tight contact shadow, wide soft lift |
| Dark | `inset 0 1px 0 rgb(255 255 255 / 0.025), inset 0 0 0 1px rgb(255 255 255 / 0.025)` | Drop shadows don't show on dark, so a faint inner rim and top highlight define the edge |

### `shadow-raised` (Level 2)

| Theme | Value | Why |
| --- | --- | --- |
| Light | `0 0 0 1px rgb(19 19 22 / 0.08), 0 1px 1px rgb(19 19 22 / 0.04), 0 4px 8px -2px rgb(19 19 22 / 0.08)` | Crisp ring separates white-on-white; small drop gives lift |
| Dark | `inset 0 1px 0 rgb(255 255 255 / 0.05), 0 0 0 1px rgb(0 0 0 / 0.5), 0 4px 10px -2px rgb(0 0 0 / 0.5)` | Top-edge highlight (lit from above), black outline, deep drop |

### `shadow-inset` (Level 0)

| Theme | Value | Why |
| --- | --- | --- |
| Light | `inset 0 1px 2px rgb(19 19 22 / 0.06), 0 0 0 1px rgb(19 19 22 / 0.06)` | Shallow inner shadow plus ring |
| Dark | `inset 0 1px 2px rgb(0 0 0 / 0.5), 0 0 0 1px rgb(255 255 255 / 0.04), 0 4px 12px rgb(0 0 0 / 0.35)` | Dark inner well, faint rim, ambient falloff |

### `glow-ring` (Active)

```css
box-shadow: 0 0 0 1px var(--glow),
            0 0 16px -2px color-mix(in oklab, var(--glow) 60%, transparent);
```

Use it for the focused OTP box, the verified token, the active password field, and the authenticated pill. It **replaces** the element's resting shadow while active.

Softer variants for large circular nodes (dials, fingerprint, CLI hub):

```
card-active:shadow-[0_0_0_1px_color-mix(in_oklab,var(--glow)_45%,transparent),0_0_28px_-6px_var(--glow)]
```

### `glow-drop` (SVG and icons)

```css
filter: drop-shadow(0 0 6px color-mix(in oklab, var(--glow) 70%, transparent));
```

`box-shadow` doesn't follow SVG paths, so use this on strokes (traces, face outline) and glowing icons.

---

## 3. Borders and lines

Borders are rare. When you need a visible line, it's a **1px hairline** in `--line`.

| Use | Recipe |
| --- | --- |
| Row divider inside a panel | `border-b border-line last:border-b-0` |
| Horizontal connector | `h-px bg-line` |
| Vertical guide that fades out | `w-px bg-gradient-to-b from-line via-line to-transparent` |
| SVG connector trace | `<path className="stroke-line" strokeWidth={1} />` |
| Radar / orbit rings | `rounded-full border border-line` |
| Server rails | `absolute inset-y-1.5 left-1 w-px bg-line` |

**Rules**

- Use 1px width only. The single exception is `border-2` on tiny status circles (server indicator).
- Don't add `border` *and* `shadow-raised`. The shadow already contains the ring.
- Accent lines (`stroke-glow`) only ever sit on top of a `stroke-line` base and only show when active.

---

## 4. Corner radius

Base `--radius` = `0.625rem` (10px). Radius gets smaller the further in an element is nested, so inner corners stay concentric with outer ones.

| Element | Class | px |
| --- | --- | --- |
| Bento card | `rounded-2xl` | 18 |
| Large panel / center hub (SSO cloud, session panel) | `rounded-xl` | 14 |
| App icon tile, notification | `rounded-xl` | 14 |
| Status pill, server row, ID card | `rounded-lg` / `rounded-md` | 10 / 8 |
| Input, OTP box | `rounded-md` | 8 |
| Token chip, LED square | `rounded` | 4 |
| Avatars, nodes, dials, dots | `rounded-full` | — |
| Phone frame | `rounded-t-[46px]` (outer) / `rounded-t-[41px]` (inner) | 46 / 41 |

**Nesting rule:** `inner radius = outer radius − padding`. The phone uses `46px` outer with `5px` padding, so the inner screen is `41px`.

---

## 5. Chamfers (signature shape)

Angled 45° corners appear on frames, platforms, and the terminal. They give an engineered, "hardware" feel that contrasts with the soft rounded cards.

```
[clip-path:polygon(18px_0,calc(100%-18px)_0,100%_18px,100%_100%,0_100%,0_18px)]   /* platform */
[clip-path:polygon(0_0,calc(100%-12px)_0,100%_12px,100%_100%,0_100%)]              /* terminal */
```

SVG frame (session card): `M36 0 H284 L308 24 V268 L284 292 H36 L12 268 V24 Z`

Use 12-24px chamfers. Combine chamfers with hairline strokes only, never with heavy fills.

---

## 6. Masks and fades

Visuals often bleed off the card edge. Fade them out instead of hard-clipping them:

```
[mask-image:linear-gradient(to_bottom,black_70%,transparent)]                 /* fade toward the text */
[mask-image:radial-gradient(ellipse_48%_50%_at_50%_50%,black_30%,transparent)] /* vignette a texture */
[mask-image:radial-gradient(closest-side,black,transparent)]                 /* dot halo */
```
