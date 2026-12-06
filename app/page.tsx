import type { CSSProperties } from 'react';
import Header from '@/components/Header';
import CalendarStatic from '@/components/CalendarStatic';
import Hero3D from '@/components/Hero3D';
import PinnedRail from '@/components/PinnedRail';
import Plan from '@/components/Plan';
import DotMatrix from '@/components/DotMatrix';
import Signature from '@/components/Signature';
import Motion from '@/components/Motion';
import { hero, whoFor, day100, plan, oneTeam, photoBoard, services, servicesSection, cta, footer, contactHref } from '@/lib/content';

const d = (ms: number) => ({ '--rd': ms } as CSSProperties);

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="eyebrow t-label">
      <span className="eyebrow__tile" aria-hidden="true" />
      {children}
    </p>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        {/* 01 Hero */}
        <section id="top" className="hero theme-dark" data-header-theme="dark" aria-labelledby="hero-title">
          <Hero3D />
          <div className="container hero__row">
            <div className="hero__copy">
              <div className="hero__stack">
                <div className="hero__title-wrap">
                  <div data-enter style={{ '--n': 0 } as CSSProperties}><Eyebrow>{hero.eyebrow}</Eyebrow></div>
                  <h1 id="hero-title" className="t-display hero__title">
                    {hero.title.map((line, i) => (
                      <span key={line} className="line"><span className="line__in" style={{ '--n': i + 1 } as CSSProperties}>{line}</span></span>
                    ))}
                  </h1>
                </div>
                <p className="t-lead hero__lead" data-enter style={{ '--n': 5 } as CSSProperties}>{hero.lead}</p>
              </div>
              <div className="hero__ctas" data-enter style={{ '--n': 6 } as CSSProperties}>
                <a className="btn btn--primary" href={contactHref} data-track="hero_primary">{hero.primary}</a>
                <a className="btn btn--secondary" href="#how-we-plan" data-track="hero_secondary">
                  {hero.secondary} <span className="btn__arrow" aria-hidden="true">→</span>
                </a>
              </div>
            </div>
            <div className="hero__visual">
              <CalendarStatic day={hero.day} duration={1700} delay={350} interactive label={`Project calendar: day ${hero.day} of 100`} />
            </div>
          </div>
        </section>

        {/* 02 Who it's for */}
        <section className="section theme-light" data-header-theme="light" aria-labelledby="who-title">
          <div className="container split">
            <div className="stack-24" data-reveal>
              <Eyebrow>{whoFor.eyebrow}</Eyebrow>
              <h2 id="who-title" className="t-h2">{whoFor.title}</h2>
            </div>
            <div className="stack-40">
              <p className="t-lead" data-reveal style={d(80)}>{whoFor.lead}</p>
              <ul className="triggers">
                {whoFor.triggers.map((t, i) => (
                  <li key={t} className="trigger cut-card" data-reveal style={d(140 + i * 70)}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 03 What you get on day 100 */}
        <section className="section theme-light theme-white" data-header-theme="light" aria-labelledby="d100-title">
          <div className="container split">
            <figure className="stack-8" style={{ margin: 0 }}>
              <div className="photo-tile" data-reveal>
                <div className="photo-tile__frame">
                  <picture>
                    <source type="image/avif" srcSet="/img/kickoff-360.avif 360w, /img/kickoff-528.avif 528w" sizes="(max-width: 767px) 92vw, 528px" />
                    <img src="/img/kickoff-528.webp" srcSet="/img/kickoff-360.webp 360w, /img/kickoff-528.webp 528w" sizes="(max-width: 767px) 92vw, 528px" width={528} height={528} alt={day100.photoAlt} loading="lazy" decoding="async" />
                  </picture>
                </div>
                <p className="photo-tile__tag">{day100.photoTag}</p>
              </div>
              <figcaption className="t-label muted">{day100.photoCaption}</figcaption>
            </figure>
            <div className="stack-32">
              <div className="stack-24" data-reveal>
                <Eyebrow>{day100.eyebrow}</Eyebrow>
                <h2 id="d100-title" className="t-h2">{day100.title}</h2>
                <p className="t-lead">{day100.lead}</p>
              </div>
              <ul className="checks">
                {day100.checks.map((c, i) => (
                  <li key={c} className="check" data-reveal style={d(120 + i * 90)}>
                    <span className="check__tile" aria-hidden="true" />
                    <span className="t-body">{c}</span>
                  </li>
                ))}
              </ul>
              <p className="t-small muted day100-note" data-reveal style={d(400)}>{day100.note}</p>
            </div>
          </div>
        </section>

        {/* 04 100 days in 4 stages */}
        <section id="how-we-plan" className="theme-dark plan" data-header-theme="dark" aria-labelledby="plan-title"
          style={{ paddingBlock: 'var(--section)' }}>
          <div className="container">
            <div className="stack-8" style={{ marginBottom: 'var(--stack-xl)', maxWidth: 864 }} data-reveal>
              <Eyebrow>{plan.eyebrow}</Eyebrow>
              <h2 id="plan-title" className="t-h2">{plan.title}</h2>
            </div>
            <Plan />
          </div>
        </section>

        {/* 04b Project board ticker */}
        <DotMatrix />

        {/* 04c Key art strip */}
        <div className="keyart" data-inview aria-hidden="true">
          <div className="keyart__grid"><span className="keyart__today" /></div>
          <div className="keyart__glows">
            <span style={{ left: '24.79%', top: 425, width: '87.15%', height: 971, '--c': '#5b2bb5', '--dx': '-120px', '--dy': '-60px', '--dur': '16s' } as CSSProperties} />
            <span style={{ left: '42.29%', top: -231, width: '68.82%', height: 797, '--c': '#c797e5', '--dx': '-160px', '--dy': '70px', '--dur': '19s' } as CSSProperties} />
            <span style={{ left: '24.03%', top: -17, width: '48.40%', height: 593, '--c': '#7fe3f0', '--dx': '140px', '--dy': '40px', '--dur': '14s' } as CSSProperties} />
            <span style={{ left: '61.81%', top: -417, width: '41.18%', height: 548, '--c': '#faf9f6', '--dx': '-100px', '--dy': '90px', '--dur': '21s' } as CSSProperties} />
            <span style={{ left: '0.90%', top: -97, width: '50.14%', height: 722, '--c': '#24123f', '--dx': '120px', '--dy': '-40px', '--dur': '17s' } as CSSProperties} />
            <span style={{ left: '54.38%', top: -355, width: '44.65%', height: 643, '--c': '#24123f', '--dx': '-90px', '--dy': '50px', '--dur': '23s' } as CSSProperties} />
          </div>
        </div>

        {/* 05 One team */}
        <section id="one-team" className="theme-light" data-header-theme="light" aria-labelledby="team-title"
          style={{ paddingBlock: 'var(--section-sm)' }}>
          <div className="container">
            <div className="team-card cut-card theme-dark" data-reveal>
              <div className="team-card__media" data-parallax>
                <picture>
                  <source type="image/avif" srcSet="/img/crossing-480.avif 480w, /img/crossing-800.avif 800w, /img/crossing-1312.avif 1312w" sizes="(max-width: 1440px) 92vw, 1312px" />
                  <img src="/img/crossing-1312.webp" srcSet="/img/crossing-480.webp 480w, /img/crossing-800.webp 800w, /img/crossing-1312.webp 1312w" sizes="(max-width: 1440px) 92vw, 1312px" width={1312} height={720} alt={oneTeam.alt} loading="lazy" decoding="async" />
                </picture>
              </div>
              <Eyebrow>{oneTeam.eyebrow}</Eyebrow>
              <h2 id="team-title" className="t-h2 team-card__title">{oneTeam.title}</h2>
              <p className="t-lead team-card__lead">{oneTeam.lead}</p>
            </div>
          </div>
        </section>

        {/* 06 Three ways to start */}
        <section id="services" className="theme-light" data-header-theme="light" aria-labelledby="svc-title"
          style={{ paddingBottom: 'var(--section)' }}>
          <div className="container">
            <div className="split split--end services-head">
              <div className="stack-8" data-reveal>
                <Eyebrow>{servicesSection.eyebrow}</Eyebrow>
                <h2 id="svc-title" className="t-h2">{servicesSection.title}</h2>
              </div>
              <p className="t-lead" data-reveal style={d(80)}>{servicesSection.lead}</p>
            </div>
            <ul className="cards">
              {services.map((s, i) => (
                <li key={s.id} className="svc" data-reveal style={d(i * 90)}>
                  <div className="svc__visual">
                    <CalendarStatic day={s.day} duration={s.day === 100 ? 1100 : 700} delay={200 + i * 90} label={`${s.title}: day ${s.day} of 100`} />
                  </div>
                  <h3 className="t-h3">{s.title}</h3>
                  <p className="svc__body">{s.body}</p>
                  <a className="btn btn--text svc__link" href={contactHref} data-track={`service_${s.id}`}>
                    {servicesSection.link}<span className="sr-only"> about {s.title}</span> <span className="btn__arrow" aria-hidden="true">→</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 06b Photo board: one photo per milestone (pinned horizontal scroll) */}
        <PinnedRail labelledBy="pb-title">
          <div className="container">
            <div className="stack-8" data-reveal>
              <Eyebrow>{photoBoard.eyebrow}</Eyebrow>
              <h2 id="pb-title" className="photo-board__title">{photoBoard.title}</h2>
            </div>
          </div>
          <ul className="photo-board__rail" aria-label="Milestones">
            {photoBoard.items.map((m) => (
              <li key={m.img} className="pcard" tabIndex={0}>
                <div className="pcard__media">
                  <img src={`/img/${m.img}-960.webp`} srcSet={`/img/${m.img}-480.webp 480w, /img/${m.img}-960.webp 960w`}
                    sizes="(max-width: 767px) 78vw, 25vw" width={960} height={960} alt={m.alt} loading="lazy" decoding="async" />
                </div>
                <span className="pcard__tag">{m.tag}</span>
              </li>
            ))}
          </ul>
        </PinnedRail>

        {/* 08 Book an intro call */}
        <section id="contact" className="cta theme-dark" data-header-theme="dark" aria-labelledby="cta-title">
          <div className="container"><div className="cta__copy">
            <div className="stack-24">
              <div className="stack-8" data-reveal>
                <Eyebrow>{cta.eyebrow}</Eyebrow>
                <h2 id="cta-title" className="t-display">
                  {cta.title.map((l) => <span key={l} style={{ display: 'block' }}>{l}</span>)}
                </h2>
              </div>
              <p className="t-lead cta__lead" data-reveal style={d(100)}>{cta.lead}</p>
            </div>
            <div data-reveal style={d(180)}>
              <a className="btn btn--primary btn--block-sm" href={contactHref} data-track="final_cta">{cta.button}</a>
            </div>
          </div></div>
        </section>

        {/* 08b Signature lockup */}
        <Signature />
      </main>

      {/* 09 Footer */}
      <footer className="footer theme-dark" data-header-theme="dark">
        <div className="container">
          <div className="footer__cols">
            <p className="footer__blurb t-body muted">{footer.blurb}</p>
            {footer.columns.map((col) => (
              <nav key={col.title} className="footer__col" aria-label={col.title}>
                <h2 className="t-label">{col.title}</h2>
                <ul className="footer__col" style={{ gap: 16 }}>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <a href={l.href} data-track={l.href.startsWith('mailto') ? 'footer_email' : undefined}
                        title={'placeholder' in l && l.placeholder ? 'Placeholder — link to be supplied' : undefined}>
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="footer__bottom t-small">
            <p>{footer.copyright}</p>
            <p>{footer.region}</p>
          </div>
        </div>
      </footer>
      <Motion />
    </>
  );
}
