# Motion

[← Back to overview](./README.md)

Motion tells a **short story per card**: idle, then trigger, then resolve. Each animation finishes and *holds* its end state (verified, unlocked, connected) until the pointer leaves. Loops are reserved for ambient life (spinners, radar, traces) and are always subtle.

---

## 1. The trigger: `card-active`

`BentoCard` sets `data-active="true"` when:

- **Pointer devices:** the mouse is over the card.
- **Touch devices** (`hover: none`): at least 60% of the card is in view (IntersectionObserver).

Two ways to react to it:

```tsx
// CSS: custom variant, defined in globals.css
// @custom-variant card-active (&:where([data-active='true'] *));
<div className="opacity-0 transition-opacity duration-500 card-active:opacity-100" />

// JS: for sequenced/stateful animations (typing, scrambling)
const active = useCardActive()
```

Prefer CSS. Use the hook only when you need timers or changing content.

---

## 2. Easing

| Name | Curve | Use |
| --- | --- | --- |
| **Expo out** (default) | `cubic-bezier(0.22, 1, 0.36, 1)` | Slides, lid opening, phone lift, labels moving |
| **Back out** (overshoot) | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Pop-ins: blocked "X" badges, dial rotation |
| Ease out | `ease-out` | SVG stroke drawing |
| Linear | `linear` | Continuous loops: spin, radar, trace dash |
| Ease in-out | `ease-in-out` | Ping-pong loops: scan line, float, LED blink |

```
ease-[cubic-bezier(0.22,1,0.36,1)]
ease-[cubic-bezier(0.34,1.56,0.64,1)]
```

---

## 3. Durations

| Duration | Use |
| --- | --- |
| 150-200ms | Digit/dot appear (`animate-in fade-in zoom-in`) |
| 300ms | Color and shadow swaps, pop-ins |
| **500ms** | Default for most state transitions |
| 700ms | Large physical moves (laptop lid, phone, dial) |
| 1000-1400ms | SVG stroke draw, timeline fill |
| 1.6-3.2s | Loop periods (traces, spinners) |

---

## 4. Stagger

Sequenced elements use inline `transitionDelay` so they appear in order rather than all at once.

| Pattern | Formula |
| --- | --- |
| Session rows: label then value | label `i × 60ms`, value `150 + i × 90ms` |
| Fraud timeline | badge `300 + i × 220ms`, text `+60ms` |
| CLI terminal lines | `i × 220ms` |
| Provider icons / servers | `0-450ms` hand-tuned, or `i × 150ms` |

When the card goes idle again, the same delays apply in reverse. Keep total sequences under about 1.5s.

---

## 5. Looping keyframes

Defined in `@theme` in `globals.css`. Always use them with `motion-safe:`.

| Utility | Keyframe | Period | Use |
| --- | --- | --- | --- |
| `animate-dash` | `stroke-dashoffset: 0 → -100` | 2.4s linear | Glowing pulse travelling along a connector (`pathLength={100}`) |
| `animate-radar` | `rotate(360deg)` | 4s linear | Conic sweep on bot radar |
| `animate-scan` | `translateY ±20px` + fade | 2s ease-in-out | Fingerprint scan line |
| `animate-scan-x` | `left: 0 → 100% → 0` | 1.1s ease-in-out | Caret scanning across a token |
| `animate-float` | `translate(var(--fx), var(--fy))` | 6s ease-in-out | Drifting radar dots (per-dot vars + negative delays) |
| `animate-caret` | opacity blink | 1s steps(1) | Text cursor in OTP / password fields |
| `animate-ping-slow` | `scale 1 → 2.8` + fade | 2.4s | Target pulse (the one always-on loop) |
| `animate-blink-led` | opacity 1 → 0.35 | 1.6s | Server LEDs after auth |
| `animate-[spin_2.4s_linear_infinite]` | built-in spin, slowed | 2.4s | Loader icons (slower than default feels calmer) |

---

## 6. Signature techniques

**Trace pulse.** A base hairline plus an accent dash that only shows when active:

```tsx
<path d={d} className="stroke-line" />
<path d={d} pathLength={100} strokeDasharray="18 82"
      className="stroke-glow glow-drop opacity-0 card-active:opacity-100 motion-safe:animate-dash" />
```

**Stroke draw-on.** Reveals an outline (face silhouette, timeline):

```
pathLength={100} [stroke-dasharray:100] [stroke-dashoffset:100] → card-active:[stroke-dashoffset:0]
```

**3D lid.** The laptop opens with perspective:

```
parent: [perspective:400px]
lid:    origin-bottom [transform:rotateX(-84deg)] card-active:[transform:rotateX(0deg)] duration-700
```

**Typing.** A `setInterval` in a `useEffect` keyed on `active` increments a counter (240ms per OTP digit, 70ms per password dot) and resets to 0 when idle.

**Scramble then settle.** Characters randomize every 70ms for about 1.1s, then lock in and trigger the "verified" state.

---

## 7. Reduced motion

- Every infinite loop is behind `motion-safe:`.
- State changes (opacity, color) still happen for users who prefer reduced motion, so the end state stays visible.
- Never rely on motion alone to communicate meaning. The final state (checkmark, "Authenticated", red X) carries the information.
