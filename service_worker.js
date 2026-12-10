// Manifest V3 service worker for Ears Audio Toolkit.
// Chrome extension APIs stay in the service worker; Web Audio runs offscreen.

let creatingOffscreenDocument = null;
let offscreenReady = false;
let offscreenStartError = null;
const offscreenReadyWaiters = new Set();

function settleOffscreenReady(error = null) {
  if (error) {
    offscreenReady = false;
    offscreenStartError = String(error);
  } else {
    offscreenReady = true;
    offscreenStartError = null;
  }

  for (const waiter of offscreenReadyWaiters) {
    clearTimeout(waiter.timer);
    if (error) waiter.reject(new Error(String(error)));
    else waiter.resolve();
  }
  offscreenReadyWaiters.clear();
}

async function waitForOffscreenReady() {
  if (offscreenReady) return;
  if (offscreenStartError) throw new Error(offscreenStartError);

  // Register before pinging. The offscreen document may finish initializing
  // while the ping response is in flight; registering afterwards can miss the
  // one-time ready event and leave every popup command waiting until timeout.
  let waiter;
  const readyPromise = new Promise((resolve, reject) => {
    waiter = { resolve, reject, timer: null };
    waiter.timer = setTimeout(() => {
      offscreenReadyWaiters.delete(waiter);
      reject(new Error('The offscreen audio engine did not become ready within 15 seconds.'));
    }, 15000);
    offscreenReadyWaiters.add(waiter);
  });

  try {
    const ping = await chrome.runtime.sendMessage({ __earsPingOffscreen: true });
    if (ping && ping.ready === true) settleOffscreenReady();
    else if (ping && ping.error) settleOffscreenReady(ping.error);
  } catch (_) {
    // The readiness event below is authoritative when the document is still
    // loading and has not installed its ping listener yet.
  }

  if (offscreenReady) return;
  // When startup failed, settleOffscreenReady has already rejected this
  // promise; return it so the rejection is observed by the caller.
  return readyPromise;
}

async function hasOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL('offscreen.html')]
  });
  return contexts.length > 0;
}

async function ensureOffscreenDocument() {
  if (!(await hasOffscreenDocument())) {
    offscreenReady = false;
    if (!creatingOffscreenDocument) {
      creatingOffscreenDocument = chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['USER_MEDIA', 'AUDIO_PLAYBACK', 'LOCAL_STORAGE'],
        justification: 'Capture and process the active tab audio with the Web Audio API.'
      }).finally(() => {
        creatingOffscreenDocument = null;
      });
    }

    await creatingOffscreenDocument;
  }

  await waitForOffscreenReady();
}

async function handleBridgeRequest(message) {
  const args = message.args || {};

  switch (message.operation) {
    case 'tabsQuery': {
      const query = { ...(args.query || {}) };
      // A service worker has no current-window context. The last focused
      // browser window is the window from which the extension popup was opened.
      if (query.currentWindow) {
        delete query.currentWindow;
        query.lastFocusedWindow = true;
      }
      return await chrome.tabs.query(query);
    }

    case 'tabsGetSelected': {
      const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      return tabs[0] || null;
    }

    case 'windowsGetCurrent':
      return await chrome.windows.getLastFocused();

    case 'windowsUpdate': {
      let windowId = args.windowId;
      if (windowId === -2) {
        const current = await chrome.windows.getLastFocused();
        windowId = current.id;
      }
      return await chrome.windows.update(windowId, args.updateInfo || {});
    }

    case 'storageGet':
      return await chrome.storage.sync.get(args.keys ?? null);

    case 'storageSet':
      await chrome.storage.sync.set(args.items || {});
      return true;

    case 'storageRemove':
      await chrome.storage.sync.remove(args.keys);
      return true;

    case 'captureTab': {
      if (!Number.isInteger(args.tabId)) {
        throw new Error('No active tab is available for audio capture.');
      }
      return await chrome.tabCapture.getMediaStreamId({ targetTabId: args.tabId });
    }

    case 'broadcastToPopup': {
      // A popup is not guaranteed to be open. Ignore that case; state is
      // reconstructed by getFullRefresh when the popup opens next time.
      try {
        await chrome.runtime.sendMessage({
          __earsPopupUpdate: true,
          payload: args.message
        });
      } catch (_) {}
      return true;
    }

    default:
      throw new Error(`Unknown Ears bridge operation: ${message.operation}`);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Popup -> offscreen document. This explicit relay ensures the offscreen
  // page exists before the first message is sent and preserves request replies.
  if (message && message.__earsToOffscreen === true) {
    (async () => {
      await ensureOffscreenDocument();
      const response = await chrome.runtime.sendMessage({
        __earsForwardToOffscreen: true,
        payload: message.payload
      });
      if (response === undefined) {
        throw new Error('The offscreen audio engine did not respond to the command.');
      }
      sendResponse(response);
    })().catch((error) => {
      console.error('Ears: unable to forward message to audio engine:', error);
      sendResponse({ ok: false, error: String(error) });
    });
    return true;
  }

  // The final offscreen script sends this only after bg.js has registered its
  // runtime listener and initialized the audio engine.
  if (message && message.__earsOffscreenReady === true) {
    if (message.ready === true) {
      settleOffscreenReady();
      sendResponse({ ok: true });
    } else {
      const error = message.error || 'The offscreen audio engine failed during initialization.';
      settleOffscreenReady(error);
      sendResponse({ ok: false, error: String(error) });
    }
    return false;
  }

  // Offscreen audio engine -> service worker, for APIs unavailable offscreen.
  if (message && message.__earsBridgeRequest === true) {
    handleBridgeRequest(message)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error) => {
        console.error('Ears bridge error:', error);
        sendResponse({ ok: false, error: String(error) });
      });
    return true;
  }

  // The audio engine exports preset data through chrome.downloads because
  // downloads is not available in an offscreen document.
  if (message && message.type === 'exportPresetsData') {
    const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(message.data || '{}')}`;
    chrome.downloads.download({
      url: dataUrl,
      filename: 'EarsAudioToolkitPresets.json',
      saveAs: true
    }).then((downloadId) => sendResponse({ ok: true, downloadId }))
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  // No action is needed for state updates sent by the offscreen document.
  return false;
});

// The tabCapture status event belongs in the service worker in MV3.
chrome.tabCapture.onStatusChanged.addListener((info) => {
  chrome.runtime.sendMessage({
    __earsCaptureStatusChanged: true,
    info
  }).catch(() => {
    // The offscreen document may not exist when Chrome reports unrelated tabs.
  });
});

chrome.runtime.onInstalled.addListener(() => {
  // The offscreen document is created lazily when the popup first sends a
  // command; no persistent hidden page is needed during installation.
});
