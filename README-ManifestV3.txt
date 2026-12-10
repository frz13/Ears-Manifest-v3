Ears Audio Toolkit — Manifest V3
Version: 1.3.16
Minimum Chrome version: 116

Installation:
1. Extract this ZIP into a folder.
2. Open chrome://extensions/ in Chrome.
3. Enable Developer mode.
4. Click "Load unpacked" and select the extracted folder containing manifest.json.

This build runs the Web Audio engine in an Offscreen Document and uses a
Manifest V3 Service Worker for extension APIs. The offscreen engine uses cached
extension metadata instead of runtime.getManifest()/runtime.id, which are not
available in the restricted offscreen runtime surface. Popup state broadcasts,
offscreen readiness handling, and in-popup startup diagnostics are included.
