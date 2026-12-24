// Two thumbs on the controls can look like a pinch, and iPhones zoom the page even when asked not to. Stop a zoom from starting,
// but if the page is already zoomed in, let the player pinch back out, and try to snap it back for them.
(function () {
  const vv = window.visualViewport, zoomed = () => !!vv && vv.scale > 1.02, stop = e => { if (!zoomed() && e.cancelable) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, stop, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) stop(e); }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  const meta = document.querySelector('meta[name=viewport]'), full = meta && meta.content; let busy = 0;
  function snap() { if (!meta || !zoomed() || busy) return; busy = 1; meta.content = full.replace(/,?\s*(minimum|maximum)-scale=[\d.]+/g, '') + ',minimum-scale=1,maximum-scale=1'; setTimeout(() => { meta.content = full; busy = 0; }, 350); }
  addEventListener('pageshow', () => setTimeout(snap, 300)); addEventListener('orientationchange', () => setTimeout(snap, 500)); document.addEventListener('touchend', e => { if (!e.touches.length) setTimeout(snap, 250); });
})();
