# Physical controller release check

Use one pad per run except for the handoff check. Repeat with an Xbox controller and a PlayStation controller, wired and wireless where supported. Record the build, OS, controller model, connection, Steam Input setting, display mode and any failed step. Mark untested combinations **pending**.

## Record a browser run

From the repository root with Chrome installed, run

```sh
npm run build
node tests/controller-physical.js
```

Chrome opens a temporary profile. Press a button with the game focused so the browser can expose the controller. Close the test window when done. The temporary save is discarded. The time-stamped JSON in `output/` lists gamepad IDs, reported mapping, observed inputs, missing controls, screen changes, disconnects and errors. Check the report before sharing device IDs. Each report groups identical controller models together.

For a standard mapping, expect `b0` through `b15` and both directions of axes `a0` through `a3`. Move each stick beyond 70% in all four directions. The guide button is optional. A reported vibration actuator only indicates that Chrome exposed a motor. Confirm the actual vibration by hand.

The browser recorder measures coverage. Repeat the route directly in the packaged Steam build, with a disposable test account. Verify controller-only startup, audio, screen changes and relaunch there. Browser autoplay and fullscreen permissions can differ from the desktop build.

## Route

| Step | Pass condition |
| --- | --- |
| Boot and menus | Skip the intro. Use the D-pad and left stick to reach every title choice. Open Extras, Credits and Settings, then return. Confirm input fires once per press and focus stays visible at 720p and 1080p. |
| Settings | Visit each tab. Change every mixer slider, captions, reduced motion, difficulty, shadows and display mode. Test both bumpers, triggers and stick clicks. Right stick scrolls long lists. |
| Controls | Adjust dead zone. Both sticks center without drift. Rebind jump, dash and restart, verify a swap, cancel with a long B press and try a short B assignment. Restore defaults and verify them. |
| Bellwind Bay | Start with A held and verify Pip waits. Move slowly and at full speed, jump, double jump, dash and pause. Verify vibration at a dash and bell, then at zero strength. Confirm Resume, Restart and World map all work. |
| Disconnect | Unplug the active controller while moving or vibrating. Check immediate pause, stopped rumble, frozen timer and keyboard fallback. Reconnect with Start and A held. Release and press again to resume. Repeat during a binding capture, during a Bluetooth dropout and with a second controller present. Unplugging an idle pad must leave play uninterrupted. |
| Focus and power | Hold movement while using Alt+Tab, minimize and restore, then test sleep and wake. Repeat during a movie. While away, audio stops and timers stay still. On return a run waits for Resume. No stuck controls, skipped movie or overlapping music. Check the Steam Overlay separately. |
| Progress | Ring the bell. Visit results, patches, wardrobe, kites, radio and the next island. Verify act selection on a split stage. On a completed save, check the ending, records, cheats and credits. Test canceling the reset prompt. Quit and relaunch to verify Continue and saved settings. |

Keep failed steps and missing inputs open until reproduced and retested on the same hardware. The automated `tests/controller.js`, `tests/rebinding.js`, `tests/feedback.js` and `tests/interruptions.js` use simulated gamepads.
