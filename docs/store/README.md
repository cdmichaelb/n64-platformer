# Kitewake on Steam

[English listing](listing.md) · [Content Survey draft and rights inventory](rights.md) · [Windows setup](../windows.md) · [Controller checks](../controller-qa.md)

These files prepare the page locally. Uploads, partner settings, submission and publication are separate steps in Steamworks.

## Page settings

| Field | Proposed entry |
| --- | --- |
| Name and mode | Kitewake · Single-player |
| Genre and tags | Action · Platformer, Side Scroller, 2.5D, Collectathon, Colorful, Cute, Singleplayer |
| Language | English interface, voices and subtitles. The game has dialogue subtitles. Check all important nonverbal cues before claiming full captions. |
| Player options | Keyboard and gamepad controls, remapping, adjustable dead zone, reduced motion, dialogue text and separate audio levels. Check each on the packaged build before marking Steam feature boxes. |
| Platforms | Select only platforms that pass clean installation and gameplay tests. Record verified OS, CPU, RAM, GPU, storage and runtime requirements. Treat Steam Deck compatibility as pending until the release build is tested and Valve assigns a rating. |
| Steam features | The 49 in-game patches and local personal ghosts are game features. Check achievements, Steam Cloud and full controller support separately on the submitted builds before claiming them. Ghosts are local. |
| Publisher decisions | Confirm developer and publisher display names, support contact, price or free release, territories and release window. The credits currently use cdmichaelb. Browser progress and desktop progress are separate. |

## Generate artwork

From the repository root with project dependencies installed, use Node.js 22 or newer and Chrome with WebGL 2. The renderer bundles a separate scene in memory. It does not open the game, load a profile or require a Steam App ID.

```powershell
node tools/store-art.js
```

Open `output/store-art/preview.jpg` to review framing, including the 120-pixel search preview. The contact sheet is for review only. Upload the individual files from `output/store-art/` to their matching slots.

| Slot | File | Pixels |
| --- | --- | --- |
| Store header | `store/header.png` | 920 × 430 |
| Store small | `store/small.png` | 462 × 174 |
| Store main | `store/main.png` | 1232 × 706 |
| Store vertical | `store/vertical.png` | 748 × 896 |
| Page background, optional | `store/background.png` | 1438 × 810 |
| Library capsule | `library/capsule.png` | 600 × 900 |
| Library header | `library/header.png` | 920 × 430 |
| Library hero | `library/hero.png` | 3840 × 1240 |
| Library logo | `library/logo.png` | 1280 × 326 |
| Shortcut icon | `icons/shortcut.png` | 512 × 512 |
| App icon | `icons/app.jpg` | 184 × 184 |

The [scene](scene.js) uses the game’s Three.js geometry, lighting, ocean shader and SVG wordmark. The header uses the same framing in both slots. Keep the hero text-free. Position the transparent logo near the lower left in Steam’s preview and check cropping at multiple widths. The generator checks the decoded dimensions and transparent logo corner.

The desktop builds can use [Kitewake.ico](Kitewake.ico) and [Kitewake.png](Kitewake.png) directly. After an icon design change, run `node tools/store-art.js --refresh-icons` to replace both source icons and regenerate the store files. Run `node --test tests/store-art.test.js` to validate the icons without a browser. Inspect the changes before committing.

## Stage the trailer and screenshots

The trailer project and master exports are **local files under the ignored `output/` directory**. Preserve them in a separate private backup. On a fresh clone, restore the two exports below before running the staging command. The artwork renderer works independently of the trailer.

```powershell
pwsh -NoProfile -File docs/store/stage-media.ps1
```

PowerShell 7 and `ffprobe` are required. This checks the master’s streams and extracts the original PNGs from `output/Kitewake-Trailer-Extras.zip` to `output/store-art/screenshots/`. It leaves both source files intact. Compare the printed SHA-256 hashes with this reviewed set before reusing it.

| Source | SHA-256 |
| --- | --- |
| `output/Kitewake-Gameplay-Trailer.mp4` | `4D6CD029A1C0B80F6D679580ACD7E4DE9D567E09835197D7877C9CFD0A109DEE` |
| `output/Kitewake-Trailer-Extras.zip` | `E43E8F3C6E50F6A7D8E770A3FEE9D1AE703898FC10819535CAAEC96197F61269` |

Use **Race the Wind** as the trailer title. The 54.4-second master has 1920 × 1080 H.264 video at 60 fps and 48 kHz stereo AAC audio. Confirm the final cut is primarily player-perspective gameplay before choosing the Gameplay category. Keep Steam’s automatic thumbnail or use a frame from the actual video. Check playback after processing.

The eight screenshots are 1920 × 1080, with the in-game HUD. Lead with **Bellwind Bay** for the kite jump, **Neon Overdrive** for the dash, **Cinderfall Caldera** for the collapsing path and **Frostbell Pass** for a personal ghost race. Follow with Little-Big Picnic, Moonlit Manor, Coral Cathedral and Dragon Crown. Compare the captures to the shipping build before upload. Review suitability for all ages and flag at least four qualifying screenshots.

Keep the trailer, screenshots, marketing art, partner CSVs and documentation out of the game depot. Complete the [rights review](rights.md) before submitting the store page.

## Assemble a private review archive

After generating the art and staging the footage, run `npm run steam:assets` without an App ID and `python tools/steam-materials.py`. This collects the 11 graphics, eight screenshots, trailer, English copy, rights review, preview sheet and complete achievement export in a fresh `Kitewake-Steam-Materials.zip`. It verifies the ZIP and includes a SHA-256 inventory. Review the drafts locally. Only use individual files in their respective partner slots.

## Valve references

[Written descriptions](https://partner.steamgames.com/doc/store/page/description) · [Store images and screenshots](https://partner.steamgames.com/doc/store/assets/standard) · [Library artwork](https://partner.steamgames.com/doc/store/assets/libraryassets) · [Icons](https://partner.steamgames.com/doc/store/assets/community) · [Artwork rules](https://partner.steamgames.com/doc/store/assets/rules) · [Trailers](https://partner.steamgames.com/doc/store/trailer)
