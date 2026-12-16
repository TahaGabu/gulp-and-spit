# GULP & SPIT

Grow by swallowing small objects. Spend that growth to topple towers, collect enough falling blocks and beat the clock. Every fourth stage pits you against a robot. Aim gold-banded heavy parcels at its red core five times. Missed parcels land back on the board.

## Run

Open dist/index.html for the standalone game, or use Node 24 with npm in this folder.

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

Follow the local URL printed by Vite. Installation needs npm registry access or a populated cache. Production requires WebGL 2 and makes no network requests beyond the local build files. Serve over HTTP for consistent per-origin saves. The build includes Three.js and its MIT notice. No downloaded art, recorded music or hosted fonts are required.

Drag to move. Release to keep your aim and tap SPIT, or hold SPIT while dragging. Desktop also supports WASD, arrows, Space and right-click. Escape pauses. Press Resume after switching tabs.

- Gulp within two seconds of the previous pickup to extend your combo.
- Clear the objective for one star. Earn another with over 40% of the clock left and another for a combo of six.
- Red drums explode into nearby targets. Moving carts take two seconds off the clock on contact. Shoot them to clear the lane.
- Desert towers have three shield charges. Blue lunar zones speed up movement and keep debris airborne longer.
- Daily Challenge uses the UTC start date and wave number. The run continues until a timeout. Retry starts at wave one.
- Coins, upgrades, skins, audio settings, level stars and the highest daily run score stay in localStorage under gulp-v1. Unavailable storage falls back to memory.

## Project layout

| Path | Responsibility |
| --- | --- |
| index.html and vite.config.js | Boot animation, relative asset URLs and standalone export |
| src/main.js | Round lifecycle, menus, rewards and saves |
| src/game/sim.js | Movement, aiming, damage, gravity and pooled particles |
| src/game/view.js | Instanced shapes, canvas textures, camera and quality scaling |
| src/levels/maps.js | Palette, campaign data, seeded placements and daily waves |
| src/ui | Icons, layout, keyboard and pointer input |
| src/audio/sound.js | Web Audio synthesizer and sequencer |
| portal.js | SDK detection, lifecycle and ad callbacks |
| tests | Node simulation and SDK tests |

## Add a level

Append a record inside the levels array in src/levels/maps.js before its closing bracket. Keep saved indices stable by appending. World numbers are 0 for Candy Town, 1 for Desert Ruins and 2 for Space Station.

```js
{ ...map('Twin Moons', 85, 9, [[-5, -6], [5, -6]], [[2, -6]], [4], [[0, -3]]), world: 2 }
```

The positional fields are name, seconds, required chunks, tower coordinates, fuel coordinates, cart lane depths, gravity zone centers and an optional boss flag. Coordinates use [x,z] on a board from −14 to 14. North is negative z. Leave the origin free. Each tower yields up to nine pieces. Boss records use no towers, zero chunks and a final true flag. The level picker reads the array. Run npm test and play the stage on touch before shipping.

## Portal builds

The default auto build checks for PokiSDK first and CrazyGames.SDK second. Supply the appropriate global in the approved host wrapper before the deferred game script executes. No SDK loader is embedded. Without a host SDK the game runs independently with ads hidden. A build switch alone cannot provide a portal session.

Set VITE_PORTAL in the build environment to auto, poki, crazygames or offline. For example, in PowerShell run either build below.

```powershell
$env:VITE_PORTAL = "poki"
npm run build
$env:VITE_PORTAL = "crazygames"
npm run build
Remove-Item Env:VITE_PORTAL
```

Each build replaces dist. Archive one before building another. Gameplay starts on play or resume and stops in menus. Ads are excluded from the first two campaign levels and daily waves on every visit. Eligible interstitials only occur on advance or retry with a 90-second cooldown. Optional rewards double coins on success or grant one 20-second revive. Rejected or missing SDK calls leave normal progress available.

## Submission checklist

- [ ] Run npm test and npm run build from a clean install.
- [ ] Verify the extracted package offline and in the portal preview iframe.
- [ ] Complete TESTING.md including physical devices, slow network and SDK callbacks.
- [ ] Confirm the correct portal global loads before the game. Inspect gameplay events and ad timing in the host dashboard.
- [ ] Capture the icon, cover and loop using STORE_ASSETS.md.
- [ ] Zip the contents of dist with index.html at the root. Include assets and THREE-LICENSE.txt. Keep the archive under 5 MB.
- [ ] Check the listing, audience classification and current platform requirements before submitting.

