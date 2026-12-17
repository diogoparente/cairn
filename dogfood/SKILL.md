---
name: dogfood
description: "Exploratory QA of web apps: find bugs, evidence, reports."
version: 1.0.0
author: Teknium (teknium1), Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [qa, testing, browser, web, dogfood]
    related_skills: []
---

# Dogfood: Systematic Web Application QA Testing

## Overview

This skill guides you through systematic exploratory QA testing of web applications with `browser_exec`. You will navigate the application, interact with elements, capture evidence of issues, and produce a structured bug report.

## Prerequisites

- The `browser` toolset must be enabled (`browser_exec`). `browser_exec` runs Python with pre-imported helpers (`new_tab`, `goto_url`, `wait_for_load`, `page_info`, `js`, `fill_input`, `click_at_xy`, `capture_screenshot`, `cdp`); browser state persists across calls, Python variables do not.
- A target URL and testing scope from the user

## Inputs

The user provides:
1. **Target URL** — the entry point for testing
2. **Scope** — what areas/features to focus on (or "full site" for comprehensive testing)
3. **Output directory** (optional) — where to save screenshots and the report (default: `./dogfood-output`)

## Workflow

Follow this 5-phase systematic workflow:

### Phase 1: Plan

1. Create the output directory structure:
   ```
   {output_dir}/
   ├── screenshots/       # Evidence screenshots
   └── report.md          # Final report (generated in Phase 5)
   ```
2. Identify the testing scope based on user input.
3. Build a rough sitemap by planning which pages and features to test:
   - Landing/home page
   - Navigation links (header, footer, sidebar)
   - Key user flows (sign up, login, search, checkout, etc.)
   - Forms and interactive elements
   - Edge cases (empty states, error pages, 404s)

### Phase 2: Explore

Batch each step's actions into one `browser_exec` call. For each page or feature in your plan:

1. **Navigate with a console hook installed.** Register the hook on the tab before navigating so errors thrown during page load are captured too:
   ```python
   # Open page with console-error capture
   HOOK = """window.__qa_errors = [];
   const _e = console.error;
   console.error = (...a) => { window.__qa_errors.push(a.map(String).join(' ')); _e(...a); };
   addEventListener('error', e => window.__qa_errors.push('uncaught: ' + e.message));
   addEventListener('unhandledrejection', e => window.__qa_errors.push('rejection: ' + String(e.reason)));"""
   new_tab('about:blank')  # first call only: the hook binds to the current tab
   cdp('Page.addScriptToEvaluateOnNewDocument', source=HOOK)
   goto_url("https://example.com/page")
   wait_for_load()
   print(page_info())
   print(js('window.__qa_errors || []'))
   ```
   Re-register the hook at the start of any later call that navigates. Silent JS errors are high-value findings.

2. **Read the page structure** — list visible interactive elements with their viewport centres (use `cdp('Accessibility.getFullAXTree')` and filter in Python when you need roles/names):
   ```python
   # List interactive elements
   print(js("""(() => [...document.querySelectorAll('a,button,input,select,textarea,[role=button]')]
     .filter(e => e.offsetParent).slice(0, 80).map((e, i) => { const r = e.getBoundingClientRect();
       return {i, tag: e.tagName, text: (e.innerText || e.value || e.getAttribute('aria-label') || '').trim().slice(0, 60),
               id: e.id, name: e.name, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2)}; }))()"""))
   ```

3. **Visually assess the page:** call `capture_screenshot()` and inspect the attached image for layout issues, broken elements, or accessibility concerns. If your model cannot view images, pass the printed path to `vision_analyze`.

4. **Test interactive elements** systematically:
   - Click buttons and links: `js("document.querySelector('#submit').click()")`, or `click_at_xy(x, y)` with a centre from step 2
   - Fill forms: `fill_input('input[name=email]', 'test input')`
   - Test keyboard navigation: `cdp('Input.dispatchKeyEvent', type='keyDown', key='Tab', code='Tab', windowsVirtualKeyCode=9)` followed by the matching `keyUp`, then `js('document.activeElement.outerHTML.slice(0, 200)')` to see where focus landed; same pattern with `key='Enter'`, `code='Enter'`, `windowsVirtualKeyCode=13`
   - Scroll through content: `js('window.scrollBy(0, 800)')`
   - Go back: `js('history.back()')`, then `wait_for_load()`
   - Test form validation with invalid inputs
   - Test empty submissions

5. **After each interaction**, in the same call, check for:
   - Console errors: `print(js('window.__qa_errors || []'))`
   - Visual changes: `capture_screenshot()` and compare with the previous one
   - Expected vs actual behavior (`page_info()`, or `js()` reading the relevant element)

