# iOS Deployment Guide (Expo → TestFlight → App Store)

**App:** LicenseReady · **Bundle ID:** `com.ncloudlab.licenseready` · **Account:** Apple Developer Program, Individual
**Everything in §1 works with a free Apple ID.** You need the paid $99 membership from §2 onward (around week 8).

---

## 0. One-time Mac setup
1. Update macOS to **Tahoe 26.6 or later**. Apple menu → About This Mac: note the chip (Apple silicon or Intel) for open decision O2.
2. Install **Xcode 27.x** from the Mac App Store and open it once.
   - Accept the license.
   - Install the **iOS Simulator** platform: Xcode → Settings → Components.
   - Run `xcode-select --install` for the command-line tools.
3. Install **Node 22 LTS** (from nodejs.org, or via `nvm` / `fnm`) and Git.
4. Install the Expo/EAS command-line tool: `npm install -g eas-cli`. Then create an Expo account and run `eas login`.

## 1. Scaffold and run in the Simulator (free Apple ID)
`create-expo-app` needs an empty folder, and `ios/` already holds these docs. So create the app in a temporary folder, then move it in:
```bash
cd licenseready
npx create-expo-app@latest ios-app --template default
mv ios-app/* ios-app/.[!.]* ios/ && rmdir ios-app
cd ios
npx expo install expo-sqlite expo-updates expo-haptics react-native-purchases @sentry/react-native
```

Set **`ios/app.json`** (key fields):
```json
{
  "expo": {
    "name": "LicenseReady",
    "slug": "licenseready",
    "scheme": "licenseready",
    "version": "1.0.0",
    "runtimeVersion": { "policy": "appVersion" },
    "ios": {
      "bundleIdentifier": "com.ncloudlab.licenseready",
      "supportsTablet": false,
      "infoPlist": { "ITSAppUsesNonExemptEncryption": false }
    },
    "plugins": ["expo-router", "expo-sqlite", "@sentry/react-native"]
  }
}
```
- `supportsTablet: false` means iPhone only, so no iPad screenshots are required.
- `ITSAppUsesNonExemptEncryption: false` skips the export-compliance question on every upload, because the app uses only standard HTTPS.

Generate content, then run the app:
```bash
npm run content           # needs the hub repo; see README "Content"
npx expo run:ios           # builds a development app and opens the Simulator
```

**Important: the nested `ios/ios/` folder.** `expo run:ios` generates a native Xcode project at `ios/` inside this repo. With Expo's "continuous native generation", that folder is regenerated on every build. Add it to `.gitignore` (`/ios` inside the app folder) and never edit it by hand. Native settings belong in `app.json` and config plugins.

**Testing purchases before the paid account:** the app ships a development-only stand-in in `src/purchases/index.ts`. In development builds, "Unlock" on the paywall (or Settings → Developer → Test unlock) unlocks locally; release builds refuse to sell. Alternatively, use a StoreKit configuration file in the generated Xcode scheme, or RevenueCat's test options (check RevenueCat's current docs). Real sandbox purchases need §2–§4.

**Sentry before you have a Sentry project:** `@sentry/react-native` and its config plugin are installed, but crash reporting stays off unless `EXPO_PUBLIC_SENTRY_DSN` is set and it's a non-dev native build (`src/services/monitoring.ts`). Native builds try to upload debug symbols; until you have `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN`, set `SENTRY_DISABLE_AUTO_UPLOAD=true` in the build environment (locally: `$env:SENTRY_DISABLE_AUTO_UPLOAD="true"` / `export SENTRY_DISABLE_AUTO_UPLOAD=true`; on EAS: an environment variable) so the build doesn't fail on the upload step.

## 2. Enroll in the Apple Developer Program, Individual (week 8)
1. Go to https://developer.apple.com/programs/enroll/ and sign in with your Apple ID. Two-factor authentication is required.
2. Choose **Individual / Sole Proprietor**. Use your **legal name**; it appears as the seller on the App Store.
3. Pay $99 and wait for the approval email, usually within about 1–2 days (estimate).
4. **App Store Connect → Business:** sign the **Paid Apps agreement** and complete **tax and banking** information. **In-app purchases do not work, even in sandbox, until this is done.**
5. Apply to the **App Store Small Business Program**, which cuts Apple's commission to 15%: https://developer.apple.com/app-store/small-business-program/

