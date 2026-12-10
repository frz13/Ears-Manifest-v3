// This script runs after bg.js. Report the actual engine initialization result,
// rather than marking the document ready just because the HTML finished loading.
const ready = window.__earsEngineReady === true;
chrome.runtime.sendMessage({
  __earsOffscreenReady: true,
  ready,
  error: window.__earsEngineError || null
}).catch((error) => console.error('Ears: could not report offscreen readiness:', error));
