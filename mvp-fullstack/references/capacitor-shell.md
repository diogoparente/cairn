# Capacitor shell for a React/Vite app

Wrapping the web build is the cheap part; the traps are in the seam between the plugin APIs and the
browser ones, and in what `sync` copies.

## Setup that works

```bash
npm i @capacitor/core @capacitor/geolocation @capacitor/preferences @capacitor/haptics \
      @capacitor/status-bar @capacitor/splash-screen @capacitor/app
npm i -D @capacitor/cli @capacitor/android @capacitor/ios
npm run build && npx cap add android && npx cap add ios    # add after the first build
npm run build && npx cap sync                              # copy dist/ + plugins into both
```

`cap add ios` generates the Xcode project without CocoaPods or Xcode installed; `cap open ios` is the
step that needs the toolchain. `cap sync` must follow every `build` — a stale `dist` inside the native
shell is invisible in the browser and looks like a native bug.

Config: `appId`, `appName`, `webDir: 'dist'`, plus a `backgroundColor` matching the web page so launch
does not flash white. `npm run sync && cap open <platform>` as scripts keeps the order impossible to get
wrong.

## The plugin/browser seam

Gate every native call so the same code runs on the web:

```ts
const native = Capacitor.isNativePlatform();
if (native) { const p = await Geolocation.checkPermissions();
              if (p.location !== 'granted') await Geolocation.requestPermissions();
              const fix = await Geolocation.getCurrentPosition({ enableHighAccuracy: true }); }
else { navigator.geolocation.getCurrentPosition(…); }
```

- **Read location once per action, never `watchPosition`.** A geofence check at the moment of the tap is
  defensible; continuous tracking turns the product into a surveillance regime (DPIA, works council) and
  is the first thing a reviewer objects to.
- **Fall back visibly.** In a demo, or when permission is refused, return a fix flagged `simulated` and
  surface that in the UI text (`GPS de demonstração`) — never let the screen imply a real position.
- **Capacitor's own plugins are dynamically imported behind `isNativePlatform()`** so the web bundle keeps
  working when they are absent; Vite will warn about ineffective dynamic imports — noise.

## Native chrome

- Status bar + Android back button: `StatusBar.setStyle`, and `App.addListener('backButton', …)` mapped to
  "return to the root tab" instead of exiting; remove the listener on unmount.
- Safe areas: `padding-bottom: calc(8px + env(safe-area-inset-bottom))` on a fixed tab bar, and
  `viewport-fit=cover` in the meta tag, or the bar sits under the home indicator on iOS.
- Sessions: the Cookie header is not reliable inside the WebView — send `Authorization: Bearer` (the API
  accepts both) and keep the token in `localStorage`/`Preferences`.

## Testing it

The browser is the only place you can drive the UI cheaply: at a 390×844 viewport the Capacitor build and
the web build behave the same except for the native plugin calls, so screenshot the web build and treat
`npx cap sync` success as the native-side evidence. Say which of the two you verified.
