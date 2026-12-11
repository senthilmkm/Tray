# Tray

Working title. An iPhone app for the jewelry she already owns. She photographs her sets first. Tray writes a description of each set and keeps it on the phone, under its own id. She photographs the outfit she is already wearing. Gemini matches that outfit to the saved descriptions. The same outfit, with the same sets, is remembered on the phone and is not sent again.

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
- Add a piece offers two choices. Each choice shows a picture of the arrangement in clear daylight before the camera opens. One set is one piece on plain cloth. All of them is every set with space between them on a plain table or floor. One set photographs that set and makes one Gemini call. All of them photographs every set and makes one Gemini call that returns one description per set. She can correct a set before it is saved. Until that call is connected, she names each set in the photo, and each name is stored with its own id.
- Each saved description has its own id on the iPhone. A later outfit match sends those descriptions, not the jewelry photos again.
- The photo tip can be skipped. The camera still opens.
- Disclosure is one screen, the first time she matches. Not now returns her to where she was. Match asks again later.
- Closing a suggestion does not ask “are you sure.” The outfit photo is simply not kept.
- Choosing a different piece stays on the phone. The outfit is not uploaded again.
- The only two-step confirm is Erase everything.
- Save is one tap. A line appears: “Saved to Looks.” She stays on the suggestion.
- Adding and browsing work with no connection. Matching still shows a combination, labeled “Chosen from your jewelry. This does not use a match.”
- Match with an empty box opens Add a piece, on the choice between one set and all of them. The camera stays closed, and a match is not spent. One set still gets a combination, with the line “Your box has one piece.”
- After an outfit match, the iPhone remembers the outfit and the set ids that were chosen. The same outfit, while those sets are unchanged, opens the saved match and makes no Gemini call. A new outfit is one new call. Adding or removing a set matches that outfit again, once, and the new result replaces the saved one.
- Three matches are included, once. The next one opens the paywall. The year is the primary button: $29.99 a year, or $4.99 a month.
- Not now on the paywall still shows a combination, labeled “Chosen from your jewelry. This does not use a match.” Opened from Settings, Not now returns to Settings.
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

Writing a description and matching an outfit are different calls.

1. She adds sets in one of two ways. One set is one photo and one Gemini call. All of them is one photo of every set, spaced on a plain table or floor, and one Gemini call that returns one description per set. The call runs when she keeps the photo, after a dark frame has been refused. The iPhone gives each description its own id and stores it. She can correct the words on the phone, and a correction is not another call. Jewelry photos are sent only on this call. They are not kept as a gallery, and they are not used for training.
2. On an outfit, the phone crops toward the clothing and blurs her face. It reads warm, cool, or neutral. A black frame asks for a retake and is not sent. If this outfit was already matched and the stored descriptions are the same, the saved match opens and Gemini is not called.
3. Otherwise the phone shortlists at most eight sets, then one Gemini call receives the cropped outfit and those eight descriptions. Jewelry photos are not in this call. The key stays on a server. Logs are not donated for training. The first three outfit calls are free, once. A description call is not one of those three. After the three, the stylist is $4.99 a month or $29.99 a year. The on-phone combination stays free and does not spend a match.
4. The model returns ids only. The phone writes the sentence, fills a partner, and offers a lighter or heavier piece when one exists. She sees one combination: a single piece, or two from different categories. A second combination appears only when its weight is different. The iPhone stores the outfit, the chosen set ids, and the match.
5. If a chosen piece is in a set, the phone fills an empty category with the partner.
6. No connection, a bad answer, or a call that fails after it is accepted: the on-phone combination, with the line “Chosen from your jewelry. This does not use a match.” A failed call gives the match back. Choosing a different piece stays on the phone and does not send the outfit again.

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
| How it works | Pictures of one piece and of all of them, then Continue → Disclosure | Back → Welcome |
| Disclosure | Continue → Outfit camera, and remember the yes | Not now → the screen she came from. Match will ask again |

### Box

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Box, empty | Add a piece → One set, or All of them | Tabs. Nothing else is required |
| Box, filled | A piece → Piece. Add → One set, or All of them. Match tab → Match | Search cancel and filter close return to the grid |
| Search | Open a result | Cancel → Box |
| Filters | Show pieces | Close → Box, previous filters kept |

