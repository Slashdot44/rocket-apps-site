'use client';

import { useEffect } from 'react';

/**
 * Analytics-ready, nothing hardcoded.
 * Set NEXT_PUBLIC_GTM_ID to load Google Tag Manager (GA4 is configured inside GTM).
 * Every element with [data-track] pushes a `cta_click` event to dataLayer, so CTA,
 * product-link and contact clicks are tracked without touching components.
 * Note: add a consent banner (e.g. GTM Consent Mode) before enabling in the EU.
 */
declare global { interface Window { dataLayer?: unknown[] } }

export default function Analytics() {
  useEffect(() => {
    window.dataLayer = window.dataLayer || [];
    const id = process.env.NEXT_PUBLIC_GTM_ID;
    if (id && !document.getElementById('gtm')) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const s = document.createElement('script');
      s.id = 'gtm'; s.async = true; s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(s);
    }
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-track]');
      if (el) window.dataLayer!.push({ event: 'cta_click', cta: el.dataset.track, href: el.getAttribute('href') });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
