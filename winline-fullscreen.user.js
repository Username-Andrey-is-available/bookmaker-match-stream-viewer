// ==UserScript==
// @name         Winline Fullscreen Stream
// @namespace    local.winline.fullscreen
// @version      1.0.0
// @description  Adds a fullscreen button for Winline embedded streams.
// @match        https://winline.by/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const SELECTORS = {
    iframe: 'iframe[data-t="broadcast-video-iframe"], .broadcast-content-video iframe, iframe[src*="player.ao20.com/aloha/players/"]',
    wrapper: '.broadcast-widget-item-body, .broadcast-content-video, .broadcast-content',
  };

  const CLASS_NAMES = {
    target: 'wlfs-target',
    button: 'wlfs-button',
    ready: 'wlfs-ready',
  };

  injectStyles();
  enhanceExisting();
  observeUpdates();
  bindGlobalHotkeys();

  function injectStyles() {
    if (document.getElementById('wlfs-styles')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'wlfs-styles';
    style.textContent = `
      .${CLASS_NAMES.target} {
        position: relative !important;
        background: #000 !important;
      }

      .${CLASS_NAMES.button} {
        position: absolute !important;
        top: 8px !important;
        right: 8px !important;
        z-index: 2147483647 !important;
        width: 38px !important;
        height: 38px !important;
        border: 0 !important;
        border-radius: 10px !important;
        background: rgba(0, 0, 0, 0.72) !important;
        color: #fff !important;
        cursor: pointer !important;
        font-size: 20px !important;
        line-height: 38px !important;
        text-align: center !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35) !important;
      }

      .${CLASS_NAMES.button}:hover {
        background: rgba(0, 0, 0, 0.88) !important;
      }

      .${CLASS_NAMES.target}:fullscreen,
      .${CLASS_NAMES.target}:-webkit-full-screen {
        width: 100vw !important;
        height: 100vh !important;
        max-width: 100vw !important;
        max-height: 100vh !important;
        inset: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #000 !important;
      }

      .${CLASS_NAMES.target}:fullscreen iframe,
      .${CLASS_NAMES.target}:-webkit-full-screen iframe,
      .${CLASS_NAMES.target}:fullscreen video,
      .${CLASS_NAMES.target}:-webkit-full-screen video,
      .${CLASS_NAMES.target}:fullscreen .broadcast-content-video,
      .${CLASS_NAMES.target}:-webkit-full-screen .broadcast-content-video {
        width: 100% !important;
        height: 100% !important;
        max-width: 100% !important;
        max-height: 100% !important;
      }
    `;

    document.head.appendChild(style);
  }

  function enhanceExisting(root = document) {
    const iframes = root.querySelectorAll(SELECTORS.iframe);
    for (const iframe of iframes) {
      setupIframe(iframe);
    }
  }

  function setupIframe(iframe) {
    if (!(iframe instanceof HTMLIFrameElement)) {
      return;
    }

    const target = iframe.closest(SELECTORS.wrapper) || iframe.parentElement || iframe;
    if (!target || target.classList.contains(CLASS_NAMES.ready)) {
      return;
    }

    target.classList.add(CLASS_NAMES.target, CLASS_NAMES.ready);
    enableIframeFullscreen(iframe);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = CLASS_NAMES.button;
    button.title = 'Fullscreen';
    button.setAttribute('aria-label', 'Fullscreen');
    button.textContent = 'FS';
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openFullscreen(target, iframe);
    });

    target.appendChild(button);
    target.addEventListener('dblclick', () => openFullscreen(target, iframe));
  }

  function enableIframeFullscreen(iframe) {
    iframe.setAttribute('allowfullscreen', '');

    const allow = iframe.getAttribute('allow') || '';
    const parts = allow
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean);

    if (!parts.includes('fullscreen')) {
      parts.push('fullscreen');
    }

    if (!parts.includes('picture-in-picture')) {
      parts.push('picture-in-picture');
    }

    iframe.setAttribute('allow', parts.join('; '));
  }

  async function openFullscreen(target, iframe) {
    enableIframeFullscreen(iframe);

    try {
      if (document.fullscreenElement === target) {
        await document.exitFullscreen();
        return;
      }

      if (target.requestFullscreen) {
        await target.requestFullscreen({ navigationUI: 'hide' });
        return;
      }
    } catch (error) {
      console.warn('Winline fullscreen failed, opening player directly.', error);
    }

    const playerUrl = iframe.src;
    if (playerUrl) {
      window.open(playerUrl, '_blank', 'noopener,noreferrer');
    }
  }

  function observeUpdates() {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) {
            continue;
          }

          if (node.matches?.(SELECTORS.iframe)) {
            setupIframe(node);
            continue;
          }

          enhanceExisting(node);
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function bindGlobalHotkeys() {
    document.addEventListener('keydown', (event) => {
      if (event.repeat || !event.altKey || event.key.toLowerCase() !== 'f') {
        return;
      }

      if (isEditable(event.target)) {
        return;
      }

      const iframe = document.querySelector(SELECTORS.iframe);
      if (!iframe) {
        return;
      }

      const target = iframe.closest(SELECTORS.wrapper) || iframe.parentElement || iframe;
      if (!target) {
        return;
      }

      event.preventDefault();
      openFullscreen(target, iframe);
    });
  }

  function isEditable(node) {
    return !!node && (
      node instanceof HTMLInputElement ||
      node instanceof HTMLTextAreaElement ||
      node instanceof HTMLSelectElement ||
      node.isContentEditable
    );
  }
})();
