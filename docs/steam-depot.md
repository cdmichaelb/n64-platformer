# SteamPipe previews

Use `tools/steam-depot.js` to check an unpacked Kitewake build and prepare a local [SteamPipe preview](https://partner.steamgames.com/doc/sdk/uploading). The tool works offline. It never invokes SteamCMD, collects credentials, uploads content or sets a branch live.

## Check a build

Point `--content` at the exact directory containing the executable. Replace the example paths below with the directories printed by the packager. The `--check` flag reads files without writing a preview or requiring IDs.

```powershell
node tools/steam-depot.js --platform windows --content "output/desktop-ABC123" --check
node tools/steam-depot.js --platform linux --content "output/deck-ABC123/linux-x64" --check
node --test tests/steam-depot.test.js
```

| Package | Checks |
| --- | --- |
| Windows x64 | Retail GUI executable, WebView2 assemblies and native loader. A Steam build must also reference `KitewakeSteam.dll` and include both that adapter and `steam_api64.dll`. Only the Steam build can generate a Windows preview. |
| Linux x64 | ELF executable named `kitewake`, Electron runtime, licenses, English locale, app icon, main process, preload and save code. The executable must be runnable when checked on Linux. **Experimental and local only.** The Linux host has no Steamworks bridge. |
| Both | Check the module referenced by the game page and the audio assets referenced by the module. Compare content hashes against bundle and asset names. Reject unexpected files, empty files, symbolic links, junctions and stale assets. |

Use a fresh build for each platform. Keep development files such as `steam_appid.txt`, symbols, SDKs, credentials, achievement exports and store art outside the build. Checks cover package layout and basic headers. They cannot verify binary provenance, discover secrets inside an allowed file, install prerequisites or prove that a game launches.

## Stage a preview

Build Windows with [the Steam SDK setup](windows.md#steamworks-setup) and `npm run desktop:steam`. Set `KITEWAKE_APP_ID` to the same App ID used for that build. Set `KITEWAKE_DEPOT_ID` to the Windows [depot ID](https://partner.steamgames.com/doc/store/application/depots) assigned in Steamworks. Both must be positive 32-bit decimal integers. The tool also accepts `--app-id` and `--depot-id` to override the environment. It cannot check the assignment in Steamworks or read the App ID compiled into the adapter.

```powershell
node tools/steam-depot.js --platform windows --content "output/steam-ABC123"
```

The command prints the path to `app_build_<AppID>.vdf` inside a fresh `output/steampipe-windows-*` directory. Keep the generated directory together.

| Entry | Purpose |
| --- | --- |
| `app_build_<AppID>.vdf` | Selects one depot. Always sets `"Preview" "1"` and omits `SetLive`. |
| `depot_build_<DepotID>.vdf` | Maps each checked file individually into its original folder. |
| `content/` | Contains only copies of the checked files. |
| `manifest.json` | Records IDs, platform, Steam integration status, file sizes and SHA-256 hashes. |
| `cache/` | Reserved for SteamPipe logs and manifests. |

For an experimental Linux preview, use `--platform linux` with its own Linux depot ID and an unpacked Linux build. Keep it local until the runtime, controller route, suspend and resume, saves and Steam integration have been tested on hardware.

Before a separate upload, compare SteamPipe's preview file list with `manifest.json`. Confirm the correct operating system, developer package, store package and executable launch option for the depot. Test a clean private install, update and rollback. Check the Windows WebView2 Runtime and .NET Framework 4.8 prerequisites, account switching, achievements, overlay and [Auto-Cloud](windows.md#auto-cloud) through the Steam client.
