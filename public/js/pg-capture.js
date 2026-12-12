// Optional newsletter capture for public guides. Running this script never navigates.
(() => {
  function initialize() {
    if (!['promogrind.bet', 'www.promogrind.bet'].includes(location.hostname)) return;
    const key = document.querySelector('meta[name="pg-supabase-anon-key"]')?.content || window.PG_SUPABASE_ANON_KEY;
    const anchor = document.querySelector('.footer-note') || document.querySelector('footer');
    if (!key || /placeholder/i.test(key) || !anchor || document.getElementById('pg-newsletter')) return;

    const disclosure = document.createElement('details');
    disclosure.id = 'pg-newsletter';
    disclosure.innerHTML = '<summary>Get occasional PromoGrind updates</summary>'
      + '<form><label for="pg-newsletter-email">Email address</label> '
      + '<input id="pg-newsletter-email" type="email" autocomplete="email" required maxlength="254"> '
      + '<button type="submit">Subscribe</button>'
      + '<p>By subscribing, you agree to receive updates by email. <a href="/privacy/">Privacy policy</a></p>'
      + '<p role="status"></p></form>';
    anchor.before(disclosure);
    const form = disclosure.querySelector('form');
    const input = form.querySelector('input');
    const submit = form.querySelector('button');
    const feedback = form.querySelector('[role="status"]');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled || !form.reportValidity()) return;
      submit.disabled = true;
      feedback.textContent = 'Submitting…';
      try {
        const response = await fetch('https://fjnpzjjyhnpmunfoycrp.supabase.co/rest/v1/newsletter_subscribers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: key, Prefer: 'return=minimal' },
          body: JSON.stringify({ email: input.value.trim(), source: window.PG_SOURCE || 'seo' }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error('Subscription request declined');
        form.reset();
        feedback.textContent = 'Your request was received.';
      } catch {
        feedback.textContent = 'Email signup unavailable. We could not confirm your request. Please try again later.';
      } finally {
        submit.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
