(function () {
  'use strict';

  const SELECTORS = {
    embeddedIframe: 'iframe[data-t="broadcast-video-iframe"], .broadcast-content-video iframe, iframe[src*="player.ao20.com/aloha/players/"], iframe[src*="cdnvideo.ru"], iframe[src*="ao20.com"]',
    embeddedWrapper: '.broadcast-widget-item-body, .broadcast-content-video, .broadcast-content',
    directVideo: 'video[data-html5-video], [data-player] video, video',
    directTarget: '[data-player], #vzhooh-wrapper',
  };

  const CLASS_NAMES = {
    target: 'wlfs-target',
    button: 'wlfs-button',
    ready: 'wlfs-ready',
  };

  const HOTKEY_SEQUENCE = ['KeyF', 'KeyS'];
  const HOTKEY_TIMEOUT_MS = 1200;

  let hotkeyIndex = 0;
  let hotkeyDeadline = 0;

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
        font: 700 12px/38px sans-serif !important;
        text-align: center !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35) !important;
        user-select: none !important;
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
      .${CLASS_NAMES.target}:-webkit-full-screen .broadcast-content-video,
      .${CLASS_NAMES.target}:fullscreen [data-player],
      .${CLASS_NAMES.target}:-webkit-full-screen [data-player],
      .${CLASS_NAMES.target}:fullscreen #vzhooh-wrapper,
      .${CLASS_NAMES.target}:-webkit-full-screen #vzhooh-wrapper {
        width: 100% !important;
        height: 100% !important;
        max-width: 100% !important;
        max-height: 100% !important;
      }
    `;

    document.head.appendChild(style);
  }

  function enhanceExisting(root = document) {
    const iframes = getMatches(root, SELECTORS.embeddedIframe);
    for (const iframe of iframes) {
      setupEmbeddedIframe(iframe);
    }

    const directPlayers = getMatches(root, '[data-player]');
    const directTargets = directPlayers.length > 0
      ? directPlayers
      : getMatches(root, '#vzhooh-wrapper');

    for (const target of directTargets) {
      setupDirectTarget(target);
    }
  }

  function getMatches(root, selector) {
    if (!(root instanceof Element) && root !== document) {
      return [];
    }

    const items = [];
    if (root instanceof Element && root.matches(selector)) {
      items.push(root);
    }

    const scope = root instanceof Element ? root : document;
    items.push.apply(items, scope.querySelectorAll(selector));
    return items;
  }

  function setupEmbeddedIframe(iframe) {
    if (!(iframe instanceof HTMLIFrameElement)) {
      return;
    }

    const target = iframe.closest(SELECTORS.embeddedWrapper) || iframe.parentElement || iframe;
    if (!target || target.classList.contains(CLASS_NAMES.ready)) {
      return;
    }

    target.classList.add(CLASS_NAMES.target, CLASS_NAMES.ready);
    enableIframeFullscreen(iframe);
    appendButton(target, function () {
      openEmbeddedFullscreen(target, iframe);
    });

    target.addEventListener('dblclick', function () {
      openEmbeddedFullscreen(target, iframe);
    });
  }

  function setupDirectTarget(target) {
    if (!(target instanceof HTMLElement) || target.classList.contains(CLASS_NAMES.ready)) {
      return;
    }

    const video = target.matches(SELECTORS.directVideo)
      ? target
      : target.querySelector(SELECTORS.directVideo);

    if (!video && !target.matches('#vzhooh-wrapper')) {
      return;
    }

    target.classList.add(CLASS_NAMES.target, CLASS_NAMES.ready);
    appendButton(target, function () {
      openDirectFullscreen(target, video);
    });

    target.addEventListener('dblclick', function (event) {
      if (!isDirectPlayerEvent(event)) {
        return;
      }

      openDirectFullscreen(target, video);
    });
  }

  function appendButton(target, onClick) {
    if (target.querySelector(':scope > .' + CLASS_NAMES.button)) {
      return;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = CLASS_NAMES.button;
    button.title = 'Fullscreen';
    button.setAttribute('aria-label', 'Fullscreen');
    button.textContent = 'FS';
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    });

    target.appendChild(button);
  }

  function enableIframeFullscreen(iframe) {
    iframe.setAttribute('allowfullscreen', '');

    const allow = iframe.getAttribute('allow') || '';
    const parts = allow
      .split(';')
      .map(function (item) {
        return item.trim();
      })
      .filter(Boolean);

    if (!parts.includes('fullscreen')) {
      parts.push('fullscreen');
    }

    if (!parts.includes('picture-in-picture')) {
      parts.push('picture-in-picture');
    }

    iframe.setAttribute('allow', parts.join('; '));
  }

  async function openEmbeddedFullscreen(target, iframe) {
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

    if (iframe.src) {
      window.open(iframe.src, '_blank', 'noopener,noreferrer');
    }
  }

  async function openDirectFullscreen(target, video) {
    const fullscreenTarget = pickDirectFullscreenTarget(target, video);

    try {
      if (document.fullscreenElement === fullscreenTarget) {
        await document.exitFullscreen();
        return;
      }

      if (fullscreenTarget && fullscreenTarget.requestFullscreen) {
        await fullscreenTarget.requestFullscreen({ navigationUI: 'hide' });
        return;
      }
    } catch (error) {
      console.warn('Direct player fullscreen failed.', error);
    }
  }

  function pickDirectFullscreenTarget(target, video) {
    if (video && video.closest('[data-player]')) {
      return video.closest('[data-player]');
    }

    if (target && target.matches('[data-player], #vzhooh-wrapper')) {
      return target;
    }

    const player = document.querySelector('[data-player]');
    if (player) {
      return player;
    }

    const wrapper = document.getElementById('vzhooh-wrapper');
    if (wrapper) {
      return wrapper;
    }

    return document.documentElement;
  }

  function observeUpdates() {
    const observer = new MutationObserver(function (mutations) {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) {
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
    document.addEventListener('keydown', function (event) {
      if (event.repeat || isEditable(event.target)) {
        return;
      }

      const code = event.code;
      const now = Date.now();

      if (now > hotkeyDeadline) {
        hotkeyIndex = 0;
      }

      if (code === HOTKEY_SEQUENCE[hotkeyIndex]) {
        hotkeyIndex += 1;
        hotkeyDeadline = now + HOTKEY_TIMEOUT_MS;

        if (hotkeyIndex < HOTKEY_SEQUENCE.length) {
          return;
        }

        hotkeyIndex = 0;
        hotkeyDeadline = 0;
      } else {
        hotkeyIndex = code === HOTKEY_SEQUENCE[0] ? 1 : 0;
        hotkeyDeadline = hotkeyIndex === 1 ? now + HOTKEY_TIMEOUT_MS : 0;
        return;
      }

      event.preventDefault();

      const directVideo = document.querySelector(SELECTORS.directVideo);
      const directTarget = directVideo
        ? pickDirectFullscreenTarget(directVideo.closest(SELECTORS.directTarget), directVideo)
        : document.querySelector('[data-player], #vzhooh-wrapper');

      if (directTarget) {
        openDirectFullscreen(directTarget, directVideo);
        return;
      }

      const iframe = document.querySelector(SELECTORS.embeddedIframe);
      if (!iframe) {
        return;
      }

      const target = iframe.closest(SELECTORS.embeddedWrapper) || iframe.parentElement || iframe;
      if (!target) {
        return;
      }

      openEmbeddedFullscreen(target, iframe);
    });
  }

  function isDirectPlayerEvent(event) {
    if (!(event.target instanceof Element)) {
      return false;
    }

    if (event.target.closest('.' + CLASS_NAMES.button)) {
      return false;
    }

    return !!event.target.closest(SELECTORS.directVideo + ', [data-player], #vzhooh-wrapper');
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
