# Winline Stream Fullscreen

Chromium extension for Brave, Google Chrome, and Microsoft Edge.

## Install

1. Open the browser extensions page:
   - Brave: `brave://extensions`
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the folder:

   `D:\посмотр матчей с бк\winline-fullscreen-extension`

## Usage

- Open any event page on `https://winline.by/`.
- Wait for the embedded stream to appear.
- Click the `FS` button in the stream block.
- Or double-click the video block.
- Or press `F`, then `S` within about a second.

## Notes

- The extension works both on `winline.by` and inside supported player iframes such as `player.ao20.com`.
- It can switch either the outer stream container or the inner player into fullscreen.
- If fullscreen is blocked by the page or browser policy, the embedded player opens in a new tab as a fallback.
- If Winline changes the page structure, selectors in `content.js` may need adjustment.
