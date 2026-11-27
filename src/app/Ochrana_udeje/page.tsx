import Link from "next/link";
import "./och.css";

export default function Ochrana_Udaj() {
  return (
    <main className="gdpr-wrapper">
      <div className="gdpr-card">
        <div className="gdpr-topbar">
          <span className="gdpr-eyebrow">PRÁVNÍ DOKUMENT · GDPR</span>
          <Link
            href={{ pathname: "/", query: { info: true } }}
            className="gdpr-back-btn"
          >
            ← Zpět k rezervaci
          </Link>
        </div>

        <h1 className="gdpr-title">Prohlášení o ochraně osobních údajů</h1>

        <section className="gdpr-section">
          <h2>I. Základní ustanovení</h2>
          <p>
            1. Správcem osobních údajů podle článku 6 Nařízení Evropského
            parlamentu a Rady 2016/679 (GDPR) je <strong>TamaVik s.r.o.</strong>,
            IČ: <strong>21708835</strong>, se sídlem{" "}
            <strong>Chudenická 1059/30, Hostivař, 102 00 Praha</strong> (dále
            jen „správce“).
          </p>
          <p>2. Kontaktní údaje správce:</p>
          <ul>
            <li>
              Jméno a příjmení: <strong>Ihor Endzevych</strong>
            </li>
            <li>
              Adresa: <strong>Nádražní 486, 517 21 Týniště nad Orlicí</strong>
            </li>
            <li>
              E-mail: <strong>endzevych@icloud.com</strong>
            </li>
            <li>
              Telefon: <strong>+420 606 779 295</strong>
            </li>
          </ul>
        </section>

        <section className="gdpr-section">
          <h2>II. Zpracovávané údaje a zdroj</h2>
          <p>
            1. Zpracováváme pouze údaje, které nám poskytujete prostřednictvím
            rezervačního formuláře:
          </p>
          <ul>
            <li>Jméno a příjmení</li>
            <li>Telefonní číslo</li>
            <li>E-mailová adresa</li>
          </ul>
        </section>

        <section className="gdpr-section">
          <h2>III. Účel a právní důvod zpracování</h2>
          <p>
            1. Účel zpracování: Vaše údaje slouží výhradně k vytvoření a
            vyřízení rezervace.
          </p>
          <p>
            2. Právní důvod zpracování: Zpracování je nezbytné pro uzavření a
            plnění smlouvy (rezervace) na základě článku 6 odst. 1 písm. b)
            GDPR.
          </p>
        </section>

        <section className="gdpr-section">
          <h2>IV. Doba uchovávání údajů</h2>
          <p>
            1. Vaše osobní údaje uchováváme pouze po dobu potřebnou k vyřízení
            rezervace, konkrétně do 1 dne po uskutečnění rezervace.
          </p>
          <p>
            2. Po uplynutí této doby jsou všechny osobní údaje řádně vymazány.
          </p>
        </section>

        <section className="gdpr-section">
          <h2>V. Příjemci údajů</h2>
          <p>
            1. Vaše osobní údaje nejsou předávány třetím osobám, s výjimkou
            případů, kdy to zákon vyžaduje.
          </p>
        </section>

        <section className="gdpr-section">
          <h2>VI. Zabezpečení údajů</h2>
          <p>
            1. Správce zpracovává údaje jako firma a zavádí vhodná technická a
            organizační opatření k zabezpečení osobních údajů.
          </p>
          <p>
            2. K osobním údajům mají přístup pouze osoby pověřené zpracováním v
            rámci společnosti.
          </p>
        </section>

        <section className="gdpr-section">
          <h2>VII. Práva subjektu údajů</h2>
          <p>Máte právo:</p>
          <ul>
            <li>Požádat o přístup ke svým osobním údajům</li>
            <li>Požádat o opravu nebo výmaz osobních údajů</li>
            <li>Omezit zpracování osobních údajů</li>
            <li>Vznést námitku proti zpracování osobních údajů</li>
          </ul>
          <p>
            Pro uplatnění těchto práv nás prosím kontaktujte na výše uvedených
            kontaktních údajích.
          </p>
        </section>

        <section className="gdpr-section">
          <h2>VIII. Závěrečná ustanovení</h2>
          <p>
            1. Odesláním rezervace z internetového formuláře potvrzujete, že
            jste seznámeni s podmínkami ochrany osobních údajů a akceptujete je
            v celém rozsahu.
          </p>
          <p>
            2. Správce je oprávněn tyto podmínky kdykoli měnit. Aktuální verzi
            podmínek zveřejní na svých internetových stránkách.
          </p>
        </section>
      </div>
    </main>
  );
}
