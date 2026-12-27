# Import článku na KrálFilmu

V administrácii otvorte novú správu alebo koncept. V záložke Text rozbaľte **Import článku**, v jednom výbere označte JSON alebo Markdown spolu s obrázkami a kliknite na **Načíst do editoru**. Názvy súborov musia byť jedinečné a zhodovať sa vrátane veľkosti písmen. Použite súbory bez ciest alebo verejné HTTPS adresy. Vzdialené adresy sa iba odkazujú.

## JSON

```json
{
  "title": "Tri filmy festivalu",
  "summary": "Redakčný výber z festivalového programu.",
  "tags": ["festival","film","kino","dráma","výber"],
  "coverImage": "prvy.jpg",
  "blocks": [
    {"kind":"text","text":"Úvod článku v **Markdowne**."},
    {"kind":"podium","heading":"TOP 3","text":"Prvý;Režisér A;5;/film/prvy\nDruhý;Režisér B;4;/film/druhy\nTretí;Režisér C;4;/film/treti","images":["prvy.jpg","druhy.jpg","treti.jpg"]},
    {"kind":"wide","images":[{"url":"prvy.jpg","alt":"Hlavné postavy","caption":"Scéna z filmu","source":"Distribútor","rights":"Štúdio","ratio":"16/9","x":50,"y":30}]},
    {"kind":"chart","heading":"Návštevnosť","text":"Piatok;1200\nSobota;1800"},
    {"kind":"verdict","heading":"Verdikt","text":"Záver redakcie."}
  ]
}
```

Poradie obrázkov zodpovedá poradiu riadkov. Filmová karta používa riadok názov;réžia;hviezdičky 0 až 5;relatívna adresa;poradie. Orez je vratný, stred určujú percentá x a y. Podporované pomery sú auto, 16/9, 4/3, 1/1 a 2/3. Voliteľné movieId je interný identifikátor filmu.

Ďalšie typy sú heading, quote, info, photo, gallery, table, question, rank, film, compare, columns, metric, timeline a pros. Tabuľka používa prvý riadok ako hlavičku, bunky oddeľte tabulátorom alebo bodkočiarkou. Pri columns a pros oddeľte časti samostatným riadkom s tromi pomlčkami. Časová os používa riadky dátum;udalosť.

## Markdown

Úvodné metadáta používajú jednoduché riadky kľúč a hodnota. Rozšírený blok zapíšte na jeden riadok.

```markdown
---
tags: festival, film, kino, dráma, výber
coverImage: prvy.jpg
---
# Festivalový denník

Úvod článku.

![Hlavné postavy](prvy.jpg) | Scéna z filmu | Distribútor | Štúdio

[[kf:{"kind":"chart","heading":"Návštevnosť","text":"Piatok;1200\nSobota;1800"}]]
```

## Rozhranie pre koncepty

POST /api/admin/news/drafts vytvorí koncept. PUT /api/admin/news/drafts?id=ID nahradí obsah existujúceho konceptu. Požiadavka vyžaduje redakčné prihlásenie webu alebo aplikácie. Redaktor môže upravovať iba vlastné koncepty. Administrátor môže upraviť ľubovoľný koncept. Telo je celý článok (application/json alebo text/markdown) s HTTPS adresami už nahraných obrázkov. Server vracia id, slug a isDraft. Ignoruje authorId, publishAt aj isDraft zo vstupu. Chybný obsah vráti 400, chýbajúce oprávnenie 403 a nedostupný koncept 409.

Na server uložte koncept ručne. Automatická história posledných ôsmich zmien je viazaná na aktuálnu kartu prehliadača. Náhľad PC a mobil otvára poslednú uloženú verziu v samostatnom okne. Pred publikovaním skontrolujte odkazy, licencie a výrez.