### Add a piece

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| One set, or all of them | The picture for that arrangement. One set → Photo tip. All of them → Table tip | Close → Box |
| Photo tip | The one-set picture, in clear daylight. Take photo → Camera | Skip → Camera. The tip stays available in Settings |
| Table tip | The spaced picture, in clear daylight. Take photo → the sets she names | Close → the choice. Plain table or floor, space between sets, a pair worn together sits together |
| Sets she names | Save → Box. Each name is stored with its own id. The description call fills these names when it is connected | Close → the choice. She can correct a set before saving |
| Camera | Shutter → Confirm, or Quality warning if the frame is poor | Close → Box. The photo is dropped |
| Camera denied | Use photo library → Confirm. Open Settings stays on this screen | Close → Box |
| Quality warning | Keep → Confirm | Retake → Camera |
| Confirm tags | Save → Box, piece stored on the phone. Categories are earrings, necklace, bangles, ring, and nose pin. Weight is delicate, everyday, festive, or statement | Close → Discard question |
| Discard | Keep editing → Confirm | Discard photo → Box |
| Storage full | OK → Confirm, nothing was saved | The only action is OK |
| Piece | Edit. Share is not here | Close → Box |
| Edit | Save → Piece. She can change the name, the note, the category, the metal, and the weight | Close → Piece, changes dropped, no question if she did not type. If she typed, same discard pattern as Confirm |
| Delete piece | Delete → Box. Press and hold a card in Jewelry opens the same words in a popup. A saved look that used only this piece is removed. A saved look that used it with other pieces keeps the pieces that remain. Cancel leaves the piece | Cancel → Piece |
| Choose a set | Save the link → Confirm or Edit | Close → the screen underneath |

### Match

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Outfit camera | Shutter → Choosing, or Bad photo. With no free matches left and no subscription, shutter → Paywall. With an empty box, Match never reaches this screen | Close → Box |
| Bad photo | Retake → Outfit camera | Close → Box. Nothing is sent |
| Choosing | Arrives on its own at the suggestion. While any of the three remain, a line counts them: “2 matches left.” If this outfit was already matched with the same sets, Choosing does not open and the saved match is shown. If she cancels, an answer that arrives later is ignored | Cancel → Box. The request is dropped, and the match is not spent |
| Paywall | $29.99 a year, or $4.99 a month. The screen also says the three matches are once, that deleting a look or deleting Tray does not bring them back, that jewelry stays on the iPhone, and that it renews until she cancels with Apple. Terms and Privacy open those screens | Not now → Jewelry, or Looks if the match started there. Cancelling the Apple sheet returns here. From Settings, Not now → Settings. From the price line on Jewelry, Not now → Jewelry. Terms and Privacy return here when opened from here |
| Suggestion | Save → stays here, adds to Looks. Share → Share card | Close → Box. Not saved. Outfit photo is not kept |
| Wear this, on this iPhone | The title is From your jewelry. The line is “Tray could not finish. These pieces are on this iPhone.” Save and share work as on Wear this | Close → Box |
| Choose a different piece | The button names one category when only that category can change, as in “Choose different earrings.” Otherwise it says “Choose a different piece.” Tap a piece in the list → Suggestion. The photos on Wear this are not buttons | Close → Suggestion |
| Wear the other pairing | The button names the piece, as in “Wear the jhumkas instead.” | No extra screen |

### Looks

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Looks, empty | Match → Match flow. Calendar → an empty month | Tabs |
| Looks | Type a piece name. Under the photo, matched pieces sit side by side, two at a time. › shows the next two for that same photo. Open the photo → Look. Calendar → the month | Tabs |
| Calendar | A saved day → that look. Previous month and next month move the grid. December’s sample marks the 7th only when a look exists | Close → Looks, or Looks empty if nothing is saved. A day with no look is not a button |
| Look | Share → Share card | Close → Looks. Delete → Delete look |
| Delete look | Delete → Looks. The words say this does not give a match back, and the pieces stay in Jewelry. Press and hold the outfit photo in Looks opens the same words in a popup. Cancel leaves the look | Cancel → Look |

### Share

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Share card | System share sheet. The card is the outfit color, the pieces, one sentence, and the Tray wordmark | Close → the screen that opened it, the suggestion or the look |

This is the viral loop. No account, no feed. The card is made to be posted. Jewelry photos of her whole collection are not on the card unless she saved that combination.

### Settings

