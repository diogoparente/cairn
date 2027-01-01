---
name: principle-ux
description: "Apply on any screen, flow or copy change: is the user's path unbroken?"
disable-model-invocation: true
---

# UX — the user's path, checked

The UX principle of dph. It applies to any codebase, any language, any runtime — on any screen, flow,
form, copy or command a user touches. "User" means whoever consumes the work: the end user of a UI, the
colleague who imports the library, the next engineer who reads the code.

## The base (pstack principles)

- **principle-experience-first** — when implementation convenience conflicts with user delight, choose
  delight. Every control must be justified; ship less, ship better; get the details right (states,
  spacing, feedback, transitions).
- **principle-exhaust-the-design-space** — for a novel surface, prototype two or three options and
  compare; when the constraints allow only one, say so and skip it.
- **principle-minimize-reader-load** — the work a reader must do to understand the thing, on both axes:
  layers to trace and state to hold in their head.
- **principle-attack-the-premise** — when fixes sharing one premise keep failing, test the premise.
- **principle-laziness-protocol** — the smallest change that solves the problem; consolidate decisions
  into one source of truth.

## The checks

1. **Every flow has four states:** loading, empty, error, success — designed on purpose.
2. **No dead ends:** every error says what happened and what to do next; every success says what happened.
3. **One primary action per screen.** Destructive actions are separated and confirmed (or undoable).
4. **Copy is the interface:** the user's language, plain words, no jargon; buttons are verbs; no
   placeholder text ships.
5. **Hierarchy is deliberate:** one heading level, a consistent spacing and type scale from tokens; no
   hard-coded colour literals.
6. **Responsive for real:** at 375 / 768 / 1440 px — no horizontal scroll, no clipped text, tap targets
   at least 44 px.
7. **Accessible by default:** every input has a label, focus is visible, everything is keyboard operable,
   contrast ≥ 4.5:1, images have alt text, no `div` as a button.
8. **Feedback in 100 ms:** a click shows a pending state, double-submit is disabled, the result lands.
9. **Forms don't lose work:** validate inline, error next to the field, keep the input, support autofill.
10. **Navigation tells you where you are:** back paths exist, state survives back/refresh, the page title
    is the page's own.
11. **Empty states teach the next step.** A blank screen with zero data is a bug.
12. **Click the flow yourself** at the three widths; screenshot it; if it feels slow, measure before
    calling it fine.

## Pitfalls

- **A client-only string is invisible to `curl`.** Measure `document.body.innerText` after hydration;
  the server HTML carries every locale and will lie about what is shown.
- **Geometry is not reachability.** A control inside the viewport can sit under a fixed banner or overlay;
  hit-test its centre (`document.elementFromPoint`) and compare `offsetWidth` with `scrollWidth`.
- **Check the real states, not the happy path:** expired session, empty list, slow network, server error,
  the second click.

## Done when

- [ ] four states present; no dead end
- [ ] copy in the user's language; no placeholder
- [ ] responsive at 375 / 768 / 1440, no horizontal scroll
- [ ] keyboard, labels, focus, contrast
- [ ] error and success feedback on every action
- [ ] flow clicked in the running app, screenshot taken
