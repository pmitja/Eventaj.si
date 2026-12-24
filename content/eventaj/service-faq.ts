// Questions shown on the service page and on /pogosta-vprasanja.
import { retroPhotoDamageNote, retroPhotoDepositNote, retroVideoDamageNote, retroVideoDepositNote } from "./retro";
import { vintageExtendedPrints, vintageExtraHourPrice, vintagePackages } from "./vintage";

const [standard, premium, day] = vintagePackages;
const price = (amount: number) => `${amount.toLocaleString("sl-SI", { useGrouping: true })} €`;

export const retroPhotoFaq: [string, string][] = [
  ["Kako svatje fotografirajo brez zaslona?", "Pogledajo skozi iskalo in pritisnejo sprožilec. Camp Snap CS-PRO fotografije shrani v vgrajeni pomnilnik. Gostje ne potrebujejo telefona ali aplikacije."],
  ["Koliko fotoaparatov dobiva?", "V kompletu je pet napolnjenih fotoaparatov s paščki in kratkimi navodili. Položita jih na različne mize ali jih razdelita med prijatelje."],
  ["Koliko fotografij lahko posnamejo svatje?", "Na eno polnjenje do 500 na aparat oziroma skupaj do 2.500 fotografij. Dejansko število je odvisno tudi od uporabe bliskavice."],
  ["Kdaj prejmeva fotografije?", "V 3 do 5 dneh po vračilu kompleta pošljemo povezavo do zasebne spletne galerije. V njej lahko s svati pregledate in prenesete vse fotografije v polni ločljivosti."],
  ["Kako prevzameva in vrneva komplet?", "Možna sta osebni prevzem v Lenartu v Slovenskih goricah in pošiljanje po Sloveniji. Pogoje vračila potrdimo v ponudbi. Ob hkratnem najemu Photo Bootha ali 360° Bootha komplet pripeljemo in odpeljemo na dan dogodka."],
  ["Kolikšna je varščina?", retroPhotoDepositNote],
  ["Kaj če se fotoaparat izgubi ali poškoduje?", retroPhotoDamageNote],
  ["Ali je treba posebej plačati razvijanje?", "Ne. Fotografije so digitalne, prenos vseh posnetkov in spletna galerija pa sta vključena v najem."],
  ["Ali so fotoaparati primerni tudi za zabave?", "Da, razdelite jih med skupine na rojstnem dnevu, dekliščini, obletnici ali ekipnem dogodku podjetja."],
];

export const retroVideoFaq: [string, string][] = [
  ["Kako deluje Retro Handycam?", "Camp Snap CS-8 je digitalna kamera v slogu Super 8. Poglejte skozi iskalo in držite sprožilec, dokler želite snemati. Ob naslednjem pritisku se začne nov posnetek."],
  ["Kdo snema na poroki?", "Snemajo vajini svatje. Kamero zjutraj predajta pričama, zvečer pa naj kroži med mizami. V paketu so kratka navodila za goste."],
  ["Kdaj priporočate dve kameri?", "Za največ 60 svatov običajno zadostuje ena. Drugo priporočamo za večje poroke in za sočasno snemanje priprav na dveh lokacijah. Pri vseh dolžinah filma stane dodatnih 60 €."],
  ["Kdaj dobiva poročni film?", "V 5 do 7 dneh od vračila opreme pošljemo povezavo za prenos filma v visoki ločljivosti. Izbereta lahko 5 do 8 minut, 8 do 10 minut ali daljši film nad 10 minut."],
  ["Kolikšna je varščina?", retroVideoDepositNote],
  ["Kaj če se kamera izgubi ali poškoduje?", retroVideoDamageNote],
  ["Ali kamera nadomesti videografa?", "Za neprekinjen posnetek obreda in razločen zvok zaobljub priporočamo videografa. Svatje s kamero dodajo še svoj pogled na dan. Najem je mogoč tudi brez videografa."],
  ["Lahko kamero najamemo za drug dogodek?", "Da, tudi za rojstni dan, dekliščino ali dogodek podjetja. Za prevzem v Lenartu v Slovenskih goricah ali pošiljanje po Sloveniji se dogovorimo ob rezervaciji."],
];

export const vintageTravel =
  "Do 20 km od Lenarta v Slovenskih goricah je prevoz brezplačen. Za daljše poti strošek navedemo že v prvi ponudbi.";

export const vintageFaq: [string, string][] = [
  [
    "Za koliko oseb je primerna zaprta foto kabina?",
    "V kabini je prostor za dve osebi. Za zaveso se lahko fotografirata na samem. Za večje skupine priporočamo klasični odprti Photo Booth.",
  ],
  [
    "Kaj vključuje celodnevni najem?",
    `Za ${price(day.price)} je kabina na voljo ves dogodek, od dobrodošlice do zadnjega plesa. Vključeni so do 800 foto trakov ali 400 velikih fotografij, grafika po meri, album, asistent in digitalna galerija vseh posnetkov.`,
  ],
  [
    "Ali dobimo tudi album s foto trakovi?",
    "Da, v vseh paketih so album, pisala in lepilo. Gostje en izvod foto traku prilepijo v album in dopišejo posvetilo, drugega obdržijo.",
  ],
  [
    "Koliko prostora potrebujemo za postavitev?",
    "Predvidite približno 2 × 2 m ravne podlage in dostop do običajne vtičnice (230 V). Kabino lahko postavimo v dvorani ali pod pokritim, suhim šotorom. Pred dogodkom skupaj preverimo dostop in prostor.",
  ],
  [
    "Koliko stane najem za poroko?",
    `Triurni najem stane ${price(standard.price)}, štiriurni ${price(premium.price)}, celodnevni pa ${price(day.price)}. Triurni in štiriurni paket vključujeta do 300 tiskov, najem za 5 ur ali več pa ${vintageExtendedPrints}. Vsaka dodatna ura po štirih urah stane ${price(vintageExtraHourPrice)}. Točno ceno za vaš datum in lokacijo potrdimo v pisni ponudbi v 24 urah.`,
  ],
  [
    "Ali kabino pripeljete tudi v Ljubljano, Maribor in na Primorsko?",
    `Da, kabino pripeljemo in postavimo po vsej Sloveniji, tudi v Celju, na Ptuju, v Murski Soboti, Kopru in na Gorenjskem. ${vintageTravel}`,
  ],
];
