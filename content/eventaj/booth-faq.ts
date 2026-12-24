// Shared by the public FAQ and the inbox.
export const boothFaq = {
  "photoSpace": "Photo Booth potrebuje približno 2,5 × 2 m prostora. Poskrbimo za profesionalno osvetlitev in ozadje, ki se ujema z vašo dekoracijo.",
  "outdoors": "Da, če je zagotovljena streha ali pokrit prostor za zaščito pred vremenskimi vplivi ter dostop do elektrike.",
  "printing": "Fotografije so natisnjene takoj! V nekaj sekundah po fotografiranju gostje prejmejo visokokakovostne tiskane fotografije, ki jih lahko odnesejo domov kot spomin.",
  "gallery": "Posamezne fotografije lahko gostje med dogodkom delijo prek QR kode. Vse fotografije prejmete v zasebni digitalni galeriji najkasneje v 48 urah po dogodku.",
  "setup": "V ceno najema je vključena profesionalna postavitev Photo Booth naprave, testiranje opreme in prisotnost asistenta, ki vodi goste ter poskrbi za rekvizite in personalizirane predloge.",
  "videoSpace": "Priporočamo približno 3 × 3 m prostora za optimalno izkušnjo. Poskrbimo za varno postavitev in nemoteno gibanje gostov.",
  "videoDelivery": "Posnetki so na voljo takoj! Gostje jih lahko delijo preko QR kode ali Airdrop-a. Po dogodku prejmete tudi vse posnetke v visoki ločljivosti."
} as const;

/** /photo-booth/faq */
export const photoBoothFaqPage = [
  {
    question: "Ali dobimo fotografije v digitalni obliki?",
    answer:
      "Da, poleg tiskanih fotografij prejmete tudi vse fotografije v digitalni obliki v visoki ločljivosti. Fotografije so primerne za tisk in deljenje na družbenih omrežjih.",
  },
  {
    question: "Kako hitro so fotografije natisnjene?",
    answer:
      boothFaq.printing,
  },
  {
    question: "Kakšen prostor potrebujemo za Photo Booth?",
    answer:
      boothFaq.photoSpace,
  },
  {
    question: "Kako poteka rezervacija najema?",
    answer:
      "Rezervacija najema Photo Booth poteka preko telefona +386 31 285 143 ali e-pošte info@eventaj.si. Posredujte nam datum, lokacijo in okvirni urnik, mi pa pripravimo ponudbo in pogodbo za potrditev termina.",
  },
  {
    question: "Ali pokrivate Ljubljano, Maribor, Celje in Primorsko?",
    answer:
      "Da, Eventaj.si pokriva celotno Slovenijo. Brezplačen prevoz z vključeno postavitvijo nudimo do 20 km iz Lenarta v Slovenskih goricah, za ostale regije pripravimo jasno ponudbo z doplačilom za potne stroške.",
  },
  {
    question: "Ali je v ceno vključena postavitev in asistenca?",
    answer:
      boothFaq.setup,
  },
  {
    question: "Kako je z dodatnimi kilometri ali daljšim najemom?",
    answer:
      "Vsak paket vključuje brezplačen prevoz do 20 km in dogovorjeno trajanje (2–4 ure). Za daljše razdalje ali dodatne ure pripravimo jasno ponudbo, zato nam ob povpraševanju sporočite lokacijo in želene čase.",
  },
  {
    question: "Kaj je potrebno za najem Photo Bootha?",
    answer:
      "Potrebno je imeti dostop do elektrike. V kolikor želite rezervirati Photo Booth, vas prosimo kontaktirajte.",
  },
  {
    question: "Kaj vključuje najem Photo Bootha?",
    answer:
      "Najem vključuje foto kabino, profesionalno opremo, rekvizite, personalizirane predloge za fotografije, tiskanje na licu mesta in pomoč asistenta.",
  },
  {
    question: "Ali lahko uporabljamo Photo Booth na prostem?",
    answer:
      boothFaq.outdoors,
  },
  {
    question: "Koliko časa lahko najamemo Photo Booth?",
    answer:
      "Ponujamo različne pakete najema, od nekaj ur do celodnevnega dogodka, odvisno od vaših potreb.",
  },
  {
    question: "Kakšne vrste dogodkov so primerne za Photo Booth?",
    answer:
      "Photo Booth je idealen za poroke, rojstne dneve, korporativne dogodke, promocije, sejme in zabave.",
  },
  {
    question: "Kdaj je treba rezervirati Photo Booth?",
    answer:
      "Priporočamo, da rezervacijo opravite čim prej, saj so termini pogosto zasedeni, zlasti ob vikendih.",
  },
  {
    question: "Ali je možno prilagoditi ozadje?",
    answer:
      "Da, nudimo različna ozadja ali izdelamo unikatno ozadje, ki ustreza vaši tematiki.",
  },
  {
    question: "Kako je s plačilom?",
    answer:
      "Avansa ni. Celoten znesek poravnate z bančnim nakazilom najkasneje 72 ur pred začetkom dogodka. Podjetja lahko plačajo po dogodku na podlagi računa, morebitno varščino pa vnaprej.",
  },
  {
    question: "Ali ponujate tematske Photo Booth-e?",
    answer:
      "Da, pripravimo tematski Photo Booth, ki se ujema z vašim dogodkom (npr. retro, glam, boho).",
  },
  {
    question: "Kako hitro po dogodku dobimo digitalne fotografije?",
    answer:
      boothFaq.gallery,
  },
];

