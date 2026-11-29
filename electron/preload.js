// electron/preload.js
// Secure Context Isolation Preload for UniRide Desktop

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('unirideDesktop', {
  isDesktop: true,
  platform: process.platform,
  version: '1.0.0'
});
