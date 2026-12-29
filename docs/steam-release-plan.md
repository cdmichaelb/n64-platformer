# Kitewake · Steam release plan

## Current release checklist

Updated 27 December 2026. The current desktop targets are Windows x64 using WebView2 and an experimental Linux x64 build using Electron. Both share the game's save format. The Linux preview uses a local guest account only.

| Area | Prepared locally | Before shipping |
| --- | --- | --- |
| [Windows](windows.md) | Executable, app icon, guest saves and backup recovery. Local smoke test covers play, display changes, interruptions and closing. | Supply the redistributable WebView2 SDK, install or detect the Evergreen Runtime and verify a clean PC install, update, rollback and offline launch. |
| [Steam Deck](steam-deck.md) | Native Linux packaging, browser test edition, gamepad-first UI, automatic scaling and simulated 800p/720p tests. | Run the real Linux runtime on SteamOS. Check [hardware controls, suspend and frame pacing](deck-testing.md). Test Proton separately if offering Windows on Deck. |
| [Gameplay](campaign-testing.md) | All 24 courses and 72 kites have scripted coverage. | Repeat on the release build with a fresh profile, real displays and [physical controllers](controller-qa.md). Check difficulty and accessibility with first-time players. |
| [Steam integration](windows.md#steamworks-setup) | Windows adapter, retry queue and definitions for 49 achievements, account-specific files and Cloud rules. | Obtain the App ID and SDK, import and verify achievements, check overlay, offline catch-up, user changes and two-device saves. Connect the Linux host before offering equivalent features there. |
| [Store](store/README.md) | English copy, art, eight screenshots, trailer and [Content Survey draft](store/rights.md). | Confirm publishing identity, support contact, rights, survey answers, system requirements, price and launch window. Verify the final media in Steamworks. |
| [Delivery](steam-depot.md) | Local file validation and preview-only SteamPipe script generation. | Configure depots, packages, prerequisites and launch options. Test a private branch and submit the store page and final default-branch build for review. |

### Order of work

1. Preserve the complete source, local marketing masters and a known-good test build. Run `npm test`, `npm run build`, `npm run test:deck`, `npm run browser`, `npm run test:campaign`, `npm run pages`, `npm run test:pages -- --local` and `npm run test:desktop`.
2. Run `npm run deck` for the test kit or `npm run desktop:linux` on a connected build machine for the complete runtime. Record actual build hashes, hardware, inputs and issues. Keep Steam Deck claims pending. Validate the Windows executable separately.
3. Resolve commercial and rights decisions. Complete [Steam Direct](https://partner.steamgames.com/steamdirect/) onboarding and check the release eligibility dates in the partner dashboard. Prepare [Coming Soon](https://partner.steamgames.com/doc/store/coming_soon) and allow at least two weeks of public visibility.
4. Follow the linked Steam setup and private-branch checks. Confirm the exact advertised features on the shipping build. Obtain [Valve approval](https://partner.steamgames.com/doc/store/review_process) and a separate release decision. Ask for a [hardware review](https://partner.steamgames.com/doc/steamhardware/compat) when eligible.

<details>
<summary>Original 21 December planning snapshot, superseded by the checklist above</summary>

**Start with a Windows x64, English, single-player release of the existing game.** Keep the browser edition available. First prove that someone can install Kitewake on a clean PC, play with a controller, quit, and return to their progress offline. Make that work before adding islands or promising Steam features.

> **Planning only · 21 December 2026**
>
> This assessment covers the local checkout at `7d32a30` plus the in-progress cheats work. All milestones are proposals. Allow 8–12 weeks as a working estimate. Pricing, supported hardware and a launch date remain open.

## Release scope

The [course guide](../README.md#courses) lists **16 islands, 24 courses, 72 kites and three difficulties**. The wardrobe, personal ghosts, radio stories, weather, [49 patches](../game/patches.js) and Kite Festival give players reasons to return. Show that loop in the trailer. Catch a kite, see it flying over its island, then race your own ghost to catch the one you missed.

| Decision | Proposed starting point |
| --- | --- |
| What ships | A complete campaign with a clear ending, offline saves, keyboard and gamepad menus, display options and credits. Keep the playful cheats if they pass the record and reward tests below. |
| Free or paid | Keep the current web game intact. If both editions offer the same experience, favor a free Steam release. For a paid edition, test whether players value the desktop improvements, Cloud and Steam achievements enough to buy it. Decide before creating the app. [Valve's free product setup](https://partner.steamgames.com/doc/store/freetoplay) |
| How much game is there | The guide's scripted Normal times total 49 minutes 57 seconds without stops or falls. Measure first-time human completion and replay interest before setting a price or describing playtime. |
| What can wait | Native Linux and macOS builds, online leaderboards, multiplayer, extra islands and a separate demo. Test the Windows build on Deck through Proton before making any compatibility claims. |

## 1 · Prove the desktop build

**Before spending on Steam**, prototype the current Three.js game in a pinned, supported Electron release. It provides a consistent Chromium target for the existing WebGL 2 and Web Audio code. Measure its size, startup time, memory and frame pacing before committing to it.

- [ ] Reuse the split assets from [tools/pages.js](../tools/pages.js) and [game/web-bank.js](../game/web-bank.js). Generate a fresh desktop directory containing only the current files. The local web build references about **77 MB** out of **210 MB** on disk. One [offline HTML](../tools/build.js) is **292 MB**. These are existing artifacts, excluding the desktop runtime. Keep music and speech separate so a code fix needn't replace them.
- [ ] Launch directly into the game. Serve bundled files from a private [local protocol](https://www.electronjs.org/docs/latest/api/protocol) that supports modules and fetch. Keep the renderer [sandboxed and isolated](https://www.electronjs.org/docs/latest/tutorial/security), disable Node access there and expose only specific save, window and Steam operations. Block outside navigation. Include a useful error screen if graphics or audio initialization fails.
- [ ] Keep desktop packaging separate from the [Pages workflow](../.github/workflows/pages.yml), which publishes pushes to `main`. Keep Steam uploads manual. Exclude developer tools, raw masters, models, test data, credentials and stale output from the release.

**The first test is a round trip through Bellwind Bay.** Use a clean Windows PC with the network disconnected, no browser setup and no developer tools. Skip the intro on a real controller, hear both voices and music, catch two kites, bank at least 25 coins at the bell and buy the gull scarf. Quit and relaunch. Check both kites above the Bay, the equipped scarf, the wallet balance, the next island and the Bay ghost. Repeat with keyboard only.

## 2 · Finish the desktop experience

| Priority | Work and acceptance test |
| --- | --- |
| Protect progress | Replace desktop dependence on [browser storage](../game/main.js) with a versioned profile outside the install folder. Write atomically, retain a good backup, show save failures and test interrupted writes, full disk, updates and reinstalls. Isolate Steam accounts on shared PCs. If identity is unavailable, keep any guest save separate and never overwrite an account's profile. |
| Preserve the rules | Save kites on contact and credit coins once at the bell. Keep [ghost files](../game/ghost.js) separate by course, act and difficulty. A missing or corrupt replay must leave progress intact. Check all three record sets, equipment, radio, patches and pins after restart. |
| Welcome web players | Browser progress won't appear automatically. Offer a one-time export and validated import if feasible. Back up the destination, strip `unlockAll`, preserve [legacy act records](../game/progress.js) and [kite IDs](../game/collection.js), and test malformed files. Otherwise state clearly that Steam starts a new save. |
| Finish controller support | [Input handling](../game/main.js) reads only pad slot zero. Settings and pause lack full pad navigation, and results offer no direct pad route to World map. Add visible focus, matching button prompts, slider control, Restart, Replay, Map and Quit. Verify audio without a mouse click, hot-plug, disconnect pause and reconnect. |
| Finish the campaign | After Little-Big Picnic Act 2, show campaign completion, credits and a return to the cleared map. Point to missing kites and ghost races. Keep the 72-kite Festival as a separate reward. Test the ending with and without a full collection. |
| Separate play from testing | Move confirmed Reset Progress to Settings. Keep Unlock All, forced Act 2, festival preview and `__kitewakeTest` in QA only. Adapt [test helpers](../tests/map-controls.js) before removing retail Debug. Confirm assisted runs still advance the map without replacing times, scores or ghosts, even if cheats are switched off mid-run. |
| Handle desktop interruptions | Add windowed and borderless fullscreen modes, remember display settings locally and recover from resolution changes. Test Alt+Tab, sleep, audio-device swaps and [Steam Overlay](https://partner.steamgames.com/doc/features/overlay). Shift also triggers Dash. Verify Shift+Tab never spends a dash, leaves input stuck or advances the race while paused. |

## 3 · Prepare the store in parallel

Start rights checks alongside the prototype. Capture final media once the interface and visual quality are stable. These items can be prepared privately.

- [ ] **Rights and credits.** Document the source, owner, terms and commercial permissions for the title, code, character art, writing, music, effects, voices and promotional materials. Preserve the Three.js and Fredoka/Nunito notices already in the build. Add the desktop runtime and any redistributed libraries. Replace or clear any asset whose rights remain uncertain.
- [ ] **Content Survey.** The [audio notes](audio.md#regenerating-the-voice) identify VibeVoice, the inference code and the earlier synthetic Kokoro references. Verify permissions for those specific materials and rendered output. Document Pip and Gale's speech as pre-generated AI audio. The game plays rendered clips offline. Audit other player-facing AI-assisted work and complete the [survey and rating questions](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) before submission.
- [ ] **Store copy.** Lead with the scarf dash and kite hunt. Describe ghosts as races against your own best runs and coins as earned in play. Prepare short and long descriptions, tags, English language options, support contact, accessibility details, tested requirements and release window. Mark spoken dialogue as subtitles. Valve's [Captions available](https://partner.steamgames.com/doc/store/review_process) also covers non-verbal sounds.
- [ ] **Gameplay.** The three PNGs in this folder and the [capture tool](../tests/capture.js) are 1280×720. Recapture at least [five gameplay screenshots](https://partner.steamgames.com/doc/store/assets/standard) at 1920×1080 or larger, 16:9. Show the Bay kite jump, Neon boost chain, Cinderfall escape, a snowy ghost race and the Picnic bees. Record the whole game window to include the HUD. Cut a 45–60 second trailer opening on play and ending at the Festival. Mark it as gameplay and verify visibility after processing.
- [ ] **Artwork.** Give Pip and the wind scarf a recognizable silhouette at thumbnail size. Use [Valve's templates](https://partner.steamgames.com/doc/store/assets) and [capsule rules](https://partner.steamgames.com/doc/store/assets/rules). Prepare store header 920×430, small 462×174, main 1232×706 and vertical 748×896. Prepare library capsule 600×900, header 920×430, text-free hero 3840×1240, transparent logo 1280 wide or 720 tall, shortcut icon 256×256 and app icon 184×184.

## 4 · Steamworks and timing

The **8–12 week estimate** assumes a small team working steadily from the start of the prototype. Reassess after the first hardware test, rights check and onboarding status are known. Voice replacement, platform expansion or a part-time schedule could extend it. Wait for approval before spending money, creating an app, uploading builds or publishing anything.

| Suggested window | Deliverable and dependency |
| --- | --- |
| Weeks 1–2 | Complete the offline prototype and initial rights audit. Choose test hardware. Run an early player test to inform the free or paid decision. Resolve any blocking rights or technical issues before paying the fee. |
| Weeks 2–6 | If needed, complete [onboarding](https://partner.steamgames.com/doc/gettingstarted/onboarding), agreements, identity, banking and tax checks. Budget [US$100 per app](https://partner.steamgames.com/doc/gettingstarted/appfee) plus applicable taxes. The fee is nonrefundable and recoupable at US$1,000 adjusted gross revenue. [Steam Direct](https://partner.steamgames.com/steamdirect/) lists 15–30 days for verification and a 21-day wait from fee payment for the first few titles. Continue desktop work and store preparation during the wait. |
| Weeks 5–8 | Once access is available, create the app, complete the Store Presence checklist, submit the page for review and arrange pricing if paid. Allow at least seven business days before the intended page launch. After approval and a separate decision to go public, post [Coming Soon](https://partner.steamgames.com/doc/store/coming_soon) and start collecting wishlists. Keep it public for **at least two weeks** before launch. |
| Weeks 6–10 | Configure one Windows content depot, install directory, executable launch option and required redistributables. Match the developer and store packages. Exclude the development [`steam_appid.txt`](https://partner.steamgames.com/doc/sdk/api). Upload through [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading) to a private test branch. Test installation, updating, Steam Offline Mode and rollback. Use [Steam Playtest](https://partner.steamgames.com/doc/store/testing) if broader feedback is needed. |
| Weeks 8–12 | After submitting the store page, put the tested near-final build on Steam's default branch. Launch via Steam and play at least five minutes on the current build just before submission. Include late-game access instructions. Submit the build for [review](https://partner.steamgames.com/doc/store/review_process) with at least two weeks of project buffer for fixes and rechecks. |

The earliest possible launch is the **latest** of the applicable fee wait, the public Coming Soon minimum, both approvals, pricing clearance if paid, and the team's readiness checks. Verify the actual dashboard dates. Valve's [release procedure](https://partner.steamgames.com/doc/store/releasing) requires a deliberate manual release.

### Optional Steam features

Valve makes [in-game SDK features optional](https://partner.steamgames.com/doc/sdk). Test the Steam account ID and overlay callbacks early with the packaged executable. Keep the game playable if services are unavailable. Only list a feature once the shipping build passes its checks.

| Feature | Proposed test |
| --- | --- |
| [Steam Cloud](https://partner.steamgames.com/doc/features/cloud) | Start with Auto-Cloud for the account's progress file only. Leave display settings, backups, browser caches and ghosts local. Sync PC A to B and back. Test offline conflicts, reset, disabled sync, switching accounts and a faster synced record with no matching local ghost. Verify quotas and player access before review. |
| [Steam Achievements](https://partner.steamgames.com/doc/features/achievements) | Pilot `flight`, `world`, `sky` and `yesterday` using stable patch IDs. Keep the full local book. Match the [patch rules](../game/patch-run.js) for assisted discovery and unassisted records. Never grant for debug previews. Decide whether verified imports count. Test offline catch-up, retries and duplicate prevention. Prepare names, descriptions and icons for every advertised unlock. |
| [Deck compatibility](https://partner.steamgames.com/doc/steamhardware/compat) | Test real hardware at 1280×800, readable prompts and subtitles, default controls, suspend and resume, and at least 30 fps on defaults. Leave the rating to Valve. |

## 5 · Release decision

Keep a results sheet with build ID, source revision, machine, input device, expected behavior, observed result and remaining defects. The following are proposed project checks.

- [ ] Run `npm test`, `npm run build`, `npm run browser`, `npm run pages` and `npm run test:pages -- --local`. Keep the [scripted progression checks](../tests/progression.js). Add packaged tests for profile recovery and controller navigation. Run a separate clean retail test without debug unlocks, scripted input or forced software graphics.
- [ ] Recruit 5–10 fresh players, including keyboard and controller users. Watch them learn the double jump and dash without coaching. Record time to first bell, where they quit or retry, whether they understand the wardrobe, and what draws them back. Have players finish the campaign and report confusing jumps or difficulty spikes.
- [ ] Verify all 24 courses on all three difficulties, 72 catches, Festival and patch rewards. On real Xbox and PlayStation pads through Steam, reach every menu from boot to Quit. Check reduced motion, subtitles, mixer and focus at 720p, 1080p and high desktop scaling before claiming full controller support.
- [ ] Benchmark integrated and discrete GPUs. Target smooth 60 fps at 1080p on the recommended PC. Measure cold boot, frame times, memory and loading across a continuous tour and repeat visits. [Scenes are cached by course](../game/view.js). Stress weather, ghosts, wardrobe and Festival together where applicable. Publish minimum specs from measured results.
- [ ] **Hold release** for crashes, lost progress, broken routes, missing launch content, unresolved rights or inaccurate store claims. Retest the exact Steam build after fixes. Keep a known-good build and confirm it can safely read existing saves before rolling back.
- [ ] **After a separate launch decision**, verify a customer install, play through the first bell, relaunch and check progress. Monitor support and community reports closely for the first 48 hours. Prioritize launch failures and save issues. Test hotfixes privately before promoting them.

</details>
