import test from 'node:test';
import assert from 'node:assert/strict';
test('offline, failed, and successful callbacks settle once', async () => {
  for (let type of ['none', 'poki', 'crazy']) {
    let calls = [],
      ok = false;
    let game = {
      gameplayStart: () => calls.push('start'),
      gameplayStop: () => calls.push('stop')
    };
    let init = async () => {};
    globalThis.PokiSDK = type === 'poki' ? {
      ...game,
      init,
      commercialBreak: () => Promise.reject(),
      rewardedBreak: () => Promise.resolve(ok)
    } : undefined;
    globalThis.CrazyGames = type === 'crazy' ? {
      SDK: {
        game,
        init,
        ad: {
          requestAd(key, c) {
            if (ok) c.adFinished();
            c.adError();
          }
        }
      }
    } : undefined;
    let p = await import('../portal.js?' + type);
    await p.init();
    p.gameplayStart();
    p.gameplayStart();
    p.gameplayStop();
    assert.deepEqual(calls, type === 'none' ? [] : ['start', 'stop']);
    await new Promise(resolve => p.showInterstitial(resolve));
    for (ok of [false, true]) {
      let result = await new Promise(resolve => p.showRewarded(() => resolve(true), () => resolve(false)));
      assert.equal(result, ok && type !== 'none');
    }
  }
});
