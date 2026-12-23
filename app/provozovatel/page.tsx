import PublicContactForm from '@/components/PublicContactForm';
import InfoPage from '@/components/kf/InfoPage';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Provozovatel a kontakt' };

// Verejná stránka: kontakt na redakciu. Osobné údaje prevádzkovateľa sa na webe nezobrazujú.
export default function OperatorPage() {
  return (
    <InfoPage
      doc="provozovatel"
      title="Provozovatel a kontakt"
      intro={['KrálFilmu.cz je filmový a seriálový portál s novinkami ze světa filmu. Web provozuje redakce KrálFilmu.']}
      sections={[
        {
          id: 'kontakt',
          title: 'Napište nám',
          body: (
            <>
              <p>Formulář funguje i bez přihlášení — nahlášení obsahu, žádost o údaje, dotaz pro redakci nebo kontakt pro úřady (DSA). Odpovídáme česky, slovensky i anglicky.</p>
              <div className="kf-info-form"><PublicContactForm /></div>
            </>
          )
        }
      ]}
    />
  );
}
