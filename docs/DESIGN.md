# Tray

Working title. An iPhone app for the jewelry she already owns. She photographs each piece once. The photos stay on the phone. She photographs the outfit she is already wearing. The phone narrows the box to a short tray. Gemini chooses the combination to wear.

This document is the design: visual system, tabs, every screen, and where Skip or Dismiss goes. The clickable screens are in `docs/index.html`.

## Who it is for

Women who choose earrings, bangles, rings, and chains after the outfit is on. The interface speaks to the owner of the pieces. It does not say “girls,” “bestie,” or “shop.” The look is a jewelry tray in warm light: ivory, blush, antique gold, a serif wordmark. Quiet enough to feel expensive, warm enough to feel personal. That is the thing people screenshot.

## Visual system

| Token | Value | Use |
| --- | --- | --- |
| Ivory | `#F4EFE8` | App background |
| Paper | `#FBF8F4` | Cards, sheets |
| Ink | `#2A2118` | Titles, body |
| Soft ink | `#6B5E52` | Secondary copy |
| Gold | `#A07948` | Wordmark, icons, selected tab |
| Deep gold | `#6F4E2C` | Primary button |
| Blush | `#F0D9D2` | Chips, alternate combination, marketing ground |
| Rose | `#C48B84` | Rose-gold pieces, hairline highlights |
| Line | `rgba(42, 33, 24, 0.10)` | Borders, tab bar |

Type. Wordmark and screen titles use Iowan Old Style, Palatino, or Georgia. Buttons, tabs, and tags use the system sans. Titles are short. Body is 16px or larger. No all-caps paragraphs.

Shape. Cards radius 18. Buttons radius 14, height 50, full width for the one primary action. Tap targets at least 44 points. Flat surfaces. A hairline, not a drop shadow, inside the app.

Pieces. Each saved photo sits on a paper tile with the name and the metal written in words. Gold, silver, and rose gold are also shown as metal, never as color alone.

## Tabs

Four tabs, on every screen where she is browsing. Hidden during a task she must finish or abandon: onboarding, camera, confirm, erase.

| Tab | Job |
| --- | --- |
| Box | Her pieces. Add lives here as one button, not a tab. |
| Match | Photograph the outfit. The daily action. |
| Looks | Combinations she saved. |
| Settings | Privacy, photo tips, Face ID, erase. |

Add is not a tab. She adds a piece a handful of times, then matches often. A fifth tab would crowd the bar on an iPhone SE.

Match is one tap from any tab. If she has not accepted the photo disclosure, Match opens that disclosure first, then the camera.

## Friction

- No account, no quiz, no notification permission.
- Skip on Welcome and on How it works lands in the box.
- The photo tip can be skipped. The camera still opens.
- Disclosure is one screen, the first time she matches. Not now returns her to where she was. Match asks again later.
- Closing a suggestion does not ask “are you sure.” The outfit photo is simply not kept.
- Swap and Not this stay on the phone. The outfit is not uploaded again.
- The only two-step confirm is Erase everything.
- Save is one tap. A line appears: “Saved to Looks.” She stays on the suggestion.
- Adding and browsing work with no connection. Matching still shows a combination, labeled “Chosen on this iPhone.”
- Match with an empty box opens Add a piece. The camera stays closed, and a match is not spent. One piece still gets a combination, with the line “Your box has one piece.”
- Three matches are included, once. The next one opens the paywall. The year is the primary button: $29.99 a year, or $4.99 a month.
- Not now on the paywall still shows a combination, labeled “Chosen on this iPhone.” Opened from Settings, Not now returns to Settings.
- Restore stays on Settings. A line says the purchase is restored, or that there is nothing to restore. Erasing the box does not cancel the subscription, and it does not return a stylist match.

## iPhone sizes

The layout is one column, built for 375 (SE), 393 (standard), and 430 (Pro Max) points wide.

- Page padding 16 on SE, 20 from 393 up.
- Piece grid is two columns at 375 and three from 414 up.
- The tab bar is 49 points plus the home indicator. Labels do not truncate.
- Primary buttons sit in the thumb zone, above the tab bar or at the bottom of a task screen.
- Type can grow with Dynamic Type without overlapping the tab bar. Long names truncate to two lines on a tile and wrap on the piece screen.
- Cameras are full screen. The shutter sits above the home indicator.

## What a match does