/** /360-photo-booth/faq */
export const booth360FaqPage = [
  {
    question: "Kako deluje 360° Booth?",
    answer:
      "360° Booth deluje tako, da gosta postavimo na platformo, kamera pa kroži okoli in posname 360-stopinjski video. Videoposnetki so nato na voljo za takojšnje deljenje ali prilagoditev.",
  },
  {
    question: "Kako velik prostor potrebujemo za 360° Booth?",
    answer:
      boothFaq.videoSpace,
  },
  {
    question: "Ali lahko prilagodite ozadje in efekte?",
    answer:
      "Da, ponujamo popolno prilagoditev! Od izbire ozadja do posebnih efektov in personaliziranih okvirjev - vse prilagodimo vašim željam.",
  },
  {
    question: "Kako hitro dobimo posnetke?",
    answer:
      boothFaq.videoDelivery,
  },
  {
    question: "Kako se rezerviram?",
    answer:
      "Pošljite povpraševanje na spletni strani, pokličite na +386 31 285 143 ali pišite na info@eventaj.si. Sporočite datum, lokacijo in okvirni urnik, mi pa pripravimo ponudbo.",
  },
  {
    question: "Ali potrebujem posebno mesto za 360° Booth?",
    answer:
      "Da, priporočamo odprt prostor približno 3 × 3 m, da zagotovimo varno uporabo in dovolj prostora za goste.",
  },
  {
    question: "Koliko časa potrebujete za postavitev?",
    answer:
      "Za postavitev 360° Bootha potrebujemo približno 30–45 minut. Postavitev se ne šteje v čas najema.",
  },
  {
    question: "Ali lahko prilagodim videoposnetke z logotipom ali grafiko?",
    answer:
      "Seveda! Nudimo popolno prilagoditev videoposnetkov, vključno z logotipi, grafikami in celo glasbeno podlago.",
  },
  {
    question: "Kako dostopajo gostje do svojih videoposnetkov?",
    answer:
      "Videoposnetki so na voljo takoj prek QR kode, e-pošte ali deljenja na družabnih omrežjih.",
  },
  {
    question: "Ali je potrebna električna energija?",
    answer:
      "Da, za delovanje 360° Booth potrebujemo električni priključek (220V) v bližini postavitve.",
  },
  {
    question: "Ali lahko 360° Booth uporabljamo na prostem?",
    answer:
      "Da, vendar je potrebna zaščita pred vremenskimi vplivi (npr. streha ali šotor), da zagotovimo varno in nemoteno delovanje.",
  },
  {
    question: "Ali lahko vključite dodatke, kot so rekviziti?",
    answer:
      "Seveda! Nudimo različne rekvizite, ki popestrijo izkušnjo in dodajo zabavo videoposnetkom.",
  },
  {
    question: "Kakšna je največja teža, ki jo platforma podpira?",
    answer:
      "Platforma ima premer 100 cm in sprejme posameznike, pare ali skupine do 4 osebe hkrati.",
  },
  {
    question: "Kako dolgo traja snemanje in obdelava videoposnetkov?",
    answer:
      "Snemanje posameznega videoposnetka traja približno 15-30 sekund, obdelava in dostava pa sta samodejni in hitri.",
  },
];
