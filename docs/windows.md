# Kitewake on Windows

The Windows build runs the bundled game and split media in WebView2. It uses the local virtual host `https://kitewake.local` and needs no web server. The host blocks external navigation and exposes a fixed set of file slots to the game. Browser and Windows saves are independent.

## Build and launch

Use Windows x64 with .NET Framework 4.8, the [WebView2 Evergreen Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/), Node.js 22 or newer, FFmpeg on PATH and the project's npm dependencies. Keep the existing audio bank. For redistribution, extract the [Microsoft.Web.WebView2 NuGet package](https://www.nuget.org/packages/Microsoft.Web.WebView2) and set `WEBVIEW2_SDK` to the directory containing `lib/net462` and `runtimes/win-x64/native`. The development build can also use the WebView2 assemblies bundled with Visual Studio 2022. This machine used version `1.0.2903.40`.

```powershell
npm run desktop
npm run test:desktop
```

The first command prints the path to a new `output/desktop-*/Kitewake.exe`. Keep its DLLs and `game` folder beside it. Each build has a fresh directory so old assets cannot enter the package. The second command compiles a separate test executable, uses a temporary guest profile, starts a course and tests suspension, fullscreen, settings, recovery from a damaged primary file and window close. Never distribute a smoke-test directory.

Use **Settings → Graphics**, **Alt+Enter** or **F11** to switch between borderless fullscreen and a resizable window. The game remembers the window size and mode in `%LOCALAPPDATA%\Kitewake\display.txt`. If a display change prevents startup, close the game and rename that file to restore the defaults.

## Save files

Desktop saves live under `%LOCALAPPDATA%\Kitewake\Profiles\` in a folder named `guest` or the decimal 64-bit Steam ID. If a Steam build cannot identify the player, it shows a guest notice and opens the separate guest profile. Guest saves never merge into an account automatically.

| File | Contents | Sync |
| --- | --- | --- |
| `progress.json` | Versioned progress, records, patches, playtime, rewards and Continue destination | Steam Auto-Cloud for authenticated players |
| `settings.json` | Controls, graphics, accessibility, audio and replay preferences | Local |
| `backup.json` | Latest complete profile with settings | Local |
| `previous.json` | Previous distinct profile | Local |

The host flushes each file to a temporary sibling before replacing the destination. On launch the game checks the primary, mirror and previous version in order. A future save version blocks writes. A failed save displays a warning and can be retried. Copy the entire account directory before manual recovery. **Reset progress** clears backups as well as the current profile. It preserves settings and leaves earned Steam achievements alone.

Ghost recordings stay in local WebView2 storage, scoped by account, course, act and difficulty. A synced best with no matching local recording has no opponent until the player matches or beats that time. Browser profiles use `kitewake.1`, `kitewake.1.backup` and `kitewake.1.previous` on the same origin. Deleting site data clears all three.

## Steamworks setup

**Pending access.** The ordinary desktop build makes no Steam calls. A Steam build requires an assigned App ID, the Steamworks SDK, the standalone WebView2 SDK and an x64 MSVC developer shell. Keep SDKs outside this repository. Set the following environment variables in that shell.

| Variable | Value |
| --- | --- |
| `KITEWAKE_APP_ID` | Kitewake's decimal Steam App ID |
| `STEAMWORKS_SDK` | SDK root containing `public/steam/steam_api.h` and `redistributable_bin/win64` |
| `WEBVIEW2_SDK` | Extracted WebView2 NuGet package root |

```powershell
npm run steam:assets
npm run desktop:steam
```

The assets command requires Chrome and works before an App ID is assigned. It exports the definitions CSV, English localization CSV and 98 square 256-pixel PNGs to `output/steam-assets/`. The 49 case-sensitive API names come directly from [the patch list](../game/patches.js). In [Steamworks Bulk Import/Export](https://partner.steamgames.com/doc/features/achievements/ach_guide), select the two current CSVs together with the icons. Check that the preview shows 49 client achievements, including ten secrets. Review the changes before saving. Keep the export files out of the game depot.

The Steam build compiles the native adapter against Valve's headers, validates the active App ID and isolates each account. The client submits newly earned patches and reconciles saved patches on launch. A failed or missing store callback leaves unlocks queued for retry. An account change ends the session. Steam Overlay activation and Windows power events pause play. The build does not upload, publish or create a Steam app.

### Auto-Cloud

Configure one [Steam Auto-Cloud root](https://partner.steamgames.com/doc/features/cloud). The proposed quota leaves space beyond the game's 1 MiB file limit.

| Setting | Value |
| --- | --- |
| Byte quota per user | `2097152` |
| Number of files allowed per user | `1` |
| Root | `WinAppDataLocal` |
| Subdirectory | `Kitewake/Profiles/{64BitSteamID}` |
| Pattern | `progress.json` |
| Recursive | Off |

Keep guest saves, backups, WebView2 data and display options outside the sync pattern. Configure a private launch using `Kitewake.exe`. Do not ship `steam_appid.txt`.

## Release checks

- Run `npm test`, `npm run build`, `npm run browser`, `npm run pages`, `node tests/pages.js --local` and `npm run test:desktop`.
- Test the native unlock queue from an x64 MSVC developer shell with `cl.exe /nologo /std:c++17 /EHsc /Fo:output\steam-queue.obj /Fe:output\steam-queue.exe tests\steam-queue.cpp` followed by `.\output\steam-queue.exe`. It uses a simulated stats service.
- Follow the [controller route](controller-qa.md) and [campaign test](campaign-testing.md). Check the actual build on the target display. Verify Alt+Tab, Steam Overlay, suspend, resume, monitor removal, output-device changes and vibration with a physical controller.
- On a private Steam build, earn a patch, restart and check that Steam shows it once. Repeat offline, reconnect and check catch-up. Test a second account and a disconnected client.
- Synchronize progress from PC A to B and back. Verify the wallet, Continue, records and patches. Change resolution on B and confirm A retains its own settings. Check a missing ghost, disabled sync, conflicting offline progress and a reset on disposable test profiles.
- Before release, verify installation on a clean PC, the WebView2 Runtime prerequisite, licenses for the included dependencies, and all Steamworks settings. Live Steam, physical controllers and real system sleep remain pending.