1. On the phone, crop toward the clothing and blur her face. Read warm, cool, or neutral. A black frame asks for a retake and is not sent.
2. On the phone, keep at most eight pieces. Mix categories. Keep a lighter piece and a stronger piece when both exist. Prefer pieces she did not wear last time. Keep set partners nearby.
3. One Gemini call receives the cropped photo and those lines. Jewelry photos are not in the request. The key stays on a server. Logs are not donated for training. The first three calls are free, once. After that, the stylist is $4.99 a month or $29.99 a year. The on-phone combination stays free and does not spend a match.
4. She sees one combination: a single piece, or two from different categories. A second combination appears only when its weight is different.
5. If a chosen piece is in a set, the phone fills an empty category with the partner.
6. No connection, a bad answer, or a call that fails after it is accepted: the on-phone combination, with the line “Chosen on this iPhone.” A failed call gives the match back.

The screens never say Gemini, server, stylist, DeviceCheck, transaction, sandbox, or OTA. They say Tray is choosing from her box. A match, a year, a month, and Apple are enough.

## Free stylist matches

Three, once. The fourth stylist call opens the paywall. A combination chosen on this iPhone does not use one.

The match is spent when the server accepts the call, not when she saves. Closing the suggestion leaves it spent. Deleting a look, deleting a piece, or erasing the box does not give it back. Cancel on Choosing, before the server accepts, does not spend one. A photo that is not sent does not spend one. No connection does not spend one. If the call fails after it is accepted, the match is returned and she sees the on-phone combination.

The count is kept on the server. The phone only keeps a copy. A free call runs only when both of these agree there is one left:

- The App Store transaction id for her Apple ID and Tray. It stays the same after she deletes Tray and installs it again. She does not make a Tray account.
- DeviceCheck, two bits on this iPhone: 0, 1, 2, or 3 used. Apple keeps them after the app is deleted. Another Apple ID on this iPhone still reads 3 used.

Until the server confirms a free match, or that she is subscribed, the stylist is not called. She sees the on-phone combination. Changing the clock, editing storage, or installing again does not move the server count. The server accepts the call only from a genuine install of Tray. Three more would take both a new Apple ID and a different iPhone.

Subscriptions are Tray Stylist Yearly, $29.99, product id `tray.stylist.yearly`, and Tray Stylist Monthly, $4.99, product id `tray.stylist.monthly`.

## Screens

Skip and Dismiss always have a destination. Nothing dead-ends.

### Getting started

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Welcome | Continue → How it works | Skip → Box, empty |
| How it works | Continue → Disclosure | Skip → Box, empty |
| Disclosure | Continue → Outfit camera, and remember the yes | Not now → the screen she came from. Match will ask again |

### Box

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Box, empty | Add a piece → Photo tip | Tabs. Nothing else is required |
| Box, filled | A piece → Piece. Add → Photo tip. Match tab → Match | Search cancel and filter close return to the grid |
| Search | Open a result | Cancel → Box |
| Filters | Show pieces | Close → Box, previous filters kept |

### Add a piece

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Photo tip | Take photo → Camera | Skip → Camera. The tip stays available in Settings |
| Camera | Shutter → Confirm, or Quality warning if the frame is poor | Close → Box. The photo is dropped |
| Camera denied | Use photo library → Confirm. Open Settings stays on this screen | Close → Box |
| Quality warning | Keep → Confirm | Retake → Camera |
| Confirm tags | Save → Box, piece stored on the phone. Categories are earrings, necklace, bangles, ring, and nose pin. Weight is delicate, everyday, festive, or statement | Close → Discard question |
| Discard | Keep editing → Confirm | Discard photo → Box |
| Storage full | OK → Confirm, nothing was saved | The only action is OK |
| Piece | Edit. Share is not here | Close → Box |
| Edit | Save → Piece. She can change the name, the note, the category, the metal, and the weight | Close → Piece, changes dropped, no question if she did not type. If she typed, same discard pattern as Confirm |
| Delete piece | Delete → Box | Cancel → Piece |
| Choose a set | Save the link → Confirm or Edit | Close → the screen underneath |

