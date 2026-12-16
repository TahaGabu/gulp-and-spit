# Release checks

## Automated and local checks

Run npm test with Node 24. The input-driven tests play all twelve levels without upgrades. The suite also checks fuel propagation, growth cost, boss immunity, daily seeding and simulated portal callbacks.

The local Chrome pass used desktop and touch emulation. Real devices, Firefox, network shaping and live portal dashboards still require separate validation.

## Device matrix

- [ ] iPhone Safari — test a small phone and a notched phone. Rotate during play, show and hide browser controls, tap near the home indicator and check safe areas. Verify one thumb can drag, release, then tap SPIT. Confirm no context menu or pinch zoom.
- [ ] Android Chrome — use a mid-range device. Test simultaneous drag and held SPIT, pointer cancellation, back-to-home, screen lock, resume and audio unlock.
- [ ] Desktop Chrome and Firefox — test WASD, arrows, mouse drag, right-click, Space, Escape and resizing. Check console and network. No requests to non-game origins in standalone mode.
- [ ] Low-end GPU — record 60 seconds on Nova Chain and a long daily run. Track median FPS, worst frame times, memory and draw calls. Check for resolution reduction and fewer shadows when sustained frame time exceeds 20 ms. Target 60 FPS on mid-range phones.
- [ ] Cold load — clear cache, use 4G throttling, measure navigation to responsive Play on three runs. Target under three seconds. Verify animated boot and no audio before input.

## Gameplay

- [ ] First Bite — follow the arrow, swallow three candies and shoot north. Check size cost, wobble, shake, debris, score and the remaining objective. Clear both towers and collect four pieces.
- [ ] Verify a cart penalty, a fuel chain, three-hit desert shields and slower falling chunks in a gravity zone.
- [ ] Test each robot. Ordinary shots fail, missed heavy parcels return and exactly five core hits win.
- [ ] Check timeouts, retries, unlocks, best star retention, every upgrade cap, purchased skins and persistence after reload.
- [ ] Disable storage and reload. The current session should still work. Compare first daily wave on two devices on the same UTC day.
- [ ] Switch tabs and minimize the window with movement held. Timer, movement and audio stop. Return to a paused screen, resume manually and confirm no stuck input.

## Portal preview

- [ ] Run each SDK separately, then omit it and test with an ad blocker. Initialization failure must leave Play available.
- [ ] Check loading completion, start, stop and celebration events. No active gameplay in menus.
- [ ] Verify no ads during active play or levels/waves 1–2. Check advance, retry and cooldown. Confirm audio suspension and no gameplay input throughout ads.
- [ ] Finish, skip, block and reject a rewarded ad. Grant coins once only after success. Allow only one successful revive per attempt. Verify the ordinary retry and advance paths after failure.
- [ ] Test a hidden tab during an ad and browser audio mute before returning. Confirm volume is preserved.

