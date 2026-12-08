# Patterns

[← Back to overview](./README.md)

Copy-paste recipes. Each one works in both themes without changes.

---

## Bento card

```tsx
import { BentoCard } from '@/components/bento/bento-card'

<BentoCard
  title="Passwords"
  description="Simple and secure password authentication, complete with breach detection."
  textPosition="bottom"              // "top" for tall / wide cards
  className="lg:row-span-2"          // optional spans
>
  <MyVisual />                       // rendered absolute, aria-hidden
</BentoCard>
```

Base classes: `rounded-2xl bg-card shadow-card overflow-hidden min-h-[260px]`

---

## Raised chip / pill (Level 2)

```tsx
<div className="flex h-10 items-center gap-2.5 rounded-lg bg-surface px-3.5 font-mono text-xs text-muted-foreground shadow-raised">
  <Loader className="size-3.5 motion-safe:animate-[spin_2.4s_linear_infinite]" />
  Authenticating...
</div>
```

**Active / success:** add `text-glow-foreground glow-ring`.

---

## Inset field (Level 0)

```tsx
<div className="flex h-7 w-56 items-center gap-[5px] rounded-md bg-inset px-3 shadow-inset">
  {/* dots, digits, caret */}
</div>
```

**Focused:** `glow-ring`. **Caret:** `h-3 w-px bg-glow motion-safe:animate-caret`.

### OTP box

```tsx
<div className="flex h-10 w-8 items-center justify-center rounded-md bg-inset font-mono text-[15px] font-medium text-foreground shadow-inset" />
```

---

## Icon node

Circular brand/provider holder.

```tsx
<div className="flex size-10 items-center justify-center rounded-full bg-surface text-muted-foreground shadow-raised transition-all duration-500 card-active:scale-105 card-active:text-foreground">
  <GitHubLogo className="size-[18px]" />
</div>
```

---

## Hub / dial (two rings)

An inset outer ring holding a raised inner disc. Used for the fingerprint, password dial, and CLI hub.

```tsx
<div className="flex size-[70px] items-center justify-center rounded-full bg-inset shadow-inset transition-shadow duration-500 card-active:shadow-[0_0_0_1px_color-mix(in_oklab,var(--glow)_45%,transparent),0_0_28px_-6px_var(--glow)]">
  <div className="flex size-[56px] items-center justify-center rounded-full bg-surface shadow-raised">
    <Fingerprint className="size-9 text-muted-foreground/50 card-active:text-glow card-active:glow-drop" strokeWidth={1.25} />
  </div>
</div>
```

---

## Status badge

```tsx
// idle
<span className="size-5 rounded-full bg-inset shadow-inset" />

// blocked
<span className="flex size-5 items-center justify-center rounded-full bg-danger text-white shadow-[0_0_12px_color-mix(in_oklab,var(--danger)_50%,transparent)]">
  <X className="size-3" strokeWidth={3} />
</span>

// live target (always-on pulse)
<span className="relative flex size-4 items-center justify-center">
  <span className="absolute size-4 rounded-full border border-glow motion-safe:animate-ping-slow" />
  <span className="size-1.5 rounded-full bg-glow shadow-[0_0_8px_var(--glow)]" />
</span>
```

---

## Notification

```tsx
<div className="flex items-center gap-2.5 rounded-xl bg-surface/95 p-2.5 shadow-raised backdrop-blur">
  <div className="flex size-8 items-center justify-center rounded-lg bg-inset shadow-inset">
    <MessageCircle className="size-4 text-glow-foreground" />
  </div>
  <div className="min-w-0 text-[11px] leading-4">
    <p className="font-medium text-glow-foreground">Security alert</p>
    <p className="truncate text-foreground">Your security passcode is 764619</p>
  </div>
</div>
```

---

## Detail list (label → value reveal)

```tsx
<dl className="px-6">
  <div className="relative h-[31px] border-b border-line text-xs last:border-b-0">
    <dt className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] card-active:left-0 card-active:translate-x-0">Device</dt>
    <dd className="absolute left-14 top-1/2 -translate-y-1/2 font-medium text-foreground opacity-0 transition-all duration-500 card-active:opacity-100">MacBook Pro</dd>
  </div>
</dl>
```

---

## Connector traces

```tsx
import { Trace } from '@/components/bento/trace'

<svg viewBox="0 0 394 170" fill="none" className="absolute inset-0 h-full w-full">
  <Trace d="M0 44 H33" delay={0.2} duration={1.8} dash={30} />
  <Trace d="M149 0 V32 L171 54" delay={0.4} />   {/* 45° chamfered bend */}
</svg>
```

- Draw paths with **H / V / 45° L segments only**, never curves.
- Offset each trace's `delay` so the pulses don't move in sync.
- `dash` = percent of the path that glows (14-30).

---

## Backgrounds

```tsx
// Section grid (fades from top)
<div className="absolute inset-x-0 top-0 h-[560px] bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_60%_70%_at_50%_0%,black,transparent)]" />

// Spotlight
<div className="bg-[radial-gradient(closest-side,var(--spot),transparent)]" />

// Glow dot halo (active only)
<div className="bg-[radial-gradient(var(--glow)_1px,transparent_1.2px)] bg-[size:5px_5px] opacity-0 [mask-image:radial-gradient(closest-side,black,transparent)] card-active:opacity-25" />

// Radar sweep
<div className="rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,transparent_300deg,color-mix(in_oklab,var(--glow)_28%,transparent)_360deg)] motion-safe:animate-radar" />
```

---

## Theme toggle

```tsx
import { ThemeToggle } from '@/components/theme-toggle'
<ThemeToggle />   // segmented Dark / Light pill, styled with bg-card shadow-card
```

---

## Accessibility checklist

- [ ] The visual layer is `aria-hidden="true"` and `pointer-events-none`. Meaning lives in the title and description.
- [ ] Cards use `<article>` with an `<h3>`. The section uses `aria-labelledby` pointing to its `<h2>`.
- [ ] Accent text uses `text-glow-foreground`, not `text-glow`.
- [ ] Loops are behind `motion-safe:`.
- [ ] Focusable controls use `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow`.
