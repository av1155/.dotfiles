# Real taps with computer use

Measured on an M4 Mac, macOS 15.7, Xcode 26.3, December 2026.

## Access

Request access to the Simulator app only (bundle `com.apple.iphonesimulator`). It is
granted at full tier. Prefer the background `app_*` tools, which leave the user's
screen alone; take full-screen control only if a step below needs it, and say why.

## Coordinates

`app_screenshot` of the Simulator window returns a coordinate frame for the whole
window, device bezel included. Read positions off that screenshot and click in its
frame. After any navigation or animation, take a fresh screenshot before the next
click.

## What a background click does

| Target | iOS 18.4 | iOS 26.3.1 |
| --- | --- | --- |
| Button exposed to accessibility | presses it (`AXPress`) | presses it (`AXPress`) |
| Button with no accessibility action | raw click; check with a screenshot | raw click; check with a screenshot |
| Text field or text area | focuses it through accessibility, **no keyboard** | focuses it **and raises the keyboard** |

So on iOS 26 a background `app_click` on a field is enough. On iOS 18 the keyboard
needs one full-screen `left_click` on the field (request full-screen control first and
release it straight after).

## Habits that saved retries

- Wait out a sheet's or dialog's entrance motion (a second or so) before tapping
  inside it, or the tap lands where the element was.
- Confirm the keyboard with `sim shot`, not with the window screenshot: the window
  capture can show the page without the keyboard layer, while the accessibility
  summary already lists the keys (`Q`, `W`, ...).
- Dev-server overlays (a framework's floating badge) sit in the bottom corners and can
  cover a launcher; note them rather than treating them as part of the page.
- Release the app with `app_release` when done, so other sessions can use it.
- A plain `position: fixed; bottom: 0` bar on a short page stayed behind the keyboard
  in the probe: judge what the visual viewport leaves from the shot, never assume.
