(() => {
  if (location.hostname !== 'promogrind.bet' && location.hostname !== 'www.promogrind.bet') return;
  if (document.querySelector('script[data-cf-beacon]')) return;
  const beacon = document.createElement('script');
  beacon.async = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({ token: '4e762921576545ecbbeb8bc7da17e2cd' });
  document.head.appendChild(beacon);
})();
