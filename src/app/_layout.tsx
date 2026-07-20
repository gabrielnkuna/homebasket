import '@/global.css';

import { Slot, usePathname } from 'expo-router';
import Head from 'expo-router/head';
import React from 'react';

import {
  HOME_BASKET_ROUTES,
  HOME_BASKET_WEBSITE,
} from '@/shared/config/app-links';

type SeoEntry = {
  title: string;
  description: string;
};

const defaultSeo: SeoEntry = {
  title: 'Home Basket - A shared shopping list for the whole household',
  description:
    'Add household shopping items once, tick them off at the shop, and keep everyone in sync with Home Basket on web, Android, and iPhone.',
};

const seoByPath: Record<string, SeoEntry> = {
  '/': defaultSeo,
  [HOME_BASKET_ROUTES.app]: {
    title: 'Home Basket App - Shared household shopping list',
    description: 'Open the private Home Basket workspace for your household.',
  },
  [HOME_BASKET_ROUTES.about]: {
    title: 'About Home Basket - Shared household shopping list app',
    description:
      'Learn how Home Basket helps households coordinate shopping lists, purchases, receipts, reminders, and monthly budget cycles.',
  },
  [HOME_BASKET_ROUTES.privacy]: {
    title: 'Privacy Policy - Home Basket',
    description:
      'How Home Basket handles household data, accounts, receipts, shared shopping records, and mobile ads.',
  },
  [HOME_BASKET_ROUTES.terms]: {
    title: 'Terms of Use - Home Basket',
    description: 'Terms of use for Home Basket on web, Android, and iPhone.',
  },
  [HOME_BASKET_ROUTES.support]: {
    title: 'Support - Home Basket',
    description: 'Contact Home Basket support for account, setup, restore, and app help.',
  },
  [HOME_BASKET_ROUTES.deleteAccount]: {
    title: 'Delete Account - Home Basket',
    description: 'How to request account and data deletion for Home Basket.',
  },
  [HOME_BASKET_ROUTES.android]: {
    title: 'Home Basket for Android',
    description: 'Download information for the Home Basket Android app.',
  },
  [HOME_BASKET_ROUTES.ios]: {
    title: 'Home Basket for iPhone',
    description: 'Download information for the Home Basket iPhone app.',
  },
};

export default function RootLayout() {
  const pathname = usePathname();
  const isAppRoute =
    pathname === HOME_BASKET_ROUTES.app || pathname.startsWith(`${HOME_BASKET_ROUTES.app}/`);
  const seo = isAppRoute ? seoByPath[HOME_BASKET_ROUTES.app] : seoByPath[pathname] ?? defaultSeo;
  const canonicalPath = pathname === '/' ? '' : pathname;
  const canonicalUrl = `${HOME_BASKET_WEBSITE}${canonicalPath}`;

  return (
    <>
      <Head>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="application-name" content="Home Basket" />
        <meta name="theme-color" content="#173625" />
        <meta name="robots" content={isAppRoute ? 'noindex, nofollow' : 'index, follow'} />
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <meta
          property="og:image"
          content={`${HOME_BASKET_WEBSITE}/home-basket-feature.png`}
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seo.title} />
        <meta name="twitter:description" content={seo.description} />
        <meta
          name="twitter:image"
          content={`${HOME_BASKET_WEBSITE}/home-basket-feature.png`}
        />
        <link rel="canonical" href={canonicalUrl} />
      </Head>
      <Slot />
    </>
  );
}
