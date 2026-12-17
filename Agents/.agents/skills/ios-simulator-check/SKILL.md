---
name: ios-simulator-check
description: Check a web page or web app in Safari on an iPhone in the iOS Simulator, with real taps, the on-screen keyboard, Safari's toolbars and safe areas, and device screenshots. Use whenever a change affects what a phone visitor sees (a sheet, dialog or drawer, anything fixed or sticky to an edge, a field that raises the keyboard, scrolling, focus, safe areas), or when asked to test on an iPhone, iOS, mobile Safari or the simulator, or whether the keyboard covers an input. Skip for native iOS app development, Android, and desktop-only changes.
---

# iOS Simulator check

Chromium and Playwright's WebKit have no on-screen keyboard, no Safari toolbars and no
touch, so a phone layout can pass every browser test and still break on an iPhone. This
skill drives real Safari on a simulated iPhone. macOS with Xcode only.

`sim` below means `scripts/sim` in this skill's folder; `sim-driver.mjs` sits beside it.
Pick ports free in your project (and inside any port lane it assigns).

## Steps

1. Serve the page on the Mac. The simulator reaches the Mac's `localhost`; use
   `http://localhost:<port>`, not `127.0.0.1`, if the server binds only one of them.
   Use the project's own dev or test server and environment (test keys, feature flags).
2. `sim runtimes` lists the iOS versions installed and the iPhones the newest runs.
   Record the version you test on. A newer runtime is `xcodebuild -downloadPlatform iOS`
   (about 8 GB): ask the user before downloading.
3. Quit Simulator if it is open, then make a throwaway device and switch its
   hardware keyboard off, so a tap raises the on-screen keyboard:
   `UDID=$(sim create "iPhone 16e")` (or no name for the newest iPhone),
   `sim keyboard-off "$UDID"`, `sim boot "$UDID"`. A small phone (16e) and a current
   one are the useful pair.
4. Measure and tap through WebDriver when numbers matter:
   `sim driver-start <port>`, then
   `node sim-driver.mjs --port <port> --udid "$UDID" --url <url> --steps steps.json --shots <dir>`.
   Steps are `wait`, `tap`, `measure`, `viewport`, `shot` and `sleep`; see the script's
   header and `assets/probe-steps.json`. A step's JavaScript is an expression (no
   trailing semicolon) or a function body with its own `return`. Taps are W3C touch
   actions at the element's centre. The first line printed names the device and its
   runtime.
5. Raise the keyboard with a real tap, which WebDriver cannot do: when the WebDriver
   session ends Safari closes its tab, so `sim open "$UDID" <url>` again, then tap
   with computer use on the Simulator app. Read
   [references/real-taps.md](references/real-taps.md) first.
6. Capture evidence with `sim shot "$UDID" <file.png>`: the whole device, keyboard and
   toolbars included. A screenshot of the Simulator window can leave the keyboard out.
7. Look at each shot: the control in use, the latest content, the close control and
   any footer or links all visible above the keyboard and Safari's bars, focus rings
   whole, nothing under the notch or home indicator.
8. Clean up: `sim driver-stop`, then `sim cleanup` for each device (it shuts down and
   deletes only a `sim create` device; after the last one it quits Simulator if
   `sim boot` started it and drops the keyboard preferences), and stop your server by
   its PID.

## Self-test

To check the toolchain before a real run, serve `assets/` (for example
`python3 -m http.server <port> --bind 127.0.0.1` from that folder) and run the driver
with `--url http://localhost:<port>/probe.html --steps assets/probe-steps.json`. It
should print `tap count: 1` and `Tap me`.

## Facts that bite

- Sessions take `platformName: "iOS"`, `safari:useSimulator: true` and
  `safari:deviceUDID`. If one refuses to start on a new Mac, Safari's remote
  automation is off: the user runs `safaridriver --enable` once (it asks for an admin
  password).
- A WebDriver tap on a text field neither focuses it nor raises the keyboard, and the
  element-click endpoint can report success on a fixed element it never reached.
- Safari 26 reports a frozen OS version (18.x) in its user agent: take the iOS version
  from `sim runtimes` or the device name.
- Simulator opens the device it showed last; `sim boot` passes `-CurrentDeviceUDID`.
  Change the keyboard preference only while Simulator is quit: it rewrites its
  preferences when it quits.
- Safari 26 shows a first-run tip over the bottom toolbar; it goes away by itself or
  with a tap on its close button.

## Not here

VoiceOver (the simulator has none; Accessibility Inspector reads the tree but speaks
nothing) and any iOS version the installed Xcode cannot run (each Xcode runs the
runtimes of its own SDK generation, and a new Xcode can need a newer macOS). Send the
user the link and the exact taps to try on their own iPhone.
