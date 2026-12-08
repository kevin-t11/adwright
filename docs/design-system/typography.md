# Typography

[← Back to overview](./README.md)

## Families

| Family | Token | Tailwind | Use |
| --- | --- | --- | --- |
| **Geist** | `--font-geist-sans` → `--font-sans` | `font-sans` (default) | All UI and marketing copy |
| **Geist Mono** | `--font-geist-mono` → `--font-mono` | `font-mono` | Machine-generated data: codes, tokens, emails, timestamps, terminal output |

Both are loaded with `next/font/google` in `app/layout.tsx`. Don't add a third family.

> **Mono rule:** if a human typed it (title, label, sentence), use sans. If a system generated it (`514839`, `Yb9WrnC5nFrvvz`, `14:09`, `$ clerk init`), use mono.

---

## Type scale

| Role | Classes | Size / line height | Weight | Color |
| --- | --- | --- | --- | --- |
| Section heading (H2) | `text-4xl md:text-5xl tracking-tight text-balance` | 36 → 48px | 600 `font-semibold` | `text-foreground` |
| Eyebrow | `text-sm` | 14 / 20 | 500 `font-medium` | `text-brand` |
| Section lead | `text-base leading-7 text-pretty` | 16 / 28 | 400 | `text-muted-foreground` |
| Link CTA | `text-sm` | 14 / 20 | 500 | `text-foreground` → `hover:text-glow-foreground` |
| Card title (H3) | `text-[15px] leading-5` | 15 / 20 | 500 | `text-foreground` |
| Card description | `text-[13.5px] leading-5 tracking-[-0.005em] text-pretty` | 13.5 / 20 | 400 | `text-muted-foreground` |
| UI value / label | `text-xs` | 12 / 16 | 400-500 | foreground / muted |
| Micro label | `text-[11px]` | 11 / 16 | 400 | `text-muted-foreground` |
| Icon caption | `text-[10px]` | 10 | 400 | `text-muted-foreground` |
| OTP digit | `font-mono text-[15px]` | 15 | 500 | `text-foreground` |
| Data chip / pill | `font-mono text-xs` / `text-[11px]` | 12 / 11 | 400 | muted → glow-foreground when active |
| Texture (char matrix) | `font-mono text-[10px] leading-[14px] tracking-[0.08em]` | 10 / 14 | 400 | `text-muted-foreground/40` |

---

## Rules

- **Weights:** 400 (body), 500 (titles, labels, values), 600 (section headings only). Never bold (700) inside cards.
- **Tracking:** headings use `tracking-tight`. Body text stays at the default. Only micro-texture text uses positive tracking.
- **Line length:** card descriptions are capped at `max-w-[22.5rem]` so they wrap onto **two lines** in a 1/3-width card.
- **Wrapping:** `text-balance` on headings, `text-pretty` on paragraphs.
- **Color carries hierarchy, not size.** Inside a card, title vs. description differ by about 1.5px but contrast heavily (`foreground` vs `muted-foreground`).
- **Truncation:** use `truncate` for single-line system messages (notification body) rather than letting them wrap.

---

## Example

```tsx
<header className="mx-auto max-w-xl text-center">
  <p className="text-sm font-medium text-brand">User authentication</p>
  <h2 className="mt-3 text-4xl font-semibold tracking-tight text-foreground text-balance md:text-5xl">
    Auth that keeps evolving
  </h2>
  <p className="mt-4 text-base leading-7 text-muted-foreground text-pretty">
    Clerk keeps up with the latest trends and security best practices.
  </p>
</header>
```
