import { qrGalleryFaqs, qrGalleryUseCases, qrGalleryWeddingFaqs } from "@/content/qr-gallery";
import { booth360FaqPage, photoBoothFaqPage } from "./booth-faq";
import { booth360FaqItems, faqItems } from "./data";
import { equipmentFaq, equipmentProducts } from "./equipment";
import { eventLandings } from "./event-pages";
import { generalFaq } from "./general-faq";
import { celje, ljubljana, maribor } from "./photo-booth-cities";
import { photographerFaq } from "./photographer";
import { retroPhoto, retroVideo } from "./retro";
import { retroPhotoFaq, retroVideoFaq, vintageFaq } from "./service-faq";
import { vintagePath } from "./vintage";

type Qa = { q: string; a: string };
export type FaqEntry = Qa & {
  /** Product the question belongs to, when the question alone does not say. */
  label?: string;
  href?: string;
};
export type FaqGroup = {
  id: string;
  title: string;
  link?: { href: string; label: string };
  items: FaqEntry[];
};

const fromPairs = (pairs: ReadonlyArray<readonly [string, string]>): Qa[] => pairs.map(([q, a]) => ({ q, a }));
const fromPage = (items: ReadonlyArray<{ question: string; answer: string }>): Qa[] =>
  items.map(({ question, answer }) => ({ q: question, a: answer }));
const labelled = (label: string, href: string, items: ReadonlyArray<Qa>): FaqEntry[] =>
  items.map(({ q, a }) => ({ q, a, label, href }));

/**
 * Service pages repeat the same questions about space, booking and travel, so only the ones
 * listed here are taken. A reworded question fails the build instead of quietly disappearing.
 */
function pick(items: ReadonlyArray<Qa>, ...questions: string[]): Qa[] {
  return questions.map((question) => {
    const item = items.find(({ q }) => q === question);
    if (!item) throw new Error(`Vprašanja ni več v viru: ${question}`);
    return { q: item.q, a: item.a };
  });
}
const pickEvent = (slug: string, ...questions: string[]) => pick(eventLandings[slug].faq, ...questions);

