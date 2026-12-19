/**
 * Mediakit cover logo sprite player (spritesheet + background-position loop).
 */
(function () {
  var SPRITE_COLS = 6;
  var SHEET_SCALE = 0.5;
  var DEFAULT_DURATION_MS = 79;

  function parseSpriteMeta(raw) {
    var frames = Object.keys(raw.frames)
      .sort(function (a, b) {
        return a.localeCompare(b, undefined, { numeric: true });
      })
      .map(function (name) {
        var data = raw.frames[name];
        return {
          w: data.frame.w,
          h: data.frame.h,
          durationMs: data.duration || DEFAULT_DURATION_MS,
        };
      });

    return {
      sheetWidth: raw.meta.size.w,
      sheetHeight: raw.meta.size.h,
      frames: frames,
    };
  }

  function mountCoverLogoSprite(root, meta, sheetUrl) {
    var wrap = root;
    var sheet = wrap.querySelector('.cover-logo-sheet');
    if (!sheet || !meta.frames.length) return null;

    var firstFrame = meta.frames[0];
    var srcW = firstFrame.w * SHEET_SCALE;
    var srcH = firstFrame.h * SHEET_SCALE;
    var layout = { fw: 0, fh: 0, sheetW: 0, sheetH: 0 };
    var frameIndex = 0;
    var elapsed = 0;
    var raf = 0;
    var last = performance.now();

    sheet.style.backgroundImage = 'url("' + sheetUrl + '")';
    sheet.style.backgroundRepeat = 'no-repeat';
    sheet.style.willChange = 'background-position';

    function setFrame(index) {
      if (layout.fw <= 0 || layout.fh <= 0) return;
      var col = index % SPRITE_COLS;
      var row = Math.floor(index / SPRITE_COLS);
      sheet.style.backgroundPosition = (-col * layout.fw) + 'px ' + (-row * layout.fh) + 'px';
    }

    function updateLayout() {
      var rect = wrap.getBoundingClientRect();
      if (srcW <= 0 || srcH <= 0 || rect.width < 2 || rect.height < 2) return;

      var displayScale = Math.min(rect.width / srcW, rect.height / srcH);
      layout.fw = srcW * displayScale;
      layout.fh = srcH * displayScale;
      layout.sheetW = meta.sheetWidth * SHEET_SCALE * displayScale;
      layout.sheetH = meta.sheetHeight * SHEET_SCALE * displayScale;

      sheet.style.width = layout.fw + 'px';
      sheet.style.height = layout.fh + 'px';
      sheet.style.backgroundSize = layout.sheetW + 'px ' + layout.sheetH + 'px';
      setFrame(frameIndex);
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      var delta = now - last;
      last = now;
      if (delta <= 0) return;

      elapsed += delta;
      var duration = meta.frames[frameIndex].durationMs || DEFAULT_DURATION_MS;
      if (elapsed < duration) return;

      elapsed -= duration;
      frameIndex = (frameIndex + 1) % meta.frames.length;
      setFrame(frameIndex);
    }

    updateLayout();
    setFrame(0);
    raf = requestAnimationFrame(tick);

    if (typeof ResizeObserver !== 'undefined') {
      var resizeObserver = new ResizeObserver(updateLayout);
      resizeObserver.observe(wrap);
    } else {
      window.addEventListener('resize', updateLayout);
    }

    return { updateLayout: updateLayout };
  }

  var mountedSprites = [];

  function refreshMountedSprites() {
    mountedSprites.forEach(function (entry) {
      entry.updateLayout();
    });
  }

  function watchAuthReveal() {
    if (document.body.classList.contains('mk-auth')) return;
    var obs = new MutationObserver(function () {
      if (!document.body.classList.contains('mk-auth')) return;
      obs.disconnect();
      requestAnimationFrame(refreshMountedSprites);
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  function boot() {
    var nodes = document.querySelectorAll('.cover-logo-sprite[data-logo-sheet]');
    if (!nodes.length) return;

    nodes.forEach(function (node) {
      var sheetUrl = node.getAttribute('data-logo-sheet');
      var metaUrl = node.getAttribute('data-logo-meta');
      if (!sheetUrl || !metaUrl || node.dataset.logoMounted === '1') return;

      fetch(metaUrl)
        .then(function (res) {
          if (!res.ok) throw new Error('logo meta fetch failed');
          return res.json();
        })
        .then(function (raw) {
          var mounted = mountCoverLogoSprite(node, parseSpriteMeta(raw), sheetUrl);
          if (mounted) mountedSprites.push(mounted);
          node.dataset.logoMounted = '1';
          watchAuthReveal();
        })
        .catch(function () {
          /* keep empty container; static logo.png fallback removed intentionally */
        });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
