# Putting Tarkeeb on Google Play

## 0. One-time setup (about 30 minutes)
1. **Google Play developer account**: https://play.google.com/console (one-time US$25, identity check takes a few days).
2. **Upload key → GitHub secrets**: open `GITHUB-SECRETS.txt` (sent separately; keep it and `tarkeeb-upload.jks` backed up and private).
   GitHub → saqib-ahmed/tarkeeb → Settings → Secrets and variables → Actions → *New repository secret*, add the 4 secrets listed there.
3. **Build the signed bundle**: GitHub → Actions → *Android* → *Run workflow* (branch `android`). Wait for the green tick
   (about 20 minutes), then open **Releases** → newest `android-N` → download `tarkeeb-1.0.0-N.aab`.

## 1. Create the app in Play Console
- App name: **Tarkeeb · ترکیب**, default language English (add Urdu listing too), App, Free.
- Package name is fixed by the first upload: `com.tarkeeb.app` (change it in `app.json` *before* the first upload if you want another).

## 2. Store listing (copy/paste)
**Short description (max 80):**
Quran grammar tables — nahw & sarf of every ayah, in your teacher's method.

**Full description:**
Tarkeeb · ترکیب is a Quran grammar study app for students of Arabic.

• Every ayah of the Quran (30 paras, 6,236 ayat) broken into a nahw table: type, number, gender, case, role and the verb's question, with an Urdu word-order translation under each line.
• Sarf for every verb: ماضی، مضارع، اسم فاعل، اسم مفعول، مصدر with every step of change (ادغام، حرفِ علت، ہمزہ…), and the full گردان of each verb.
• Make a verb: type any root, choose a باب, and see امر، نہی، ماضی، مضارع، مجہول — with the Quran's own verbs of that root.
• Find examples: ayat with a chosen باب, مرکبِ جاری، اضافی، توصیفی، عطفی or جملہ اسمیہ — for class work in seconds.
• Search by word, root, code or a phrase of an ayah.
• Masnoon duas (استخارہ، قنوتِ نازلہ، ختمِ قرآن) analysed the same way.
• Solved worksheets with PDF download, coloured Para 1, and the classical grammarians' notes.
• Works offline after the first start. No account, no ads, no tracking.

**Graphics** (in `store/`): app icon `play-icon-512.png`, feature graphic `feature-graphic-1024x500.png`.
**Phone screenshots**: use the PNGs from the `android-results` branch (taken by the automatic test on Android 15), at least 2.

## 3. App content forms
- **Privacy policy URL**: https://tarkeeb.pages.dev/privacy.html
- **Data safety**: *No data collected, no data shared.* (No account, no analytics, no ads.)
- **Ads**: No ads. **App access**: all functionality available without login.
- **Content rating** questionnaire: Reference / Education, no violence etc. → rated for everyone.
- **Target audience**: 13+ (or all ages; the app collects no data).
- **Category**: Education (or Books & Reference). Tags: Quran, Arabic grammar.

## 4. Release
- Personal developer accounts must first run a **closed test with at least 12 testers for 14 days** before Production
  is unlocked (Play rule for new personal accounts). Testing → Closed testing → create release → upload the `.aab` →
  add testers' emails (e.g. the class) → they install from the Play link.
- After 14 days: Production → Create release → upload the same or newer `.aab` → submit for review (usually 1–7 days).

## 5. Later updates
- **Content** (tables, translations, sarf, new features in the web app): just deploy the website. Phones get it on the next start. **No Play review.**
- **App shell** (icon, name, splash, Android behaviour): bump `version` in `app.json`, push to `android`, upload the new `.aab`. Rare.
