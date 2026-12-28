# Soukromá analytika článků

Na /admin/analytics má přístup pouze účet vlastníka. Oko u článku započítá jedno čtení za článek a pražský den podle účtu nebo odhadu z IP a prohlížeče. Vlastníka a rozpoznanou síť vynechává. Sdílená síť tak může vyřadit i další čtenáře.

Podrobný přehled začíná souhlasem s analytikou. Počítá otevření článků, unikátní prohlížeče a návraty po 30 minutách. Historie návštěvy začíná i na titulce. Při návratu během sledovaného období je čtenář v souhrnu mezi vracejícími se. Součty unikátních napříč články se mohou překrývat. Identifikátor prohlížeče se obnoví po 90 dnech neaktivity nebo smazání dat.

U článku vyberte umístění odkazu na ČSFD a zkopírujte označenou URL. UTM popisuje původ odkazu, přeposlání zachová stejnou značku. Do parametrů nevkládejte osobní údaje. Přímý přístup zahrnuje i neznámý původ.

## Provoz

- Schéma ArticleEngagement obsahuje migrace v prisma/migrations. Aplikace umí chybějící tabulku vytvořit při prvním použití s oprávněním DDL.
- Cron voice-cleanup zajišťuje úklid detailů po 90 dnech a upozornění na růst čtenosti.
- Pro samostatný report Google nastavte na serveru GSC_CLIENT_EMAIL a GSC_PRIVATE_KEY pro servisní účet s přístupem ke sc-domain:kralfilmu.cz. Klíč nepatří do repozitáře. Po změně prostředí proveďte nové nasazení.
- Test node scripts/test-audience.cjs používá izolovaný PostgreSQL v PGlite. Vyžaduje @electric-sql/pglite.