### Match

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Outfit camera | Shutter → Choosing, or Bad photo. With no free matches left and no subscription, shutter → Paywall. With an empty box, Match never reaches this screen | Close → Box |
| Bad photo | Retake → Outfit camera | Close → Box. Nothing is sent |
| Choosing | Arrives on its own at the suggestion. While any of the three remain, a line counts them: “2 matches left.” If she cancels, an answer that arrives later is ignored | Cancel → Box. The request is dropped, and the match is not spent |
| Paywall | $29.99 a year, or $4.99 a month. The screen also says the three matches are once, that deleting a look or deleting Tray does not bring them back, that jewelry stays on the iPhone, and that it renews until she cancels with Apple. Terms and Privacy open those screens | Not now → the on-phone suggestion. Cancelling the Apple sheet returns here. From Settings, Not now → Settings. Terms and Privacy return here when opened from here |
| Suggestion | Save → stays here, adds to Looks. Share → Share card | Close → Box. Not saved. Outfit photo is not kept |
| Chosen on this iPhone | Same as Suggestion. The only line is “Chosen on this iPhone.” | Close → Box |
| Swap | Tap a piece in the same category → Suggestion | Close → Suggestion |
| Not this | The phone replaces that piece from the shortlist | No extra screen. If nothing remains, the line says this is the last piece that fits |

### Looks

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Looks, empty | Match → Match flow. Calendar → an empty month | Tabs |
| Looks | Open one → Look. The row shows the piece photos. Calendar → the month | Tabs |
| Calendar | A saved day → that look. Previous month and next month move the grid. December’s sample marks the 7th only when a look exists | Close → Looks, or Looks empty if nothing is saved. A day with no look is not a button |
| Look | Share → Share card | Close → Looks. Delete → Delete look |
| Delete look | Delete → Looks. The words say this does not give a match back | Cancel → Look |

### Share

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Share card | System share sheet. The card is the outfit color, the pieces, one sentence, and the Tray wordmark | Close → the screen that opened it, the suggestion or the look |

This is the viral loop. No account, no feed. The card is made to be posted. Jewelry photos of her whole collection are not on the card unless she saved that combination.

### Settings

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Settings | Rows. Let Tray choose opens the paywall, or the Apple subscription sheet if she already pays. Restore stays here. The bottom line is the build, Tray 1.0 (1), and it is not a button | Tabs |
| What is sent | Done → the screen that opened it | Close → that same screen |
| Photo tips | Done → Settings | Close → Settings |
| Face ID | The switch. Off by default. Turning it on asks the next time she opens Tray | Leaving the screen keeps the switch where she put it. iOS cancel on the system prompt leaves it off |
| Save a copy | Share the PDF of photos, names, and metals. Made on the phone | Close → Settings |
| Help | The same questions as `docs/support.html` | Close → Settings |
| Terms | The same facts as `docs/terms.html` | Done → the screen that opened it, Settings or the paywall |
| Restore | Stays on Settings. A line says the purchase is restored, or that there is nothing to restore | The only action is that line |
| Erase, first confirm | Continue → second confirm. The line says matches already used stay used | Cancel → Settings |
| Erase, second confirm | Erase → Box, empty. The count and the subscription stay | Cancel → Settings |

## Store frames

Six frames, in this order, for the App Store. They are the Store frames view in `docs/index.html`. The App Store Connect copy — name, description, promotional text, and reviewer notes — is in `docs/appstorelisting.html`.

1. The filled box. “Everything you already own.”
2. The outfit camera. “Photograph the dress.”
3. The suggestion. “The pieces that go with it.”
4. Light and stronger. “A quieter pair, and a heavier one.”
5. The share card. “Send the combination, not the whole box.”
6. Privacy. “Your jewelry stays on this iPhone.”

## Plain words

A new person should understand every screen without a glossary. The app says match, year, month, copy, calendar, and Apple. It does not say Gemini, server, stylist, DeviceCheck, transaction, sandbox, OTA, runtime, or bits.

## How it is built

React Native, iPhone only. One layout from the SE through the Pro Max, using the sizes above. Safe areas, Dynamic Type, and no button clipped off the bottom of an SE.

When the project is created it includes Expo, `expo-updates`, `expo-application`, `expo-secure-store`, `expo-file-system`, `expo-camera`, `expo-image-picker`, `expo-local-authentication`, `expo-print`, `expo-sharing`, `react-native-gesture-handler`, `react-native-screens`, `react-native-safe-area-context`, and StoreKit. A press uses the gesture-handler press. EAS builds the store binary. `autoIncrement` raises the build number on each store build. The line at the bottom of Settings reads that number, as in Tray 1.0 (1). An EAS Update ships a JavaScript change without a new build number and without touching the box.

