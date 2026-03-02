# Contract: nav-state-change CustomEvent

**Feature**: 001-nav-traffic-lights
**Parties**: src/nav.js (producer) ↔ src/main.js (consumer)
**FR Reference**: FR-016

## Event Specification

| Property | Value |
|----------|-------|
| Event name | `nav-state-change` |
| Target | `document` |
| Bubbles | Yes (default for CustomEvent) |
| Cancelable | No |
| Composed | No |

## Payload Schema

```javascript
{
  detail: {
    state: 'closed' | 'normal' | 'maximized'
  }
}
```

## Producer Contract (src/nav.js)

- MUST dispatch `nav-state-change` on `document` after every state transition
- MUST dispatch after CSS classes have been updated on the DOM (not before)
- MUST dispatch exactly once per state transition (not during intermediate animation phases)
- MUST include the new state in `detail.state`
- Dispatch timing: synchronously at the end of each state transition function

### Dispatch Points

| Transition | When Dispatched |
|------------|----------------|
| closed → normal | After `.open` class added, before opacity transition starts |
| normal → maximized | After `.maximized` class added, during opacity-dip phase |
| maximized → normal | After `.maximized` class removed, during opacity-dip phase |
| normal → closed | After `.open` class removed |
| maximized → closed | After both `.maximized` and `.open` removed |

## Consumer Contract (src/main.js)

- MUST register listener using existing `AbortController` signal pattern: `add('nav-state-change', handler)` where `add` is the helper at line 314
- MUST handle all three state values
- MUST set `throttleInterval = 250` when `state === 'maximized'`
- MUST set `throttleInterval = 0` when `state !== 'maximized'`
- MUST NOT modify DOM or dispatch events back to nav.js (unidirectional)
- Listener is automatically cleaned up via `ac.abort()` in the cleanup function

## Backward Compatibility

- The existing interaction guard at main.js line 291 (`navPanel.classList.contains('open')`) continues to work because `.open` is present in both normal and maximized states. This guard is NOT replaced by the event — it serves a different purpose (blocking cube pointer interactions).

## Error Handling

- If the event is not received (e.g., nav.js fails to load), the render loop runs at full speed in all states. This is the safe default — no throttle is better than a stuck throttle.
- If main.js fails to register the listener (e.g., AbortController already aborted), the nav panel still functions normally — the event is fire-and-forget with no acknowledgment.
