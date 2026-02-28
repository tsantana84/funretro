# Sounds Feature — Design Doc

**Date:** 2026-02-27

---

## Goal

Add fun, playful synthesized sound effects to FunRetro board interactions using the Web Audio API. No audio files, no external dependencies.

---

## Sound Engine

**File:** `src/lib/sounds.ts`

Single module with:
- Lazy-initialized `AudioContext` singleton (created on first user gesture — browser autoplay policy)
- One exported function per event
- All functions check mute state before playing — no AudioContext created if muted

### Sound Map

| Event | Sound Design |
|---|---|
| Card added | Upward "thwack" — short sine burst, rising pitch (200→400Hz, 80ms) |
| Card deleted | Downward "whoosh" — falling frequency sweep (400→100Hz, 150ms) |
| Vote cast | Bright "pop" — short high sine (800Hz, 60ms, fast decay) |
| Vote removed | Dull "thud" — low sine (150Hz, 80ms, fast decay) |
| Drag pick-up | Soft "lift" — gentle rising tone (300→500Hz, 100ms) |
| Drag drop | Satisfying "slap" — noise burst + low thump (120Hz, 80ms) |
| Phase change | 3-note ascending chime — C5, E5, G5 (sine, 120ms each) |
| Timer end | Urgent buzzer — square wave pulse x3 (440Hz, 150ms on/off) |

### Mute State

- `localStorage` key: `funretro:sounds` (`"true"` / `"false"`, default `"true"`)
- Read synchronously — no React state needed for the engine
- Custom hook `useSoundEnabled()` returns `[enabled: boolean, toggle: () => void]` for UI

---

## Integration Points

| Location | Event | Sound |
|---|---|---|
| `board-provider.tsx` — `addCard` | after success | `playCardAdded()` |
| `board-provider.tsx` — `deleteCard` | after success | `playCardDeleted()` |
| `board-provider.tsx` — `toggleVote` | vote cast | `playVoteCast()` |
| `board-provider.tsx` — `toggleVote` | vote removed | `playVoteRemoved()` |
| `board-provider.tsx` — `updateBoardStatus` | after success | `playPhaseChange()` |
| `board-columns.tsx` — `handleDragStart` | on drag start | `playDragPickup()` |
| `board-columns.tsx` — `handleDragEnd` | on drop (not cancel) | `playDragDrop()` |
| `timer.tsx` | countdown hits 0 | `playTimerEnd()` |

---

## Mute Button

- Location: `board-header.tsx` (alongside existing action buttons)
- Icon: `Volume2` (on) / `VolumeX` (off) from lucide-react
- Uses `useSoundEnabled()` hook
- No server state — purely localStorage

---

## Files to Change

| File | Change |
|---|---|
| Create `src/lib/sounds.ts` | Sound engine + all sound functions + `useSoundEnabled` hook |
| Modify `src/components/board-provider.tsx` | Call sound functions after mutations |
| Modify `src/components/board-columns.tsx` | Call drag sounds on start/end |
| Modify `src/components/board-header.tsx` | Add mute toggle button |
| Modify `src/components/timer.tsx` | Call `playTimerEnd()` at countdown 0 |

---

## Out of Scope

- No sound for card edits (too noisy)
- No sound for action items
- No per-user sound preferences (one toggle for all)
- No volume control
