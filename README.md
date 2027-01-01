# King Puantaj

A scorekeeper for **King** (Rıfkı), the Turkish card game for four. You play with real cards; the app keeps the sheet, knows whose turn it is, and only accepts numbers that add up.

It comes in two versions that share the same scoring code:

- **King Masası (the table):** one computer holds the game, and everyone sees it live on their own phone, iPhone or Android. Guests scan a QR code. Nothing to install, no accounts, no internet needed.
- **King Puantaj (the Android app):** the same scoresheet on one Android phone, in an APK of about 100 KB. That phone can also hold the game for the others, so no computer is needed.

![The big screen with the scoresheet and the QR code](docs/table.png)

| Enter your own number | Or enter everyone's | The live scoresheet |
|---|---|---|
| ![](docs/phone.png) | ![](docs/everyone.png) | ![](docs/sheet.png) |

## What it does

- Keeps all 20 games: 12 *ceza* (penalty) and 8 *koz* (trump), and greys out what may no longer be picked.
- Lets each player enter their own number on their phone. The round saves itself once all four are in and add up. If they don't, everyone sees how many are missing or too many.
- Lets one person enter everything instead, on the computer or on any phone. No phones are needed to play.
- Shows the points still to be played: *Kalan ceza* starts at −5200, *Kalan koz* at +5200, and both end at 0.
- Takes a number in one tap (0 to 13) and works out the fourth player's. Everyone's total stays in view during a hand.
- Ends with the winner, a graph of the evening and its awards: the trump king, the hardest hit, the biggest comeback.
- Undo, corrections to any round, also after the game, and to names and who started. Game history, player statistics, a rematch button, and the finished sheet as a picture.
- Saves after every tap. On Android the games survive even if the phone dies right after one. A backup file moves them to a new phone.
- Turkish and English, with a How to play section for beginners.

## Play on several phones

You need [Node.js](https://nodejs.org) 18 or newer on the computer. There are no packages to install.

```sh
git clone https://github.com/cidemen/king-puantaj.git
cd king-puantaj
node table/server.mjs
```

1. Open <http://localhost:5464/board> on the computer.
2. Connect the phones to the same Wi-Fi and scan the QR code.
3. Tap your name and play.

On a Mac, `sh table/make-app.sh` puts a **King Masası** app on the Desktop that does this with a double-click. It keeps the Mac awake while it runs and closes itself 45 minutes after the last screen is gone.

**Good to know**

- Leave the computer open and awake. A phone that was locked or refreshed comes back to the same player and game.
- Some guest networks don't let devices see each other. Use the normal Wi-Fi.
- Each phone can add King to its home screen. The page shows the steps.
- The server answers only devices on the local network. Anyone on that Wi-Fi can join, so don't run it on a public one. Only the computer itself can delete games.

## Play without a computer

One Android phone with the app can take the computer's place, and its owner still plays along.

1. In the app, tap **Diğer telefonlar da katılsın** (Let other phones join).
2. The other phones, iPhone or Android, join the same Wi-Fi or that phone's hotspot and scan the code. They install nothing.
3. Everyone taps their own name, the owner of the phone too.

Keep King open on that phone: while it is closed, the others wait. Closing the app loses nothing, and the others reconnect when it is opened again. The app's only permission is network access, used for the phones around the table.

## Build the Android app

`android/build.sh` builds the APK with Google's command-line tools, without Gradle. It was built on a Mac and expects a JDK, build tools 36.0.0 and the Android 36 platform in `~/android-tools`.

```sh
sh android/build.sh             # makes king-puantaj.apk
VERSION=3 sh android/build.sh   # an update needs a higher number each time
```

The first build creates a signing key in `android/keys/`. Back it up and never commit it: without it, an update can't be installed over the old app. Runs on Android 8 or newer.

## Scoring

| Game | Times | Points |
|---|---|---|
| El almaz (no tricks) | 2 | −50 per trick, 13 tricks |
| Kupa almaz (no hearts) | 2 | −30 per heart, 13 hearts |
| Erkek almaz (no kings or jacks) | 2 | −60 each, 8 cards |
| Kız almaz (no queens) | 2 | −100 each, 4 cards |
| Son iki (last two tricks) | 2 | −180 each |
| Rıfkı (king of hearts) | 2 | −320 |
| Koz (trump) | 8 | +50 per trick, 13 tricks |

Each player picks 3 penalty games and 2 trumps. All points add up to 0 and the highest total wins. Trump may be chosen from the first game on.

## How it is built

Plain HTML, CSS and JavaScript, with no framework and no dependencies.

| Path | What it is |
|---|---|
| `engine.js` | The scoring rules, without any screen code |
| `app.js`, `words.js`, `art.js`, `style.css` | The screens, texts and drawings, shared by both versions |
| `table/rules.js` | What a screen may do to the shared game |
| `table/server.mjs` | The small server: files, taps and live updates |
| `table/table.js`, `table/table.css` | The big screen and the player screens |
| `table/qr.js` | The QR code |
| `android/` | The native shell around the same pages, and the small server for when a phone holds the game (`Table.java`) |

Every tap goes to the server with the round it was meant for, so two people tapping at once never count twice.

## Tests

```sh
node --test test/engine.test.js test/game.test.mjs   # rules, including thousands of random games
python test/ui.py OUTDIR                             # the single-phone version, clicked through
python test/table.py OUTDIR                          # the big screen and four phones playing together
python test/host.py OUTDIR                           # the Android app holding the game, three phones joining
python test/phone.py OUTDIR                          # the Android app alone: killed mid-game, backup, large text
python test/menu.py OUTDIR                           # the menu before, during and after sharing
```

The Python tests need [Playwright](https://playwright.dev/python/) with its Chromium headless shell, and were written for macOS. `host.py` and `phone.py` also need a virtual Android phone with a debug build.

## Credits

The headings use [Yeseva One](https://fonts.google.com/specimen/Yeseva+One) under the SIL Open Font License (`fonts/OFL.txt`). The cards, the king and the logo are original drawings.