| Screen | Primary | Skip or dismiss |
| --- | --- | --- |
| Settings | Rows. $29.99 a year opens the paywall. The line under it says or $4.99 a month, and that three matches come first. After she pays, the row says A year with Tray or A month with Tray and opens the Apple subscription sheet. Restore stays here. The bottom line is the build, Tray on this iPhone · 1.0.0 (1), and it is not a button | Tabs |
| What is sent | Done → the screen that opened it | Close → that same screen |
| Photo tips | Done → Settings | Close → Settings |
| Face ID | The switch. Off by default. Turning it on asks the next time she opens Tray | Leaving the screen keeps the switch where she put it. iOS cancel on the system prompt leaves it off |
| Save a copy | Share the PDF of photos, names, and metals. Made on the phone | Close → Settings |
| History | Each saved piece, newest first, with its photo and the time it was saved. Tap a piece → Piece. Back from that piece returns here | Close → Settings |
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

When the project is created it includes Expo, `expo-updates`, `expo-application`, `expo-secure-store`, `expo-file-system`, `expo-camera`, `expo-image-picker`, `expo-local-authentication`, `expo-print`, `expo-sharing`, `react-native-gesture-handler`, `react-native-screens`, `react-native-safe-area-context`, and StoreKit. A press uses the gesture-handler press. EAS builds the store binary. `autoIncrement` raises the build number on each store build. The line at the bottom of Settings reads that number, as in Tray on this iPhone · 1.0.0 (1). An EAS Update ships a JavaScript change without a new build number and without touching the box.

A store build, an update, or an EAS Update does not clear the box, the looks, the photos, the Face ID choice, or a paid plan. There is no trial period. The three included matches are not a trial. If the saved shape changes, the app migrates the old files. It never deletes them and starts over. The first open, with an empty box, does not crash. An iPhone backup brings the box and the looks to a new phone. Deleting the app removes the photos, because they were never uploaded. The three matches and a purchase stay with Apple. Restore purchase brings the plan back. When a year or a month ends, the box stays, and choosing returns to the on-phone combination until she pays again.

Tray does not track calories, fiber, protein, or meals, and it has no food chart. Those counts are not part of this app. The only numbers are matches left, the days on the calendar, and the two prices. Matches left never go below zero. The calendar uses the real length of the month and puts a look on the day it was saved.

One press opens one thing. A sheet closes before another sheet, the camera, or an alert opens. The dimmed area behind a sheet closes that sheet and does not also press the screen underneath. If she leaves Choosing, an answer that arrives afterward is ignored. Filter chips and tag chips change the selection. Face ID is a switch.

The pages she can read outside the app are `docs/support.html`, `docs/terms.html`, and `docs/privacy.html`. Help, Terms, and What is sent say the same facts. A change to this document is not finished until the same fact is in `docs/index.html`. If she can read it in Help, Terms, or Privacy, `docs/support.html`, `docs/terms.html`, and `docs/privacy.html` change in the same edit. Help in the app and `docs/support.html` stay word for word the same.

## Choosing, off the phone

This section is not shown in the app, in Help, or on the public pages. Those pages keep saying Tray chooses from her box. The function code is in `function/`. The Google Cloud project is `tray-jewelry-app` (number 142863117416). The function and Firestore run in `us-central1`. The model is `gemini-3.1-flash-lite`, called on Google’s global endpoint, because that model is not offered in `us-central1`. Billing account `01FA05-4CC8CA-520BD8` pays for the project. Until Apple proves the install, the function answers unproven and does not call the model. No key is in the app. The JSON below is the contract.