## 3. App Store Connect: app record and in-app purchase
1. **Certificates, Identifiers & Profiles → Identifiers:** register the App ID `com.ncloudlab.licenseready`. EAS can also create it automatically in §5.
2. **App Store Connect → Apps → + New App:** platform iOS, name **LicenseReady: Insurance Exam**, primary language English (U.S.), your bundle ID, SKU `licenseready-ios`.
3. **Pricing and Availability:** price Free. Availability: **United States only**, or untick all EU countries, to avoid publishing your address under the EU Digital Services Act.
4. **Monetization → In-App Purchases → +:** type **Non-Consumable**.
   - Reference name: `TX Life & Health Full Access`
   - Product ID: **`tx_lah_full`**
   - Price: **$14.99** (early access). After gate G2 (all questions reviewer-approved), schedule a price change to $29.99 under the product's **Price Schedule**
   - Add the display name and description, plus a review screenshot of the paywall.
5. The first in-app purchase must be **submitted together with the first app version** (attach it on the version page in §8).

## 4. RevenueCat (purchase handling)
1. Create a project `LicenseReady`, then add an **App Store** app with the bundle ID.
2. Upload an **In-App Purchase key** (`.p8` file) from App Store Connect → Users and Access → Integrations → In-App Purchase, following RevenueCat's App Store setup docs.
3. **Products:** import `tx_lah_full` → **Entitlement:** `tx_lah` → **Offering:** `default`, containing that product.
4. Copy the **public iOS SDK key** into the app as `EXPO_PUBLIC_REVENUECAT_IOS_KEY`. This key is designed to be public; it is not a secret.
5. Install the SDK with `npx expo install react-native-purchases` (needs a development build; not Expo Go). Then replace the internals of `src/purchases/index.ts`, keeping the `usePurchases()` shape so no screen changes: call `Purchases.configure({ apiKey })` at startup, set `isPro` from entitlement `tx_lah`, `buy()` = purchase the `default` offering's package, `restore()` = `Purchases.restorePurchases()`, `price` = the package's localised `priceString`. Set `IS_STAND_IN = false`.

## 5. EAS (builds, submissions, over-the-air updates)
```bash
cd licenseready-ios
eas init                 # links the project; adds the projectId to app.json
eas build:configure      # creates eas.json
eas update:configure     # sets the update URL + channels
```
Then set **`eas.json`**:
```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "ios": { "simulator": true } },
    "device":      { "developmentClient": true, "distribution": "internal" },
    "preview":     { "distribution": "internal", "channel": "preview" },
    "production":  { "autoIncrement": true, "channel": "production" }
  },
  "submit": { "production": { "ios": { "ascAppId": "<numeric Apple ID of the app from App Store Connect>" } } }
}
```
- **Signing:** on the first device or production build, EAS asks to sign in to your Apple account. Do that sign-in yourself; EAS then creates and stores the certificates and provisioning profiles.
- **Environment variables (`eas env:create`):** `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, `EXPO_PUBLIC_SENTRY_DSN` (public client values, kept in EAS so all builds match), and the build-time secrets `SENTRY_AUTH_TOKEN` (sensitive), `SENTRY_ORG`, `SENTRY_PROJECT`. Optional: `EXPO_PUBLIC_API_BASE` to point question reports at a Preview deployment instead of `https://licenseready.ncloudlab.com`.

