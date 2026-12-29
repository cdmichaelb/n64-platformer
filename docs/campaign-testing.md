# Continuous campaign test

Run `npm run build` first. The runner opens the offline build in an isolated Chrome profile. It leaves player saves untouched. Run one mode at a time.

| Command | Scope |
| --- | --- |
| `npm run test:campaign` | Fast progression check at 832×468. Advances two extra simulation seconds per gameplay frame. |
| `npm run benchmark` | 1920×1080 viewport. At 40% of each course, switch to normal speed, warm up for one second and measure three seconds of play. Accelerate the remaining gameplay. |
| `node tests/campaign.js --realtime` | 1920×1080 viewport, normal clock throughout. Allow about 53 minutes. |

Each pass skips the opening movie, starts at Bellwind Bay and uses **Next** through Little-Big Picnic Act 2. Route scripts provide inputs for every physics tick. The runner never reloads, seeds a save, uses Debug or moves Pip directly. It watches the homecoming, credits and extended ending through to the summary and returns to the festival map.

The test checks all 24 Normal clears, every checkpoint, every coin and all 72 kites with no falls or hits. After each bell it reads the saved profile, verifies the backup matches and checks the next unlock, Continue destination, cumulative playtime, wallet, records and local ghost keys. It also checks that the renderer releases geometry from old courses after two transitions.

## Testing another GPU on Windows

Run `pwsh -NoProfile -File tests/display-adapters.ps1` to list the adapters for this boot. In PowerShell, set `$env:KITEWAKE_ADAPTER_LUID` to the desired adapter's `high,low` value, run `node tests/campaign.js --benchmark` and clear the override with `Remove-Item Env:KITEWAKE_ADAPTER_LUID`. Only Chrome launched by the test gets the adapter argument. No Windows graphics settings change.

Match the device name and hexadecimal ID in the runner's WebGL output to the requested device. If they differ, Chrome selected a fallback. The report filename includes the requested adapter numbers, while the `gpu` field identifies the renderer actually used.

## Reading results

Each passing run writes `output/campaign-fast.json`, `output/campaign-benchmark.json` or `output/campaign-realtime.json`. Keep the report alongside the exact build. It includes a build hash, Chrome version, GPU, course times, draw counts and geometry counts. First-frame latency runs from the play button click to the first gameplay draw.

Timed reports give per-course frame intervals in milliseconds, average FPS, intervals over 25 ms and the actual render sizes used by Auto. Inspect the slowest courses and their 95th and 99th percentiles. At 60 FPS each frame has about 16.7 ms. A high average can hide stalls. Check whether resolution dropped during the sample before reporting native 1080p.

Frame intervals measure the time between JavaScript frames after draw submission in headless Chrome. They exclude menus and celebrations. They do not measure physical display presentation. A passing route test alone makes no FPS guarantee. For a release decision, repeat the real-time pass on the intended minimum PC and check the packaged game on that display with a physical controller.

## Results from 24 December 2026

Both sampled runs used the same Windows PC and Chrome `159.0.8154.113` with ANGLE Direct3D 11. WebGL identified the selected GPU in each run. The offline HTML had SHA-256 `f488789eac1ab0a9ae9dfbd3314058e580539136776a4bee50d5ee53eff60e14`.

Each GPU ran the entire campaign with 24 three-second timing windows, about 72 seconds of normal-speed sampling. Every timed frame used 1920×1080 with shadows on. The percentile columns show the worst individual course's percentile.

| GPU | Intervals | Course mean FPS | Highest p95 | Highest p99 | Longest interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Intel(R) Graphics `0x00007D67` | 11,798 | 159.99–165.04 | 7.4 ms | 10.3 ms | 29.9 ms |
| NVIDIA GeForce RTX 5090 `0x00002B85` | 11,831 | 163.88–165.04 | 6.8 ms | 7.5 ms | 27.2 ms |

Each GPU had one interval over 25 ms, both in Sporelight Hollow. The renderer reported 389 geometries near the last bell in both runs. First gameplay draws after clicking Play or Next took 40.1–270.4 ms on Intel and 29.4–202.3 ms on NVIDIA.

### Full real-time run on Intel graphics

The full run took **52 minutes 8 seconds** in one Chrome session, including 2,996.975 seconds on the race clock. The route scripts provided only gameplay inputs. All 24 Normal courses ran at normal speed with shadows on. Auto held 1920×1080 throughout. The test PC also ran other checks during parts of this run.

| Measure | Result |
| --- | ---: |
| Gameplay frame intervals | 490,278 |
| Within the 16.67 ms budget | 99.967% |
| Over budget | 161 |
| Over 25 ms | 39 |
| Slowest course average | 121.23 FPS |
| Highest course p95 / p99 | 10.2 / 12.8 ms |
| Longest gameplay interval | 53.9 ms |
| Longest wait for first gameplay draw | 268.5 ms |

Sporelight Hollow had the longest single interval. Moonlit Manor Act 2 accounted for 88 of the 161 over-budget intervals. Recheck these courses on the minimum target PC and in the packaged game. The renderer finished with 390 geometries. The highest course-end count was 873, down from 4,257 before limiting the cache.

Both this run and a fast pass used offline HTML SHA-256 `cc83965f382f383c863cf49092bba8fa8bb55c75fa94fe750c18d306e5694021`. After adding graphics-context recovery and a Windows close handler, another fast pass succeeded on `58fb2ce6ca614f886304393255d1eacc0d3bc3c3a50ccbe1441847f62f150f78`. The final build also passed all 18 browser suites, including an induced graphics-context loss and restore.

All five runs completed 24 courses in a single session each, crossing 274 checkpoints and collecting 12,043 coins and 72 kites. Each saved 24 ghost keys, verified matching progress backups at all 24 bells and reached the festival map after the extended ending.
