// Rubriky redakčného webu (zdieľané hlavičkou aj pätičkou).
export const EN_NAV = Object.entries({news:'News',movies:'Movies',tv:'TV Shows',cinema:'In Cinemas',streaming:'Streaming','box-office':'Box Office',rankings:'Rankings'}).map(([k,label])=>({href:'/en/'+k,label}));
export const ED_NAV = [
  { href: '/novinky', label: 'Novinky' },
  { href: '/filmy', label: 'Filmy' },
  { href: '/serialy', label: 'Seriály' },
  { href: '/kino', label: 'V kinech' },
  { href: '/vod', label: 'Streaming' },
  { href: '/box-office', label: 'Box Office' },
  { href: '/rebricky', label: 'Žebříčky' }
];
