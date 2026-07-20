import Head from 'expo-router/head';
import React from 'react';

import {
  HOME_BASKET_ROUTES,
  HOME_BASKET_SOCIAL_LINKS,
  HOME_BASKET_WEBSITE,
} from '@/shared/config/app-links';

import './landing-screen.web.css';

const steps = [
  {
    number: '01',
    title: 'Add it once',
    copy: 'Everyone shops from the same household list.',
  },
  {
    number: '02',
    title: 'Tick it off',
    copy: 'Mark items bought in the aisle or after delivery.',
  },
  {
    number: '03',
    title: 'Keep the history',
    copy: 'Close the basket into a clear purchase record.',
  },
] as const;

const benefits = [
  ['Live household list', 'Changes stay in sync across web, Android, and iPhone.'],
  ['Flexible purchases', 'In-store, online, delivery, receipts, or no receipt.'],
  ['Optional budget', 'Use a payday-based monthly cycle only when it helps.'],
] as const;

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Home Basket',
  applicationCategory: 'LifestyleApplication',
  operatingSystem: 'Web, Android, iOS',
  url: HOME_BASKET_WEBSITE,
  description:
    'A shared household shopping list for adding items, marking purchases, and keeping everyone in sync.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function LandingScreen() {
  return (
    <div className="hb-landing">
      <Head>
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Head>

      <div className="hb-ambient hb-ambient-one" aria-hidden="true" />
      <div className="hb-ambient hb-ambient-two" aria-hidden="true" />

      <header className="hb-site-header">
        <a className="hb-brand" href="/" aria-label="Home Basket home">
          <img src="/home-basket-icon.png" alt="" width="46" height="46" />
          <span>
            <strong>Home Basket</strong>
            <small>Shared shopping, kept simple</small>
          </span>
        </a>

        <nav className="hb-site-nav" aria-label="Main navigation">
          <a className="hb-nav-link" href={HOME_BASKET_ROUTES.about}>
            About
          </a>
          <a className="hb-open-app" href={HOME_BASKET_ROUTES.app}>
            Open app
          </a>
        </nav>
      </header>

      <main>
        <section className="hb-hero" aria-labelledby="home-basket-heading">
          <div className="hb-hero-copy">
            <p className="hb-eyebrow">One household. One clear list.</p>
            <h1 id="home-basket-heading">Shared shopping without the back-and-forth.</h1>
            <p className="hb-lead">
              Add it once. Tick it off at the shop. Everyone sees what is left.
            </p>

            <div className="hb-actions">
              <a className="hb-primary-action" href={HOME_BASKET_ROUTES.app}>
                Open Home Basket
                <span aria-hidden="true">&rarr;</span>
              </a>
              <a className="hb-secondary-action" href="#how-it-works">
                See how it works
              </a>
            </div>

            <p className="hb-platform-note">Use it on web, Android, or iPhone.</p>
          </div>

          <div className="hb-product-stage" aria-label="A preview of the Home Basket list">
            <div className="hb-product-glow" aria-hidden="true" />
            <div className="hb-phone-card">
              <div className="hb-phone-topline">
                <span className="hb-phone-brand">
                  <img src="/home-basket-icon.png" alt="" width="32" height="32" />
                  Home Basket
                </span>
                <span className="hb-live-pill">Live</span>
              </div>

              <div className="hb-mini-heading">
                <span>Saturday shop</span>
                <strong>3 left</strong>
              </div>

              <div className="hb-list-preview">
                <article className="hb-preview-item hb-preview-pending">
                  <span>
                    <strong>Milk</strong>
                    <small>Dairy / Qty 2</small>
                  </span>
                  <em>Pending</em>
                </article>
                <article className="hb-preview-item hb-preview-bought">
                  <span>
                    <strong>Bread</strong>
                    <small>Pantry / Qty 1</small>
                  </span>
                  <em>Bought</em>
                </article>
                <article className="hb-preview-item hb-preview-pending">
                  <span>
                    <strong>Dish soap</strong>
                    <small>Cleaning / Qty 1</small>
                  </span>
                  <em>Pending</em>
                </article>
              </div>

              <div className="hb-phone-action">
                <span aria-hidden="true">+</span>
                Add item
              </div>
            </div>
          </div>
        </section>

        <section className="hb-flow" id="how-it-works" aria-labelledby="flow-heading">
          <div className="hb-section-heading">
            <p className="hb-eyebrow">A natural shopping flow</p>
            <h2 id="flow-heading">From &quot;we need milk&quot; to done.</h2>
          </div>

          <ol className="hb-step-grid">
            {steps.map((step) => (
              <li key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="hb-benefits" aria-labelledby="benefits-heading">
          <div className="hb-section-heading hb-section-heading-compact">
            <p className="hb-eyebrow">Useful when you need it</p>
            <h2 id="benefits-heading">Simple first. Capable underneath.</h2>
          </div>

          <div className="hb-benefit-grid">
            {benefits.map(([title, copy]) => (
              <article key={title}>
                <span className="hb-benefit-mark" aria-hidden="true" />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="hb-final-cta" aria-labelledby="cta-heading">
          <div>
            <p className="hb-eyebrow">Ready when your household is</p>
            <h2 id="cta-heading">Start one basket. Invite everyone else.</h2>
          </div>
          <a className="hb-primary-action" href={HOME_BASKET_ROUTES.app}>
            Open the app
            <span aria-hidden="true">&rarr;</span>
          </a>
        </section>
      </main>

      <footer className="hb-site-footer">
        <div className="hb-footer-brand">
          <img src="/home-basket-icon.png" alt="" width="38" height="38" />
          <span>
            <strong>Home Basket</strong>
            <small>Shared shopping list for the whole household</small>
          </span>
        </div>

        <nav aria-label="Footer navigation">
          <a href={HOME_BASKET_ROUTES.about}>About</a>
          <a href={HOME_BASKET_ROUTES.privacy}>Privacy</a>
          <a href={HOME_BASKET_ROUTES.terms}>Terms</a>
          <a href={HOME_BASKET_ROUTES.support}>Support</a>
        </nav>

        <nav aria-label="Home Basket social profiles">
          {HOME_BASKET_SOCIAL_LINKS.map((social) => (
            <a key={social.url} href={social.url} target="_blank" rel="noreferrer">
              {social.label}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
