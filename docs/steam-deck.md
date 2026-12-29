# Kitewake for Steam Deck

**Experimental Linux x64 preview.** The native launcher uses Electron to run the same WebGL 2 game as the Windows edition. The preview requires no Steamworks account, Proton, WebView2 or .NET. It uses a local guest save. SteamOS hardware testing, Steam achievements, Steam Cloud and a Valve rating are pending.

## Try it on Deck

1. Copy `Kitewake-Deck-Preview.tar.gz` to the Deck. In Desktop Mode, extract the whole archive in your home folder on a Linux filesystem.
2. Open a terminal in the extracted `Kitewake-Deck` folder. With Python 3 and internet access, run `python3 Prepare-Kitewake`. This one-time step verifies the pinned Electron ZIP against the official release checksum and creates `linux-x64` beside the script. It installs no system packages. If preparation already succeeded, skip this step.
3. Right-click **linux-x64/kitewake** in Dolphin and choose **Add to Steam**. Keep the executable and its libraries together. Leave forced compatibility off. Return to Gaming Mode.
4. Launch from the library. Complete the [hardware checks](deck-testing.md) using the default layout first. If necessary, select Steam Input's Gamepad template. Record whether this was required.

The **full offline archive** `Kitewake-Linux-x64.tar.gz` already includes the runtime. Extract it, add `Kitewake/kitewake` to Steam and skip preparation. This is the format for hardware testing without network access. The preview setup script does not belong in a Steam depot.

For a quick layout check without installing Electron, open `Kitewake-Deck.html` in an installed WebGL 2 browser such as Chrome. All game media is embedded. Browser saves stay with that browser and file location. A browser may require a click for audio, fullscreen or controller access. This test cannot establish Gaming Mode compatibility.

## Defaults and recovery

- The host looks for `SteamDeck=1` or a Jupiter/Galileo product name. Add `--handheld` to the Linux launch options to force handheld mode on a test PC.
- First launch on Deck uses fullscreen, gamepad prompts, Auto resolution and shadows off. Existing settings override those defaults. Switching between gamepad, touch and keyboard updates the controls. A stable 30–50 FPS cap need not lower resolution. Irregular frames or prolonged slowdown still trigger scaling.
- Linux stores guest progress, local settings and backups under `$XDG_CONFIG_HOME/Kitewake/Profiles/guest`, normally `~/.config/Kitewake/Profiles/guest`. Ghosts use the local Electron profile. Rename `display.json` in the Kitewake configuration folder with the game closed to restore default window settings.
- The preview has one guest profile per Linux user. Two Steam accounts on the same Linux user would share that guest profile. Do not enable Auto-Cloud against this folder. Keep guest progress separate from the per-account Windows profiles.
- If startup fails, launch `./kitewake` from the package directory in a terminal and record the error. Check execute permissions, graphics support, installed libraries and sandbox support. Keep Chromium sandboxing enabled.

## Rebuild from source

Use Node.js 22 or newer, npm dependencies, FFmpeg, Python 3 and the checked-in audio bank. Run from the project root. Choose one of the first two commands. Each prints a new output directory.

| Command | Result |
| --- | --- |
| `npm run deck` | Local app and preview kit, no downloads |
| `npm run desktop:linux` | Downloads the runtime at build time, verifies it, packages Linux x64 and checks depot contents |
| `npm run build` | Offline browser editions including the handheld HTML |
| `npm run test:deck` | Simulated gamepad tests on the offline HTML at 1280×800 and 1280×720 |
| `npm run test:electron -- output/deck-ABC123/app` | Smoke test in a separate local Electron process and disposable profile. Set `KITEWAKE_ELECTRON` to the unpacked development runtime executable. Replace the example app path. |
| `npm run steam:depot -- --platform linux --content output/deck-ABC123/linux-x64 --check` | Read-only depot validation on a prepared Linux build |

[The Linux packager](../tools/linux.py) pins [Electron 44.13.3](https://github.com/electron/electron/releases/tag/v44.13.3). For a disconnected build, set `KITEWAKE_ELECTRON_CACHE` to a directory with both official files, `electron-v44.13.3-linux-x64.zip` and `SHASUMS256.txt`. Never build a depot from the Windows QA runtime. Use the tar archive for transfers so the executable bits survive.

The manual [Linux build workflow](../.github/workflows/deck.yml) builds an archive on Ubuntu, checks the depot, and runs the app under a virtual display. It has no Steam credentials or deploy step. A passing virtual display test says nothing about Deck performance.

## Before offering Linux on Steam

Implement authenticated account selection and Steam callbacks on Linux, then configure a matching Linux Auto-Cloud root and test Windows → Deck → Windows sync. Validate the release runtime and licenses, offline launch, clean install, upgrade, rollback, input, overlay, suspend and resume. Keep a working Windows build available. Only enable the Linux launch option after these checks pass.
