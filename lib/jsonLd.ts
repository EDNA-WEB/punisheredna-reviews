// Pomocné funkcie na zostavenie schema.org štruktúrovaných dát (JSON-LD).
// Vďaka nim vie Google zobraziť vo výsledkoch vyhľadávania bohatší náhľad
// (hviezdičky hodnotenia, dátum článku, meno autora a pod.), nielen holý odkaz.

import { siteUrl } from '@/lib/publicSite';

export function movieJsonLd(movie: {
  title: string;
  slug: string;
  synopsis: string | null;
  poster: string | null;
  year: string | null;
  contentType: string;
  director: string | null;
  cast: string | null;
  percent: number | null;
  ratingCount: number;
}) {
  const type = movie.contentType === 'Seriál' ? 'TVSeries' : 'Movie';
  const data: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': type,
    name: movie.title,
    url: `${siteUrl}/movie/${movie.slug}`,
    description: movie.synopsis || undefined,
    image: movie.poster || undefined,
    datePublished: movie.year || undefined,
    director: movie.director
      ? movie.director.split(',').map((n) => ({ '@type': 'Person', name: n.trim() }))
      : undefined,
    actor: movie.cast
      ? movie.cast.split(',').map((n) => ({ '@type': 'Person', name: n.trim() }))
      : undefined
  };
  if (movie.percent !== null && movie.ratingCount > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: (movie.percent / 20).toFixed(1),
      bestRating: 5,
      worstRating: 0.5,
      ratingCount: movie.ratingCount
    };
  }
  return safeJsonLd(data);
}

export function articleJsonLd(article: {
  language?: string;
  title: string;
  description: string;
  image: string | null;
  url: string;
  authorName: string;
  authorUrl?: string;
  publishedAt: Date;
  tags?: string[];
}) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    mainEntityOfPage: article.url,
    inLanguage: article.language||'cs-CZ',
    description: article.description,
    image: article.image || undefined,
    url: article.url,
    datePublished: article.publishedAt.toISOString(),
    author: { '@type': 'Person', name: article.authorName, url:article.authorUrl },
    publisher: {
      '@type': 'Organization',
      name: 'KrálFilmu.cz',
      url: siteUrl,
      logo: { '@type': 'ImageObject', url: `${siteUrl}/logo.svg?v=purple3` }
    },
    keywords: article.tags && article.tags.length > 0 ? article.tags.join(', ') : undefined
  };
  return safeJsonLd(data);
}

export function personJsonLd(person: { name: string; slug: string; bio: string | null; photo: string | null; role: string | null }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    url: `${siteUrl}/osobnost/${person.slug}`,
    description: person.bio || undefined,
    image: person.photo || undefined,
    jobTitle: person.role || undefined
  };
  return safeJsonLd(data);
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url
    }))
  });
}

// Bezpečný zápis JSON-LD do <script>: znak "<" by v názve filmu/osoby
// (napr. "</script><script>…") mohol predčasne ukončiť skript. Unicode
// escapovanie zachová význam pre vyhľadávače, no HTML ho neprečíta ako tag.
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