export const faqGroups: FaqGroup[] = [
  {
    id: "rezervacija",
    title: "Rezervacija in plačilo",
    link: { href: "/cenik", label: "Cenik" },
    items: [
      ...pick(generalFaq, "Kako rezerviram najem Photo Bootha?"),
      ...pick(faqItems, "Koliko časa pred dogodkom moram rezervirati?"),
      ...pick(
        generalFaq,
        "Kako je s plačilom?",
        "Koliko časa lahko najamemo Photo Booth ali 360° Booth?",
        "Kaj se zgodi v primeru, da poškodujete izposojeno opremo?",
      ),
      {
        // Same rules as section 3 of /pogoji-uporabe.
        q: "Kaj če se dogodek premakne ali odpove?",
        a: "Termin lahko brez stroškov spremenite najmanj 14 dni pred dogodkom, če je novi datum prost. Ker avansa ni, je odpoved do 72 ur pred začetkom dogodka brezplačna. Sporočite nam jo čim prej po e-pošti ali telefonu. Pri izdelkih po meri je odpoved brezplačna do potrditve osnutka, po potrditvi pa plačate celotno ceno izdelka.",
      },
    ],
  },
  {
    id: "postavitev",
    title: "Postavitev in potek",
    items: [
      ...pick(faqItems, "Kakšen prostor potrebujete za postavitev?"),
      ...pick(
        generalFaq,
        "Kako dolgo traja postavitev Photo Bootha ali 360° Bootha?",
        "Ali je potrebna električna napeljava?",
        "Ali lahko uporabljamo Photo Booth ali 360° Booth na prostem?",
        "Ali je med dogodkom ves čas prisoten tehnik?",
        "Kakšne rekvizite priskrbite?",
        "Kam se shranjujejo posnete fotografije iz Photo Bootha in videoposnetki iz 360° Bootha?",
      ),
    ],
  },
  {
    id: "prevoz",
    title: "Prevoz in lokacije",
    items: [
      ...pick(faqItems, "Ali je prevoz vključen v ceno?"),
      ...pick(generalFaq, "Kakšni so stroški prevoza?"),
      ...pick(faqItems, "Ali photo booth pripeljete tudi v Ljubljano, Maribor ali Celje?"),
      ...pick(
        maribor.faq,
        "Koliko stane najem photo bootha v Mariboru?",
        "Ali je prevoz v Maribor vključen v ceno?",
        "Ali lahko ob photo boothu v Mariboru najamemo tudi 360° booth ali stoječe barske mize?",
        "Ali je možen osebni ogled opreme pred dogodkom?",
      ),
      ...pick(
        ljubljana.faq,
        "Ali photo booth pripeljete tudi v Ljubljano in okolico?",
        "Koliko stane najem photo bootha v Ljubljani in kako je s prevozom?",
        "Kaj potrebuje lokacija v Ljubljani za postavitev photo bootha?",
        "Ali lahko najamemo tudi 360° photo booth ali QR galerijo v Ljubljani?",
      ),
      ...pick(
        celje.faq,
        "Koliko stane najem photo bootha v Celju?",
        "Kako se obračuna prevoz za Celje in Savinjsko regijo?",
        "Ali delate tudi na porokah v okolici Celja, Žalca in Laškega?",
        "Kaj pa če želimo najem podaljšati med dogodkom?",
      ),
    ],
  },
  {
    id: "photo-booth",
    title: "Photo Booth",
    link: { href: "/photo-booth", label: "O Photo Boothu" },
    items: [
      ...pick(
        generalFaq,
        "Kaj vključuje najem Photo Bootha?",
        "Kaj je potrebno za najem Photo Bootha?",
        "Kako hitro so fotografije natisnjene?",
        "Ali prejmemo fotografije tudi v digitalni obliki?",
      ),
      ...pick(faqItems, "Kaj se zgodi s fotografijami po dogodku?"),
      ...pick(generalFaq, "Ali lahko prilagodim izgled fotografij?", "Ali lahko prilagodite ozadje?"),
      ...pick(
        fromPage(photoBoothFaqPage),
        "Ali ponujate tematske Photo Booth-e?",
        "Kakšne vrste dogodkov so primerne za Photo Booth?",
        "Kako je z dodatnimi kilometri ali daljšim najemom?",
      ),
    ],
  },
  {
    id: "360-booth",
    title: "360° Booth",
    link: { href: "/360-photo-booth", label: "O 360° Boothu" },
    items: [
      ...pick(
        generalFaq,
        "Kako deluje 360° Booth?",
        "Kako velik prostor potrebujemo za 360° Booth?",
        "Koliko oseb je lahko največ na platformi?",
        "Kako dolgo traja snemanje in obdelava videoposnetkov?",
      ),
      ...pick(booth360FaqItems, "Kako gostje dobijo svoje videe?", "Ali 360° Booth tiska fotografije?"),
      ...pick(generalFaq, "Ali lahko prilagodite videoposnetke z logotipom ali grafiko?"),
      ...pick(booth360FaqItems, "Lahko prilagodimo glasbo in videz videov?"),
      ...pick(fromPage(booth360FaqPage), "Ali lahko vključite dodatke, kot so rekviziti?"),
    ],
  },
  {
    id: "vintage",
    title: "Vintage foto kabina",
    link: { href: vintagePath, label: "O Vintage Photo Boothu" },
    items: fromPairs(vintageFaq),
  },
  {
    id: "retro",
    title: "Retro fotoaparati in kamera",
    items: [
      ...labelled(retroPhoto.name, retroPhoto.path, fromPairs(retroPhotoFaq)),
      ...labelled(retroVideo.name, retroVideo.path, fromPairs(retroVideoFaq)),
    ],
  },
  {
    id: "qr-galerija",
    title: "QR galerija",
    link: { href: "/qr-galerija", label: "O QR galeriji" },
    items: [
      ...fromPairs(qrGalleryFaqs),
      ...pick(
        fromPairs(qrGalleryWeddingFaqs),
        "Kdaj naj ustvarim galerijo?",
        "Kaj če starejši gostje ne znajo skenirati?",
        "Ali lahko odstranim posamezno fotografijo?",
      ),
      ...pick(
        fromPairs(qrGalleryUseCases.flatMap(({ faq }): ReadonlyArray<readonly [string, string]> => faq)),
        "Ali galerija nadomesti poročnega fotografa?",
        "Kam naj postaviva QR kodo?",
        "Lahko fotografije dodajo tudi naslednji dan?",
        "Za katere dogodke je galerija primerna?",
        "Lahko galerijo med dogodkom pokažemo na zaslonu?",
        "Lahko kodo dodamo na obstoječe materiale?",
        "Kje koda najbolje deluje?",
        "Je galerija primerna za večdnevni dogodek?",
      ),
    ],
  },
  {
    id: "fotograf",
    title: "Fotografiranje dogodkov",
    link: { href: "/fotografiranje-dogodkov", label: "O fotografiranju" },
    items: [...photographerFaq],
  },
  {
    id: "poroke",
    title: "Poroke",
    link: { href: "/photo-booth-za-poroko", label: "Photo Booth za poroko" },
    items: [
      ...pickEvent(
        "photo-booth-za-poroko",
        "Kdaj naj rezervirava termin za poroko?",
        "Ali se dizajn tiska ujema z najinimi vabili?",
        "Kako dolgo je ekipa prisotna na poroki?",
      ),
      ...pickEvent("360-booth-za-poroko", "Lahko izbereva glasbo za posnetke?"),
    ],
  },
  {
    id: "praznovanja",
    title: "Rojstni dnevi in obletnice",
    link: { href: "/photo-booth-za-rojstni-dan", label: "Photo Booth za rojstni dan" },
    items: [
      ...pickEvent(
        "photo-booth-za-rojstni-dan",
        "Ali deluje tudi v domačem prostoru ali šotoru?",
        "Lahko tisk prilagodimo slavljencu?",
        "Koliko gostov lahko uporablja booth?",
      ),
      ...pickEvent("360-booth-za-rojstni-dan", "Lahko video prilagodimo slavljencu?"),
      ...pickEvent(
        "photo-booth-za-obletnico",
        "Ali je booth primeren tudi za starejše goste?",
        "Lahko pripravite spominsko knjigo?",
      ),
    ],
  },
  {
    id: "podjetja",
    title: "Podjetja, sejmi in festivali",
    link: { href: "/photo-booth-za-poslovni-dogodek", label: "Photo Booth za podjetja" },
    items: [
      ...pickEvent(
        "photo-booth-za-poslovni-dogodek",
        "Ali lahko račun izstavite podjetju?",
        "Ali lahko fotografije prilagodite naši blagovni znamki?",
      ),
      ...pickEvent(
        "360-booth-za-poslovni-dogodek",
        "Ali lahko video popolnoma prilagodite naši znamki?",
        "Kako dostopamo do posnetkov po dogodku?",
      ),
      ...pickEvent(
        "360-booth-za-promocijo",
        "Kako brandiramo izkušnjo?",
        "Ali deluje tudi na sejmih in zunanjih lokacijah?",
        "Ali dobimo posnetke za nadaljnjo uporabo?",
      ),
      ...pickEvent(
        "360-booth-za-festival",
        "Koliko obiskovalcev lahko sprejme booth?",
        "Lahko v video vključimo sponzorje?",
        "Ali ponujate najem za več dni?",
      ),
    ],
  },
  {
    id: "oprema",
    title: "Oprema za dogodke",
    link: { href: "/oprema-za-dogodke", label: "Vsa oprema" },
    items: [
      ...equipmentFaq,
      ...equipmentProducts.flatMap((product) =>
        labelled(product.name, `/oprema-za-dogodke/${product.slug}`, product.faq),
      ),
    ],
  },
];
