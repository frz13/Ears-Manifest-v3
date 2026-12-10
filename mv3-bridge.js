// Compatibility bridge for the legacy audio engine running in an offscreen
// document. This file uses only chrome.runtime, which is available offscreen.
(() => {
  let requestId = 0;

  // Offscreen documents expose the runtime messaging subset. Cache the static
  // extension metadata here instead of calling getManifest()/reading runtime.id
  // from the legacy audio engine. The manifest key keeps this extension ID stable.
  window.__EARS_EXTENSION_ID = 'nfdfiepdkbnoanddpianalelglmfooik';
  window.__EARS_EXTENSION_VERSION = '1.3.16';
  window.__earsEngineReady = false;
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.__earsPingOffscreen === true) {
      sendResponse({ ready: window.__earsEngineReady === true, error: window.__earsEngineError || null });
      return false;
    }
    return false;
  });

  function request(operation, args, callback) {
    chrome.runtime.sendMessage({
      __earsBridgeRequest: true,
      requestId: ++requestId,
      operation,
      args: args || {}
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('Ears bridge request failed:', chrome.runtime.lastError.message);
        if (typeof callback === 'function') callback(undefined);
        return;
      }
      if (!response || response.ok !== true) {
        if (response && response.error) console.error(response.error);
        if (typeof callback === 'function') callback(undefined);
        return;
      }
      if (typeof callback === 'function') callback(response.result);
    });
  }

  // runtime.sendMessage broadcasts to the other extension contexts, just as
  // the original Manifest V2 background page did. The popup already listens
  // for the original sendWorkspaceStatus/sendPresets/sendCurrentTabStatus
  // messages, so an extra service-worker relay is unnecessary and can race
  // popup initialization.
  window.mv3Broadcast = (message) => {
    try {
      const result = chrome.runtime.sendMessage(message);
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (error) {
      console.warn('Ears: could not broadcast popup state:', error);
    }
  };

  window.mv3StorageSync = {
    get(keys, callback) {
      request('storageGet', { keys }, callback);
    },
    set(items, callback) {
      request('storageSet', { items }, callback);
    },
    remove(keys, callback) {
      request('storageRemove', { keys }, callback);
    }
  };

  window.mv3TabsQuery = (query, callback) => request('tabsQuery', { query }, callback);
  window.mv3TabsGetSelected = (callback) => request('tabsGetSelected', {}, callback);

  window.mv3Windows = { WINDOW_ID_CURRENT: -2 };
  window.mv3WindowsGet = (windowId, callback) => {
    request(windowId === -2 ? 'windowsGetCurrent' : 'windowsGetCurrent', { windowId }, callback);
  };
  window.mv3WindowsUpdate = (windowId, updateInfo, callback) => {
    request('windowsUpdate', { windowId, updateInfo }, callback);
  };

  window.mv3TabCaptureCapture = (options, callback) => {
    request('captureTab', { tabId: options && options.targetTabId }, async (streamId) => {
      if (!streamId) {
        if (typeof callback === 'function') callback(null);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            mandatory: {
              chromeMediaSource: 'tab',
              chromeMediaSourceId: streamId
            }
          },
          video: false
        });
        if (typeof callback === 'function') callback(stream);
      } catch (error) {
        console.error('Ears: could not open the captured tab audio stream:', error);
        if (typeof callback === 'function') callback(null);
      }
    });
  };

  window.mv3InstallListeners = (messageListener, captureStatusListener) => {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message && message.__earsForwardToOffscreen === true) {
        const payload = message.payload || {};
        try {
          // getFFT supplies its own asynchronous response through sendResponse.
          // Other legacy commands are fire-and-forget, so acknowledge them here
          // instead of leaving the service worker's message port unanswered.
          messageListener(payload, sender, sendResponse);
          if (payload.type !== 'getFFT') {
            sendResponse({ ok: true });
          }
        } catch (error) {
          console.error('Ears audio engine command failed:', error);
          sendResponse({ ok: false, error: String(error) });
        }
        return false;
      }
      if (message && message.__earsCaptureStatusChanged === true) {
        if (typeof captureStatusListener === 'function') {
          captureStatusListener(message.info);
        }
        return false;
      }
      return false;
    });
  };
})();
