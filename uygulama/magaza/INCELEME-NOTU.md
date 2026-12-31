# App Review notu

Bu dosya metin.json'dan üretilir (node uygulama/magaza/metin-yap.js). Not metin.json'da, alttaki liste metin-yap.js'te değiştirilir.
App Store Connect > sürüm sayfası > App Review Information > Notes kutusuna yapıştır. "Sign-in required" kutusu işaretsiz kalır.
Aşağıdaki kutu, günlük sayaç KAPALIYKEN (`ayar.json` > `sayac` boş) doğrudur. Sayaç açıksa "Sayaç açıksa" bölümündeki değişikliği yap.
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
To report an ad: Settings > Report an ad. It opens our support page.

CHALLENGE A FRIEND
After a game you can share your result through the iOS share sheet. The message has a link and a code with the score, character, court, jersey and an optional jersey name (max 10 letters). To enter a code: Play > Enter code. Codes never unlock content. There is no chat, no feed and no public list. Jersey names go through a word filter.

DAILY GIFT
Free, in a fixed order, not random and not sold.

TRACKING
The App Tracking Transparency prompt appears after the first finished game, on the home screen. To see it: finish one game, return to the home screen and wait two seconds while online. Until it is answered, and after a refusal, only non-personalised ads are requested and the advertising identifier is not available. The game is identical if tracking is refused. Players in Europe also see Google's consent form; it can be reopened in Settings.

DATA
Progress is stored on the device, in the Keychain and in the player's own iCloud key-value storage, so gems survive reinstalling. We run no server.

The app is built with web technology inside a native shell. All files are in the app bundle and it works offline. Native features: haptics, share sheet, StoreKit purchases, iCloud backup, ads.
```

## Sayaç açıksa: tek cümle değişir

`ayar.json` > `sayac` doluysa DATA bölümündeki **"We run no server."** cümlesini sil, yerine bunu yapıştır:

```text
Only if the player agrees, the app sends an anonymous daily summary to our counter on Cloudflare (games finished, ad offers shown and watched, the day the player agreed, day number, app version). The question appears on the home screen after at least 3 finished games. If the tracking prompt has just been shown, finish one more game. Nothing is counted before Yes, and it can be changed in Settings > Anonymous stats.
```

## Göndermeden önce bak

- "Settings > Report an ad" düğmesi yalnız destek adresi yazılı sürümde görünür. 9b'deki sürümde açıldığını gör.
- Google'ın reklamının üstünde kendi bildirme düğmesi varsa nota ancak gözünle gördükten sonra ekle. Bugün yazılı değil, çünkü görülmedi.
- İzleme sorusu gerçek AdMob kimlikli sürümde çıkmalı. Çıkmıyorsa gönderme; önce AdMob'daki mesajlara bak.