One HTTPS function makes the call. The app does not hold a key. The function runs as a Google Cloud service account and calls Vertex AI, model Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`). The AI Studio free tier is not used, because that tier is used to improve products. Vertex use is not used for training. Thinking is off. If the model requires a thinking budget, the budget is the smallest it allows. The response mime type is JSON, with a response schema, so the model cannot add a paragraph. There is no automatic second call.

Tokens are the point of this contract. A description is written once, in as few words as the later match can use, because every outfit call repeats those words. The outfit call sends text and one small clothing crop. It asks the model for ids and nothing else. The phone already knows how to write the sentence, attach a partner, and pick a lighter or heavier alternate.

### When a call happens

A description call happens only when she keeps a bright photo of a new set, or of a new group.

1. She chooses One set or All of them. The example pictures are on the phone. No call.
2. The phone refuses a dark frame. No call.
3. She keeps the photo. The phone resizes it and makes one call.
4. The phone assigns each returned set a new id, in left-to-right slot order, and shows her the rows. Changing a name, a category, a metal, or a weight does not call again.
5. If the call fails, or the list is empty, she names the sets herself. Nothing calls again unless she takes a new photo.

An outfit call happens only when the outfit is new, or the descriptions have changed, and a free match or a plan is confirmed.

1. An empty box opens Add. No call.
2. She photographs the outfit. The phone crops the clothing, removes the face, and reads warm, cool, or neutral. A dark frame is not sent.
3. The phone builds a key from the resized crop plus each set’s id, category, metal, weight, and line. The same key opens the saved match. No call. Adding, removing, or editing a sent field changes the key, so the next time she matches that outfit is one new call, and the new result replaces the saved one. Editing a note that is not sent does not change the key.
4. Until the function can confirm a free match or a plan, the phone shows its own combination and does not call.
5. The phone shortlists at most eight sets. One call sends the crop, the tone, and those eight lines.
6. Choosing a different piece, save, share, and delete stay on the phone.

A description call does not use one of the three outfit matches. Cancel on Choosing, before the function accepts the outfit call, does not spend one. No connection before that acceptance does not spend one. A failed outfit call gives the match back. A limit on how often she can ask does not spend one, and it does not call the model.

### What is sent

The JPEG is a binary part. It is not a base64 field inside the JSON. The longest side is 768 pixels, JPEG quality is about 60, and location data is stripped. On this model a picture at that size is one image tile. A full camera frame is many tiles, so the phone resizes before the request leaves. One set, the group photo, and the outfit crop all use this same cap. If a piece is too small to read in the group, she uses One set for that piece. The app does not send a larger frame to compensate.

The text sent to the model is a stable instruction plus a short list. The instruction does not change between calls, so it can be cached. The function turns the phone’s JSON into one line per set. Repeated key names are not sent to the model.

Describe instruction: “JSON only. sets run left to right. A pair sitting together is one set. A gap is not a set. category is Earrings, Necklace, Bangles, Ring, or Nose pin. metal is Gold, Silver, or Rose gold. weight is Delicate, Everyday, Festive, or Statement. line is at most 8 words, shape and size only. slot starts at 1. No other keys.”

Match instruction: “JSON only. ids is one id, or two ids from different categories, chosen from the list. line is at most 8 words on why these pieces suit this outfit, and it names the outfit color. No other keys.”

Match list, one word for the tone, then one line per set:

```text
warm
a1|Earrings|Gold|Everyday|small plain studs
b2|Necklace|Gold|Everyday|short chain
```

The function cuts each line at eight words, and refuses a match list longer than eight, before the model is called.

### Description JSON

The phone sends `{ "kind": "describe", "mode": "one", "requestId": "…" }` or `"mode": "all"`, plus the one JPEG. `requestId` is the hash of the resized JPEG. `one` is a failure unless the answer is exactly one set. `all` may be several, and the function returns at most 12. The phone’s id is not in this request. The model’s slot is only the order in the photo.

```json
{
  "sets": [
    {
      "slot": 1,
      "category": "Earrings",
      "metal": "Gold",
      "weight": "Everyday",
      "line": "small plain studs"
    }
  ]
}
```

Output is capped at about 120 tokens for one set, and at about 80 tokens plus 40 for each further set, with a hard stop at 12 sets. She can delete a row. That is not another call. An unknown category, metal, or weight becomes Earrings, Gold, or Everyday, and she can correct it. The phone stores `id`, `category`, `metal`, `weight`, `line`, and the local photo. `slot` is not stored.

### Outfit JSON

The phone sends the crop plus `requestId`, which is the outfit key:

```json
{
  "kind": "match",
  "requestId": "…",
  "tone": "warm",
  "sets": [
    {
      "id": "a1",
      "category": "Earrings",
      "metal": "Gold",
      "weight": "Everyday",
      "line": "small plain studs"
    }
  ]
}
```

`tone` is `warm`, `cool`, or `neutral`. A second image on this call is rejected, the model is not called, and a match is not spent. The model returns ids and no sentence:

```json
{ "ids": ["a1", "b2"] }
```

Output is capped at about 32 tokens. The function accepts the answer only when there is one id, or two ids, every id was in the request, and two ids are different categories. Any other answer is a failed call: the match is returned, and she sees the combination chosen on the phone. The phone then fills a partner from the same set, writes the sentence from the metal and the tone, and keeps a second piece only when its weight differs. Those three steps are not model work.

Before the model runs, the function reserves the outfit match in one transaction against her App Store transaction id. DeviceCheck’s two bits are written after that row is done, as the repair lock in the solid contract below. App Attest checks that the request comes from a genuine install. A year or a month for `tray.stylist.yearly` or `tray.stylist.monthly` does not use one of the three. The description call does not reserve a match. A request id equal to the outfit key makes a repeat return the saved ids. That hit does not call the model and does not spend another match. The saved value is the ids, not the photo. Cancel after the function has accepted the call does not return it. The photo is not stored. Logs keep a request id, the time, the status, how many sets, the byte size, and the token counts. They do not keep the photo, the names, or the lines.

Until that function can confirm a free match or a year or a month, the iPhone shows the combination chosen on the phone and does not spend a match. The paywall still shows both prices. The year and the month open in Apple only from an App Store build. This project does not grant a plan by itself.

### The solid contract

The phone and the function speak an envelope. The model’s JSON stays inside the function. The phone branches on `ok` and `reason`, and it never parses a paragraph.

A description success is `{ "ok": true, "sets": [ … ] }`. A match success is `{ "ok": true, "ids": ["a1", "b2"], "left": 2 }`. `left` is how many free outfit matches remain. It is omitted when Apple says she has a year or a month. The phone shows “2 matches left” only when `left` is a number. It does not invent the count.

A failure is `{ "ok": false, "reason": "…" }`.

| Reason | What she sees | Model called | Match spent |
| --- | --- | --- | --- |
| `unproven` | The on-phone path. Describe: she names the sets. Match: the on-phone combination | No | No |
| `too-large` | The same | No | No |
| `limited` | She names the sets, or the on-phone combination | No | No |
| `denied` | The paywall | No | No |
| `reserved` | Choosing stays up. The phone asks again with the same id | No | Already reserved, once |
| `empty` | She names the sets | Yes, the answer was unusable | No. A description is not a match |
| `refunded` | The on-phone combination | Yes, the answer was unusable | Returned |

The function checks these in order, and stops at the first failure.

1. App Attest proves the request is from a genuine install of Tray. This covers a description and a match. A description is the expensive call, so it does not sit on an open URL.
2. A request id already stored as `done`, `reserved`, or `refunded` is returned as stored. A repeat does not call the model, does not spend again, and does not use another of the 40. The phone retries a `reserved` id once. It does not send a new id for the same photo.
3. One JPEG, 400 KB or smaller, is required only for a new call. A larger body is refused before the model. A match with a second image is refused the same way. If the clothing crop fails, the phone sends nothing and shows its own combination.
4. The line is data. The function removes line breaks and the `|` character, then cuts at eight words. Her edited words cannot add a second instruction. A match list longer than eight is refused before the model.
5. A new description is limited to 40 calls per Apple ID in 24 hours. The fortieth group photo still counts as one. Past that, she names the sets on the phone. A first day of adding a whole box fits. A loop does not.
6. A match asks Apple whether this Apple ID has a year, a month, or a free match left. The plan flag on the phone is not proof. `denied` opens the paywall and does not call the model.
7. If the model is not armed, the answer is `unproven`. Nothing is reserved and nothing is called.
8. A free match is reserved in one database transaction, then the model runs. DeviceCheck’s two bits are written only after the row is `done`. If that bit write fails, the row still says `done`, so a retry does not call again, and a later pass repairs the bits. A year or a month skips the count and the bits.
9. The model answer is checked against the schema. Mode `one` must be exactly one set. Mode `all` keeps at most 12. A match must be one id, or two ids from different categories, and every id must have been sent. Anything else is `empty` or `refunded`. There is no second model call.

The row store is Firestore in `us-central1`. The photo is not written there. A `done` row keeps the JSON and the request id. Logs add the token counts Vertex reports: the prompt, the image, and the output. They still omit the photo, the names, and the lines.

If she leaves Choosing after the function has accepted the call, the match stays spent and the ids stay on the row. The next time that outfit key is opened, the saved match is shown. The paid answer is not thrown away.

Two phones on one Apple ID take the same transaction. The reservation row is the lock, so the second request cannot spend a second match for one free call.

The outfit key stays an exact hash of the resized crop plus the sent fields. A second photo of the same dress is a new call. Guessing that two pictures are the same dress would sometimes reuse the wrong match, and that costs more than one extra call.

These rules can be tested without a key: the hash, the eight-line cap, the envelope, the enum fallback, the pipe strip, mode `one` requiring one set, the 400 KB refusal, and a retry of the same id returning the stored answer without a second spend. The live Vertex call is the last piece, and it stays dark until the checks above pass.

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
