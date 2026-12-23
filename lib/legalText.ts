// Úprava textov pravidiel a zásad po odstránení recenzií a blogov z webu
// (platí aj pre text uložený v administrácii).
const FIXES: [RegExp, string][] = [
  [/hodnotí filmy a seriály, píší k nim recenze, diskutují a vytvářejí vlastní seznamy a blogové články/g, 'čtou novinky ze světa filmu a seriálů, hodnotí filmy a seriály, diskutují a vytvářejí vlastní seznamy'],
  [/K psaní recenzí, hodnocení, komentářů/g, 'K hodnocení, komentářům'],
  [/možnosti psát recenze nebo komentáře/g, 'možnosti psát komentáře'],
  [/tvůj profil, tvé recenze, umožnit/g, 'tvůj profil, tvá hodnocení, umožnit'],
  [/\(psaní recenzí, hodnocení, /g, '(hodnocení, komentáře, '],
  [/Recenze, hodnocení, komentáře, blogové články/g, 'Hodnocení, komentáře, příspěvky v diskuzi'],
  [/recenze, hodnocení, komentáře, blogové články/g, 'hodnocení, komentáře, příspěvky v diskuzi'],
  [/\s*\(např\. sekce "Recenze oblíbených"\)/g, ''],
  [/popis "O mně", tvé recenze, hodnocení a komentáře/g, 'popis "O mně", tvá hodnocení a komentáře']
];

export function fixLegalText(text: string) {
  return FIXES.reduce((t, [re, to]) => t.replace(re, to), text);
}