A store build, an update, or an EAS Update does not clear the box, the looks, the photos, the Face ID choice, or a paid plan. There is no trial period. The three included matches are not a trial. If the saved shape changes, the app migrates the old files. It never deletes them and starts over. The first open, with an empty box, does not crash. An iPhone backup brings the box and the looks to a new phone. Deleting the app removes the photos, because they were never uploaded. The three matches and a purchase stay with Apple. Restore purchase brings the plan back. When a year or a month ends, the box stays, and choosing returns to the on-phone combination until she pays again.

Tray does not track calories, fiber, protein, or meals, and it has no food chart. Those counts are not part of this app. The only numbers are matches left, the days on the calendar, and the two prices. Matches left never go below zero. The calendar uses the real length of the month and puts a look on the day it was saved.

One press opens one thing. A sheet closes before another sheet, the camera, or an alert opens. The dimmed area behind a sheet closes that sheet and does not also press the screen underneath. If she leaves Choosing, an answer that arrives afterward is ignored. Filter chips and tag chips change the selection. Face ID is a switch.

The pages she can read outside the app are `docs/support.html`, `docs/terms.html`, and `docs/privacy.html`. Help, Terms, and What is sent say the same facts. A change to this document is not finished until the same fact is in `docs/index.html`. If she can read it in Help, Terms, or Privacy, `docs/support.html`, `docs/terms.html`, and `docs/privacy.html` change in the same edit. Help in the app and `docs/support.html` stay word for word the same.

## Choosing, off the phone

This section is not shown in the app, in Help, or on the public pages. Those pages keep saying Tray chooses from her box.

One HTTPS function makes the call. The app does not hold a key. The function runs as a Google Cloud service account and calls Vertex AI, model Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`). The AI Studio free tier is not used, because that tier is used to improve products. Vertex use is not used for training.

The app sends the cropped outfit and at most eight lines: id, name, category, metal, weight, and note. Jewelry photos are rejected. Tone is warm, cool, or neutral. A request id makes a repeat of the same call return the same answer.

Before the model runs, the function reserves the match in one transaction. The count is stored against her App Store transaction id, and DeviceCheck’s two bits are the second lock. App Attest checks that the request comes from a genuine install. A year or a month for `tray.stylist.yearly` or `tray.stylist.monthly` does not use one of the three. If the model fails, or the answer names a piece that was not sent, the match is returned. Cancel after the function has accepted the call does not return it. No connection before the reservation does not spend a match. A limit on how often she can ask does not spend a match. The photo is not stored. Logs keep a request id, the time, the status, how many pieces, and the size. They do not keep the photo, the names, or the words that were sent.

Until that function can confirm a free match or a year or a month, the iPhone shows the combination chosen on the phone and does not spend a match. The paywall still shows both prices. The year and the month open in Apple only from an App Store build. This project does not grant a plan by itself.

## Tests

`npm test` runs the unit suite and the regression suite. Coverage of `docs/app.js` and of `src/logic` is 100% of statements, 100% of branches, 100% of functions, and 100% of lines. The command fails if any of those four is below 100%. The iPhone app is the Expo project at the root. Its match, allowance, calendar, navigation, and saved-box logic live in `src/logic`.

Unit tests cover the match count, a cancel before the call is accepted, a late answer after Cancel, an empty box, one piece, the real length of a month, the two prices, and Help matching `docs/support.html` word for word. Regression tests walk the screens she can tap: skip, disclosure, the paywall, Not now, restore, erase, share back to the screen that opened it, and the calendar’s previous and next month.

When the iPhone app is created, that app’s logic meets the same 100%: match, the three matches, the paywall, the calendar, and saved data. `npm test` stays the gate. The pages she reads do not mention the suite.

A build check follows `docs/BUILD-CHECKLIST.md`. That list is not shown in the app or on the public pages.

## Build order

1. The box. Capture, tags, local photos, browse, delete. No server.
2. The shortlist. Crop, colors, eight pieces, one on-phone combination. Works offline.
3. The judge. One server route. Gemini sees the shortlist. Three free calls, once, counted on the server against her Apple ID and this iPhone. Then $4.99 a month or $29.99 a year.
4. The trust pass. Blurred face, no jewelry image in the request, disclosure, the 15-outfit check.

Version 1 is done when a person would wear the top combination on at least 12 of 15 real outfits against a sample box of about 20 pieces.
