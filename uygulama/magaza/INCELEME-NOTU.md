# App Review notu

App Store Connect > sürüm sayfası > App Review Information > Notes kutusuna yapıştır. "Sign-in required" kutusu işaretsiz kalır.
Birleştirmeden sonra düğme yerleri değiştiyse burası da değişmeli.

```text
Shootla is a single-player basketball game. No account or login is needed.

HOW TO PLAY
Tap Play, pick a mode, then drag back from anywhere on the screen, aim with the dots and let go.

IN-APP PURCHASES (3 products in this version)
Home screen > Shop > tap the gem counter at the top right. Three consumable gem packs: 100, 300 and 800 gems. Gems only unlock cosmetic items and court looks. They never make a player stronger. "Restore purchases" is on the same screen.
To test: buy the 100 gem pack; the gem counter rises by 100. Then open Balls in the Shop and unlock the Champion ball for 20 gems. (Courts cost 250 gems or more, so they need the 300 pack.)

ADS (Google AdMob)
AdMob reviews and fully enables an app only after it is live on the App Store. During your review ads may therefore not load. The game is built for this: offer buttons stay hidden and nothing blocks play. When ads load, they appear here:
- Rewarded (player's choice): when time runs out in Last Second mode, "Watch an ad, win 10 seconds", at most once per game; in the shop, 1 gem per ad, at most 3 a day (Shop > gem counter).
- Interstitial: after a finished game, from the 3rd game on, at least 2 minutes apart. Never during a game.

TRACKING
The App Tracking Transparency prompt appears after the first finished game, on the home screen. Until it is answered, and after a refusal, only non-personalised ads are requested and the advertising identifier is not available. The game is identical if tracking is refused. Players in Europe also see Google's consent form; it can be reopened in Settings.

DATA
Progress is stored on the device, in the Keychain and in the player's own iCloud key-value storage, so gems survive reinstalling. We run no server.

The app is built with web technology inside a native shell. All files are in the app bundle and it works offline. Native features: haptics, share sheet, StoreKit purchases, iCloud backup, ads.
```