### Phase 3: Collect Evidence

For every issue found:

1. **Take a screenshot** showing the issue: `capture_screenshot()` prints the saved path. Copy it to `{output_dir}/screenshots/` under a descriptive name (e.g. `issue-03-broken-login.png`) — you will reference it in the report.

2. **Record the details**:
   - URL where the issue occurs
   - Steps to reproduce
   - Expected behavior
   - Actual behavior
   - Console errors (if any)
   - Screenshot path

3. **Classify the issue** using the issue taxonomy (see `references/issue-taxonomy.md`):
   - Severity: Critical / High / Medium / Low
   - Category: Functional / Visual / Accessibility / Console / UX / Content

### Phase 4: Categorize

1. Review all collected issues.
2. De-duplicate — merge issues that are the same bug manifesting in different places.
3. Assign final severity and category to each issue.
4. Sort by severity (Critical first, then High, Medium, Low).
5. Count issues by severity and category for the executive summary.

### Phase 5: Report

Generate the final report using the template at `templates/dogfood-report-template.md`.

The report must include:
1. **Executive summary** with total issue count, breakdown by severity, and testing scope
2. **Per-issue sections** with:
   - Issue number and title
   - Severity and category badges
   - URL where observed
   - Description of the issue
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshot references (use `MEDIA:<screenshot_path>` for inline images)
   - Console errors if relevant
3. **Summary table** of all issues
4. **Testing notes** — what was tested, what was not, any blockers

Save the report to `{output_dir}/report.md`.

## Tools Reference

All browser actions are `browser_exec` calls; these are the helpers and idioms used above.

| Action | `browser_exec` idiom |
|------|---------|
| Go to a URL | `new_tab(url)` once (or `new_tab('about:blank')` before registering the hook), then `goto_url(url)`; follow with `wait_for_load()` |
| Page state | `page_info()` |
| DOM / accessibility tree | `js(...)` extraction, or `cdp('Accessibility.getFullAXTree')` filtered in Python |
| Click | `js("document.querySelector(sel).click()")` or `click_at_xy(x, y)` |
| Type into an input | `fill_input(selector, text)` |
| Scroll | `js('window.scrollBy(0, 800)')` |
| Go back | `js('history.back()')` |
| Press a key | `cdp('Input.dispatchKeyEvent', type='keyDown', key=..., code=..., windowsVirtualKeyCode=...)` + `keyUp` |
| Screenshot | `capture_screenshot()` (image attached to the result; text-only models use `vision_analyze` on the path) |
| JS console errors | hook via `cdp('Page.addScriptToEvaluateOnNewDocument', source=HOOK)`, read with `js('window.__qa_errors || []')` |

## Clean captures when the person asks for screenshots

`capture_screenshot()` returns the viewport, and the harness's own overlays travel with it. When the ask is
"send me screenshots" — or the frames go into a report the reader will forward — capture the page directly:

```python
cdp("Emulation.setDeviceMetricsOverride", width=1440, height=900, deviceScaleFactor=2, mobile=False)
goto_url(url); wait_for_load(); js("new Promise(r=>setTimeout(r,900))")
data = cdp("Page.captureScreenshot", format="png", captureBeyondViewport=True,
           clip={"x": 0, "y": 0, "width": 1440, "height": 1350, "scale": 1})
open(path, "wb").write(base64.b64decode(data["data"]))
```

- **Clip to the page, not the viewport.** Take the height from `document.documentElement.scrollHeight` and
  cap it around 1500 px — a full-page PNG of a long marketing page arrives in chat as an unreadable sliver.
  `deviceScaleFactor=2` keeps text crisp and the file at a few hundred KB.
- **Shoot the set the person will click through**: home, the main object, its detail screen, plus 390 px
  mobile. Re-shoot after any fix — a stale frame in a delivered set reads as an unfixed defect.
- **Chrome's "Save password?" bubble is inside the capture.** After signing up or signing in through a
  form, the bubble sits top-right and covers real UI in every later shot of that session. Dismiss it
  (`click_at_xy` on its "Not now") and capture again; if the hit misses, open a fresh browser session and
  shoot only the pages that need no session.
- **A framework dev badge is in the pixels too.** Next's dev overlay (a small "N" bottom-left) lands in
  every frame of the set; set `devIndicators: false` in `next.config.ts`, or capture the production build,
  before shooting frames meant for someone else.

## Pitfalls that cost time

