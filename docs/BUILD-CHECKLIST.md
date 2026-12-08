# Tray build check

Run this list when asked to perform a build check. Carry out every step. Do not stop at the first failure. Record pass or fail for each step, with the command result or the file that shows it. A check that cannot be run on this computer is a skip, not a pass. Do not change the app while checking unless the request also asks for fixes.

This list is for the build. It is not shown in the app, in Help, or on the public pages.

## 1. Tests

Run `npm test` from the project root.

Pass when the command exits 0 and coverage of `docs/app.js` and `src/logic` is 100% of statements, branches, functions, and lines.

## 2. Expo project

Run `npx expo-doctor`.

Pass when every check passes. `app.json` stays iPhone only (`supportsTablet` false), bundle id `app.tray.jewelry`, version `1.0.0`, and the icon is a PNG.

## 3. Libraries

Confirm `package.json` includes Expo, `expo-updates`, `expo-application`, `expo-secure-store`, `expo-file-system`, `expo-camera`, `expo-image-picker`, `expo-local-authentication`, `expo-print`, `expo-sharing`, `react-native-gesture-handler`, `react-native-screens`, and `react-native-safe-area-context`.

Pass when each of those names is a dependency. StoreKit is still a recorded gap until the year and the month open Apple’s purchase sheet. The app must not grant a plan by itself.

## 4. Plain words

Search `App.js`, `src/logic/help.js`, `src/logic/copy.js`, `docs/support.html`, `docs/terms.html`, `docs/privacy.html`, and the screens in `docs/app.js` for these whole words: gemini, server, stylist, devicecheck, transaction, sandbox, ota, runtime, bits, girls, bestie.

Pass when none of those words appear in words she can read. Reviewer notes in `docs/appstorelisting.html` may use them. The app does not ask for notification permission and has no reminder row.

## 5. Help and the public pages

Compare `src/logic/help.js` with the questions and answers in `docs/support.html`.

Pass when they are the same words. Terms and Privacy in the app state the same facts as `docs/terms.html` and `docs/privacy.html`: three matches once, $29.99 a year or $4.99 a month, jewelry stays on the iPhone, a backup brings the box, deleting Tray removes the photos, and a year or a month ending leaves the box in place.

## 6. Paywall

Read the paywall in `App.js` and `src/logic/copy.js`.

Pass when the screen shows all of these, and each control has a destination:

- Three matches come with Tray, once.
- Deleting a look, or deleting Tray, does not bring a match back.
- Jewelry stays on the iPhone.
- $29.99 a year is the primary button. $4.99 a month is the other button.
- A year or a month renews until she cancels with Apple.
- Terms and Privacy return to the paywall.
- Not now returns to Settings when opened from Settings, and to the on-phone combination when opened from a match.

## 7. Build line

Read the Settings screen in `App.js` and `readBuildLabel` in `src/io/device.js`.

Pass when the line sits under the Settings rows, above the tabs, is not a button, and falls back to `Tray on this iPhone · 1.0.0 (1)`. `eas.json` has `autoIncrement` on the store build.

## 8. Saved box

Read `src/logic/storage.js` and `src/io/box.js`.

Pass when all of these are true:

- A new build migrates the saved file and does not start from an empty box.
- A file that cannot be read is kept. A later save does not write over it.
- Erase clears pieces and looks and keeps the plan.
- Deleting a look does not change the match count.
- There is no trial. The three matches are once.
- The first open uses an empty box and does not throw.

## 9. Dates and numbers

Read `src/logic/calendar.js` and `src/logic/allowance.js`.

Pass when the calendar uses the real length of the month, a saved look lands on the day it was saved, an impossible date such as 31 February is rejected, and the match count never goes below zero.

## 10. Presses

Read `App.js` and `src/logic/navigate.js`. Search `App.js` for `Alert.alert`.

Pass when all of these are true:

- One press opens one screen. A sheet closes before another sheet or the camera opens.
- The dimmed area behind a sheet closes that sheet and does not cover the buttons on the sheet.
- Cancel on Choosing ignores an answer that arrives later.
- Skip, Close, Done, and Not now each have a destination in `dismissTo`.
- An empty box opens Add a piece. The outfit camera stays closed.
- There is no `Alert.alert`.
- Presses use the gesture-handler press in `src/ui/parts.js`.

## 11. First open

Read the first render in `App.js`, before the box has loaded.

Pass when that render is the word Tray on the ivory background, and a failed read still reaches Welcome or the box without throwing.

## 12. What this computer cannot do

Record that an iPhone install was not run when this computer cannot open the simulator. Do not mark that install as passed.
