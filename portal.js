// SDK globals must be supplied by the portal before initialization.
let sdk,
  game,
  poki = false,
  playing = false,
  ready = false,
  busy = false,
  block = () => {};
const choice = import.meta.env?.VITE_PORTAL || 'auto';
function call(obj, key, ...args) {
  try {
    Promise.resolve(obj?.[key]?.(...args)).catch(() => {});
  } catch {}
}
export function onAd(fn) {
  block = fn;
}
export function canReward() {
  return ready && !busy && !!(poki ? sdk.rewardedBreak : sdk.ad?.requestAd);
}
export async function init() {
  poki = !!globalThis.PokiSDK && ['auto', 'poki'].includes(choice);
  sdk = poki ? globalThis.PokiSDK : ['auto', 'crazygames'].includes(choice) ? globalThis.CrazyGames?.SDK : null;
  if (!sdk) return;
  try {
    await sdk.init();
    ready = true;
    game = poki ? sdk : sdk.game;
    if (poki) call(sdk, 'gameLoadingFinished');
    if (playing) call(game, 'gameplayStart');
  } catch {
    ready = false;
  }
}
export function gameplayStart() {
  if (!playing) {
    playing = true;
    call(game, 'gameplayStart');
  }
}
export function gameplayStop() {
  if (playing) {
    playing = false;
    call(game, 'gameplayStop');
  }
}
export function happyTime() {
  call(game, 'happyTime', .7);
}
function ad(reward, done, fail) {
  if (!ready || busy) {
    fail();
    return;
  }
  gameplayStop();
  busy = true;
  block(true);
  let ended = false,
    timer = setTimeout(() => end(false), 65000);
  function end(ok) {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    busy = false;
    block(false);
    if (ok) done();else fail();
  }
  try {
    if (poki) {
      Promise.resolve(reward ? sdk.rewardedBreak() : sdk.commercialBreak()).then(v => end(!reward || v === true), () => end(false));
    } else {
      Promise.resolve(sdk.ad.requestAd(reward ? 'rewarded' : 'midgame', {
        adStarted: () => {},
        adFinished: () => end(true),
        adError: () => end(false)
      })).catch(() => end(false));
    }
  } catch {
    end(false);
  }
}
export function showInterstitial(onDone) {
  ad(false, onDone, onDone);
}
export function showRewarded(onReward, onFail) {
  ad(true, onReward, onFail);
}
