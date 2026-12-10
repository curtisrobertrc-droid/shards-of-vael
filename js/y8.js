// Y8 package only. These are local stubs.
// This file does not load a script, image, pixel, or ad network.
window.VAEL_PORTAL = 'y8';
window.Y8 = {
  init() {},
  gameplayStart() {},
  gameplayStop() {},
  commercialBreak(done) { if (typeof done === 'function') done(); },
  rewardedBreak(done) { if (typeof done === 'function') done(false); },
};
