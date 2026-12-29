# Kitewake on Steam Deck

**Hardware checks pending.** Test the [Linux preview](steam-deck.md) in SteamOS Gaming Mode. Each Linux user has one local guest save. Record any Windows/Proton runs separately. Valve assigns the [Deck compatibility rating](https://partner.steamgames.com/doc/steamhardware/compat).

## Controls

Try the default layout first. Record failures before switching to the Steam Input **Gamepad** template. Kitewake reads standard gamepad buttons.

| Where | Deck controls |
| --- | --- |
| Menus | D-pad or left stick to move, A to select, B to go back. Right stick scrolls. |
| Movies | B skips. A selects. X pauses the ending or credits. |
| Map | Left/right on Play chooses an island. L1/R1 change pages. Y cycles difficulty. Menu opens Settings. |
| Collections | View opens Wardrobe, X opens Kites, RS opens Patches. LS opens the map radio. |
| Course | Move with the left stick or D-pad. Hold A for height, press again to double jump. X or R1 dashes. L2 toggles sound. |
| Pause | Menu pauses or resumes. **B ends the run** and returns to the map. |

On-screen Start means Menu and LB/RB mean L1/R1. LS/RS without an arrow mean stick clicks.

## Hardware test

Run each check **handheld at 1280×800** and **docked at 1280×720** with an external pad. Record build, model, SteamOS version, controller, layout, refresh rate, FPS cap and power settings.

- [ ] Launch offline with a fresh profile. Confirm fullscreen, Auto resolution and shadows off. Start with sound using only the pad.
- [ ] Read prompts, HUD, subtitles and results without zoom. Check focus on every Settings tab. Rebind Jump, test and restore it.
- [ ] Finish Bellwind Bay. Collect a kite, bank coins, quit and relaunch. Verify Continue, wallet and collection.
- [ ] Open the Steam overlay, then test sleep and wake during a jump and a movie. Check the timer, audio and held buttons. The run must wait for Resume.
- [ ] Disconnect the active external pad while moving. Check for pause. Reconnect with A held, release, then resume. Dock and undock while playing. Check focus, audio output and screen fit.
- [ ] Use the performance overlay during Sporelight Hollow and Moonlit Manor Act 2. Record sustained FPS, frame-time spikes and where they occur. Check the rendering size in Graphics. Target 60 FPS and flag sustained drops below 30 FPS on defaults.

Use the [controller checklist](controller-qa.md) for more inputs. `npm run test:deck` checks simulated controls and layout in Chrome. Hardware performance, Steam Input and real sleep require a Deck.