- **A coordinate click that changes nothing is a geometry miss, not a broken app.** `click_at_xy` with
  centres measured earlier fails silently when the page scrolled since, when the button sits half below
  the fold, or when an overlay eats the hit. Re-measure in the same call, `scrollIntoView({block:'center'})`
  first, then click — and for forms prefer `form.requestSubmit()` / `el.click()` in JS, which ignores
  geometry entirely. Two identical "nothing happened" results with no console error are a signal to stop
  clicking and submit programmatically, not to report a login bug.
- **Logging into an app you are testing: take the credentials from the repo, not from the user.** A local
  app seeded from `.env.local` (admin e-mail/password) can be read there and filled like any other input —
  no need to ask, and never echo the value into a report or a screenshot caption.
- **Data tables are a geometry claim — assert them.** For every table surface,
  `wrapper.scrollWidth <= wrapper.clientWidth` at desktop width and `document.body.scrollWidth <=
  innerWidth` at 390. A table that scrolls *inside* a wrapper is acceptable; a table clipped by an
  ancestor, or one whose last column sits outside the card, is a real finding. The usual culprit is a
  nowrap reference column (handle, SKU, slug) eating 300–400px.
- **Check the back office, not just the public pages.** When an app has an admin surface, its list/detail
  screens are where the cheap bugs live — uncontrolled tables, missing empty states, forms whose save
  button never disables. Run the same pass there before declaring the app sound.
- **A localization "bug" from a raw fetch is usually your own missing header.** An SSR response with no
  `Accept-Language` falls back to the app's default language, which proves nothing about what a user sees.
  Re-fetch with the market's header (`-H 'Accept-Language: pt-PT,pt;q=0.9'`) and again with another locale,
  and only then call it: the defect worth reporting is the *resolver order* (e.g. a business's stored
  locale losing to the visitor's browser), not the default you got by sending nothing.
- **Verify the clock before calling anything a date bug.** A UI date that disagrees with a `date` you ran
  earlier in a long session is a stale session, not a drifting server. Re-run `date -u` and compare two
  external `Date:` headers (`curl -sI https://www.google.com`, `https://api.github.com`) in the same call;
  only a disagreement that survives all three is a finding.
- **A scroll-gated component that "never engages" is often the harness, not the app.** In this browser
  harness `Input.dispatchMouseEvent` with `type='mouseWheel'` scrolls the document but delivers **no DOM
  `wheel` event** — a capture-phase listener you add logs nothing, the gate never locks, and it looks
  exactly like a broken scroll animation. Prove delivery before reporting: add
  `addEventListener('wheel', ..., {capture:true, passive:true})` and dispatch a
  `new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true})` on the section element; read
  `ev.defaultPrevented` (true means the component claimed the gesture) and the component's own state
  (`data-step`, a `--custom-property`, an `aria-*`). Synthetic events do not scroll, so a steady `scrollY`
  is expected — judge the state and the screenshot, not the scroll. For a step animation also assert that
  **exactly one layer is visible per step** (count opacities above 0.5) and that the step index increases
  by one per gesture; an endpoint-only check passes on a sequence that skipped or double-played screens.
- **`[role=dialog]` is not the modal detector.** Onboarding overlays and drawers often render as a fixed
  div with `aria-modal` or none of the above, so a "no dialog" read while one is visibly on screen sends
  you chasing a phantom. Detect the overlay by what it blocks (`elementFromPoint` at the viewport centre,
  `aria-modal`, a fixed element covering >60% of the screen) and confirm with the screenshot.
- **A missing `required` attribute is not a missing validation.** Read the DOM *and* submit: apps that
  validate on the server, or through a `role=checkbox` consent gate, look unvalidated in the markup. Submit
  empty, wait, and quote the message the server returned — and when a consent checkbox is the only required
  field, click its adjacent sentence to prove the label toggles it (a Radix `button[role=checkbox]` outside
  a `<label>` does not, which is a real accessibility finding).

## Tips

- **Always read `window.__qa_errors` after navigating and after significant interactions.** Silent JS errors are among the most valuable findings.
- **Batch each sub-procedure into one `browser_exec` call** (navigate, wait, extract, act, check errors) — fewer round-trips, and the hook stays in place.
- **Take a `capture_screenshot()`** when you need to reason about element positions or when DOM extraction is ambiguous; `click_at_xy` takes the centres from the element listing.
- **Test with both valid and invalid inputs** — form validation bugs are common.
- **Scroll through long pages** — content below the fold may have rendering issues.
- **Test navigation flows** — click through multi-step processes end-to-end.
- **Check responsive behavior** by noting any layout issues visible in screenshots.
- **Don't forget edge cases**: empty states, very long text, special characters, rapid clicking.
- When reporting screenshots to the user, include `MEDIA:<screenshot_path>` so they can see the evidence inline.
