---
name: principle-ux
description: "Apply on any screen, flow or copy change: is the user's path unbroken?"
disable-model-invocation: true
version: 1.1.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [dph, ux, accessibility, responsive, copy, states]
    related_skills: [dph-mode, principle-verification, ux-heuristics, refactoring-ui, improve-app]
---

# UX — the user's path, checked

A dph principle. Apply it on any screen, flow, form or copy change — and before shipping UI.

## The checks

1. **Four states per flow:** loading, empty, error, success — designed on purpose, not left to chance.
2. **No dead ends:** every error says what happened and what to do next; every success says what happened.
3. **One primary action per screen.** Destructive actions are separated and confirmed (or undoable).
4. **Copy is the interface:** the user's language, plain words, no jargon; buttons are verbs; no placeholder
   text ships ("Lorem", "TODO", "example.com").
5. **Hierarchy is deliberate:** one H1, consistent spacing and type scale from tokens; no colour literals.
6. **Responsive for real:** 375 / 768 / 1440 — no horizontal scroll (`scrollWidth === clientWidth`), no
   clipped text, tap targets ≥ 44 px.
7. **Accessible by default:** every input has a label, focus is visible, everything is keyboard operable,
   contrast ≥ 4.5:1, images have alt text, no `div` as a button.
8. **Feedback in 100 ms:** a click shows a pending state, double-submit is disabled, the result lands.
9. **Forms don't lose work:** validate inline, show the error next to the field, keep the input, support
   autofill, confirm before navigating away from unsaved changes.
10. **Navigation tells you where you are:** back paths exist, state survives back/refresh, the title is the
    page's own (not inherited from a parent layout).
11. **Empty states teach the next step.** A blank screen with zero data is a bug.
12. **Click the flow yourself** in the running app at the three widths; screenshot it; if it feels slow,
    measure before calling it fine.

## Pitfalls

- **A client-only string is invisible to `curl`.** When copy lives in a client component, measure
  `document.body.innerText` after hydration — the server HTML carries every locale's payload and will lie
  about what is shown.
- **Geometry is not reachability.** A control inside the viewport can still sit under a fixed banner or a
  cookie overlay; hit-test its centre (`document.elementFromPoint`) and compare `offsetWidth` with
  `scrollWidth`.
- **Check the real states, not the happy path:** expired session, empty list, slow network, server error,
  and the second click.

## Checklist

- [ ] four states present; no dead end
- [ ] copy checked in the user's language; no placeholder
- [ ] responsive at 375 / 768 / 1440, no horizontal scroll
- [ ] keyboard, labels, focus, contrast
- [ ] error and success feedback on every action
- [ ] flow clicked in the app, screenshot taken
