# Layout and Spacing

[← Back to overview](./README.md)

## Spacing scale

This system uses the Tailwind 4px scale. These are the steps that actually appear:

| Token | px | Typical use |
| --- | --- | --- |
| `gap-1` / `p-1` | 4 | Segmented control padding |
| `gap-2` | 8 | **Bento grid gutter**, title → description |
| `gap-2.5` / `px-2.5` | 10 | Icon + text inside pills and rows |
| `gap-3` | 12 | OTP boxes, app icon grid |
| `px-3.5` | 14 | Pill horizontal padding |
| `p-6` | 24 | **Card padding** (text block) |
| `mt-6` | 24 | Panel sections, CTA spacing |
| `mt-16` | 64 | Section header → grid |
| `pt-24 md:pt-32` | 96 → 128 | Section vertical rhythm |

Rule: **tight inside, generous outside.** Elements inside a card sit close together (4-12px), and sections breathe (96-128px).

---

## The bento grid

```
max-w-[1248px] · px-4 sm:px-6 · gap-2 (8px)

lg (≥1024px): 3 columns × rows [260, 260, 260, 260, 280]

┌──────────┬──────────┬──────────┐
│   MFA    │          │   SMS    │  260
├──────────┤ Session  ├──────────┤
│          │          │          │  260
│  Fraud   ├──────────┤  Magic   │
│          │   SSO    │  Links   │  260
├──────────┼──────────┼──────────┤
│ Security │   Bots   │ Password │  260
├──────────┴──────────┼──────────┤
│      API Keys       │   CLI    │  280
└─────────────────────┴──────────┘
```

```tsx
<div className="grid grid-flow-dense grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[repeat(4,260px)_280px]">
```

| Breakpoint | Columns | Notes |
| --- | --- | --- |
| `< md` | 1 | Tall cards use `min-h-[528px]`; wide visuals scale down (`scale-[0.46] sm:scale-[0.8]`) |
| `md` | 2 | `grid-flow-dense` fills gaps; API Keys and CLI span 2 |
| `lg` | 3 | Explicit `lg:col-start-* lg:row-start-*` placement for an exact layout |

**Card sizes**

| Size | Span | Height |
| --- | --- | --- |
| Standard | 1 × 1 | 260px |
| Tall | 1 × 2 | 528px (260 + 8 + 260) |
| Wide | 2 × 1 | 280px |

---

## Card anatomy

```
┌──────────────────────────────┐
│ ░░ visual layer (absolute) ░ │  ← aria-hidden, pointer-events-none, -z-10
│ ░░   centered, may bleed   ░ │
│                              │
│ ┌──────────────────────────┐ │
│ │ Title          15/20 500 │ │  ← text block, p-6, z-10
│ │ Description  13.5/20 400 │ │    textPosition: "bottom" (default) or "top"
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

- **Text at the bottom** for 1×1 cards: the visual sits in the top ~140px.
- **Text at the top** for tall and wide cards: the visual starts around 120-200px from the top.
- Visuals are positioned with absolute pixel offsets inside the card. Center them horizontally with `left-1/2 -translate-x-1/2` and give them a fixed width, so they render the same at every card width.
- Keep a safe zone: no visual element should overlap the text block. In a 260px card, visuals end at **≤ 140px**.

---

## Layout method priority

1. **Flexbox** for rows, pills, and stacks (`flex items-center gap-2.5`).
2. **Grid** for the bento itself and the icon grids.
3. **Absolute positioning** only inside the decorative visual layer, where elements have to line up with SVG connector paths.
