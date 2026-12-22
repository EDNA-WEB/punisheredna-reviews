// ---------------------------------------------------------------------------
// Online sledovanie filmov je VYPNUTÉ (rozhodnutie prevádzkovateľa, 12/2026).
// Kým je tu false: nikde na webe ani v appke sa neukáže tlačidlo „Přehrát
// online“, záložka Online, filter „online“, štatistika „dostupných online“,
// e-maily „film je online“ ani nahlasovanie odkazov; súvisiace API vracajú 404
// a administrácia online sekciu nezobrazuje. Údaje v databáze ostávajú
// nedotknuté — prípadné znovuzapnutie = zmeniť na true.
// ---------------------------------------------------------------------------
export const ONLINE_WATCHING_ENABLED = false;
