# Bookmaker Match Stream Viewer

Browser tools for watching bookmaker match streams in fullscreen mode.

## What is included

- Chromium extension for Brave, Google Chrome, and Microsoft Edge.
- Userscript version for Tampermonkey.

## Main features

- Double-click on the stream to enter fullscreen.
- Keyboard shortcut: press `F`, then `S`.
- Works with embedded Winline stream blocks and supported inner player iframes.
- Fallback to opening the player in a separate tab if fullscreen is blocked.

## Project structure

- `winline-fullscreen-extension/` - unpacked browser extension.
- `winline-fullscreen.user.js` - Tampermonkey userscript.

## Install the extension

1. Open the extensions page in your browser.
2. Enable developer mode.
3. Load the folder `winline-fullscreen-extension` as an unpacked extension.

## Install the userscript

1. Install Tampermonkey.
2. Create a new script.
3. Paste the contents of `winline-fullscreen.user.js`.

## Supported browsers

- Brave
- Google Chrome
- Microsoft Edge
