if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
if (location.hash && location.hash !== '#admin') {
  history.replaceState(null, '', location.pathname + location.search);
}
window.scrollTo(0, 0);
