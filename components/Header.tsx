'use client';

import { useEffect, useRef, useState } from 'react';
import Logo from './Logo';
import { nav, services, contactHref } from '@/lib/content';

/**
 * Sticky, translucent header.
 * - Hides on scroll down, returns on scroll up (drawer curve, 320ms).
 * - Inherits Light/Dark from the section underneath (Figma: "inherits Light/Dark from the section under it").
 */
export default function Header() {
  const [hidden, setHidden] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [menu, setMenu] = useState(false);
  const [svcOpen, setSvcOpen] = useState(false);
  const svcRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let lastY = window.scrollY;
    let raf = 0;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-header-theme]'));
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      if (Math.abs(dy) > 6) {
        setHidden(dy > 0 && y > 480);
        lastY = y;
      }
      if (y < 80) setHidden(false);
      const probe = 40;
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          setTheme(s.dataset.headerTheme === 'light' ? 'light' : 'dark');
          break;
        }
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  // close popover on outside click / Escape
  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (!svcRef.current?.contains(e.target as Node)) setSvcOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSvcOpen(false);
      if (menu) { setMenu(false); burgerRef.current?.focus(); }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [menu]);

  useEffect(() => {
    document.documentElement.style.overflow = menu ? 'hidden' : '';
  }, [menu]);

  useEffect(() => {
    document.documentElement.dataset.headerHidden = String(hidden && !menu && !svcOpen);
  }, [hidden, menu, svcOpen]);

  const close = () => setMenu(false);

  return (
    <>
      <header className={`header theme-${menu ? 'dark' : theme}`} data-hidden={hidden && !menu && !svcOpen}>
        <div className="container header__inner">
          <a href="#top" className="header__logo" aria-label="Rocket.app — home">
            <Logo />
          </a>
          <nav className="header__nav" aria-label="Main">
            {nav.map((item) =>
              item.menu ? (
                <div key={item.label} ref={svcRef} style={{ position: 'relative' }}>
                  <button
                    className="nav-link"
                    aria-expanded={svcOpen}
                    aria-controls="svc-menu"
                    onClick={() => setSvcOpen((v) => !v)}
                  >
                    {item.label} <span className="nav-link__caret" aria-hidden="true">▾</span>
                  </button>
                  <div id="svc-menu" className="menu-pop theme-dark" data-open={svcOpen}>
                    {services.map((s) => (
                      <a key={s.id} href="#services" onClick={() => setSvcOpen(false)} tabIndex={svcOpen ? 0 : -1}>
                        <span className="eyebrow__tile" aria-hidden="true" />
                        {s.title}
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <a key={item.label} className="nav-link" href={item.href}>{item.label}</a>
              ),
            )}
          </nav>
          <a className="btn btn--primary btn--sm header__cta" href={contactHref}>Book an intro call</a>
          <button
            ref={burgerRef}
            className="burger"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu}
            aria-controls="mobile-nav"
            onClick={() => setMenu((v) => !v)}
          >
            <span /><span />
          </button>
        </div>
      </header>
      <nav id="mobile-nav" className="mnav" data-open={menu} aria-label="Mobile" aria-hidden={!menu} inert={!menu}>
        {[{ label: 'Services', href: '#services' }, ...nav.filter((n) => !n.menu)].map((item, i) => (
          <a key={item.label} className="mnav__link" href={item.href} onClick={close} style={{ '--n': i } as React.CSSProperties}>
            {item.label}
          </a>
        ))}
        <a className="btn btn--primary mnav__cta" href={contactHref} onClick={close}>Book an intro call</a>
      </nav>
    </>
  );
}