## 6. Build
| Purpose | Command | Notes |
|---|---|---|
| Simulator dev build | `npx expo run:ios` | Local; free Apple ID OK |
| Physical device dev build | `npx expo run:ios --device` or `eas build -p ios --profile device` | Paid account recommended (a free account's builds expire after 7 days) |
| Production build | `eas build -p ios --profile production` | Cloud build. Or build locally: `npx expo prebuild`, then Xcode → Product → Archive |
| Release content check | `npm run content -- --early-access` (until G2) or `npm run content -- --release`, then commit `assets/content/` | **Must pass** before any production build |

## 7. TestFlight
1. Upload: `eas submit -p ios --latest`. The first time, provide an App Store Connect API key when asked. Alternatively, upload the `.ipa` with Apple's **Transporter** app.
2. App Store Connect → TestFlight: wait for "Ready to Test" (processing usually takes minutes to an hour).
3. **Internal testing:** up to 100 members of your App Store Connect team; no review needed. Use it for yourself and 1–2 helpers.
4. **External testing:** create a group "Beta", add a "What to Test" note, and submit for **Beta App Review** (first build only). Then share the **public link** with 30–50 waitlist signups.
5. Purchases in TestFlight use the sandbox and are free for testers.

## 8. App Store submission
On the app version page in App Store Connect:
- **Screenshots:** the largest iPhone size App Store Connect requires (currently the 6.9-inch display), 3–6 images. Show the readiness report, a question with an explanation, the mock-exam results and the paywall.
- **Text:** promotional text, description, keywords, support URL (`/support`), marketing URL (`/`), and privacy policy URL (`/privacy`). Use the final domain if the switch is done (open decision O1).
- **App Privacy:** answer using `legal/PLAN.md` §4 in the hub repo. Expected: crash data and diagnostics, not linked to the user, no tracking.
- **Age rating:** complete Apple's updated questionnaire.
- **In-App Purchase:** attach `tx_lah_full` to this version.
- **App Review notes:** "No login required. Free tier: diagnostic, Medicare/Medicaid/Social Security topic, glossary. Questions are in early access and labelled in-app as not yet reviewed by a licensed agent. Tap any locked topic to see the paywall; the product is `tx_lah_full` (non-consumable). Restore Purchases is in Settings. All questions are original study material."
- **Version release:** choose **Manually release**. Optionally turn on **Phased release** (rolls the update out gradually over 7 days).
- Submit. The review usually takes about 1–3 days (estimate). If rejected, reply in Resolution Center or fix the build and resubmit.

## 9. Release checklist
- [ ] Early access: `build.mjs --early-access` passes and the in-app notice shows. Full price: `build.mjs --release` passes, question count ≥ 900, reviewer sign-off sheet archived.
- [ ] Sandbox purchase + restore + offline unlock verified on a physical iPhone.
- [ ] Paywall shows the price from the App Store (not hard-coded), plus links to terms and privacy.
- [ ] No crash in a Sentry test; a test report-question reached Neon.
- [ ] Privacy, support and terms pages are live and match the App Privacy answers.
- [ ] US-only availability; Small Business Program approved; Paid Apps agreement active.
- [ ] Website's App Store badge, Smart App Banner and "get the app" call to action are ready to switch on.

## 10. Updates after launch
| Change type | How | Review? |
|---|---|---|
| Content fix, text or JS bug fix | `eas update --channel production --message "fix Q L04"` | No. Over-the-air update to the same runtime version |
| New feature, new native module, SDK upgrade, new product | Bump `version` → `eas build` → `eas submit` → submit for review | Yes |
| New pack (state or line) | New in-app purchase product in App Store Connect + RevenueCat, content pack, app update | Yes (the product needs review) |

Keep over-the-air updates to fixes and content. Changing the app's main purpose without review breaks guideline 3.3.1.

## 11. Troubleshooting

| Symptom | Fix |
|---|---|
| Purchases fail / "no products" | Paid Apps agreement or tax/banking incomplete; product ID mismatch; product not "Ready to Submit"; RevenueCat key wrong |
| App crashes in Expo Go | Shouldn't today: Sentry stays off in Expo Go and purchases use the stand-in. Once `react-native-purchases` is added, use a development build (`npx expo run:ios`) |
| Native build fails at "Upload Debug Symbols to Sentry" | Set `SENTRY_DISABLE_AUTO_UPLOAD=true`, or provide `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` |
| Signing errors | `eas credentials` → let EAS regenerate; confirm the bundle ID matches the App ID |
| Upload rejected for SDK version | Update Xcode/Expo SDK. Apple has required the iOS 26 SDK since Apr 28, 2026, and will likely require iOS 27 around Apr 2027 |
| Over-the-air update not received | Runtime version differs (native change requires a build), or the build is on the wrong channel |
