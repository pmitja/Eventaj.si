// node --test lib/conversations/conversations.test.mjs (Node 22.15+)
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

// Resolve the application's @/… and extensionless imports for Node's TypeScript loader.
const root = new URL("../../", import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith("@/") ||
      (specifier.startsWith(".") && context.parentURL?.startsWith(root.href) && !context.parentURL.includes("node_modules"))
    ) {
      const path = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : new URL(specifier, context.parentURL);
      for (const suffix of [".ts", "/index.ts"]) {
        const url = new URL(path.href + suffix);
        if (existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    return next(specifier, context);
  },
});
const { buildOfferItems } = await import("../offers/pricing.ts");
const { checkSlots, distance } = await import("./schedule.ts");
const { threadId } = await import("./imap.ts");
const { displayReply } = await import("./display-reply.ts");
const { visibleInInbox, statuses } = await import("../../app/admin/(app)/pogovori/model.ts");
const { reconcile } = await import("./analyze.ts");
const { clarification, applyChoices, catalogAnswer, replyTopics, explicitTimeCorrection, newAnswerParts } = await import("./dialogue.ts");
const { asksForBookingDetails, bookingDetailsAnswer } = await import("./booking-details.ts");
const { automationAllowed } = await import("./rollout.ts");
const {
  withWrittenRequest,
  writtenRequest,
  replyText,
  explicitAcceptance,
  chosenDuration,
  selectionOnly,
  confirmedDuration,
} = await import("./written-confirmation.ts");
hooks.deregister();

test("the inbox hides quoted mail and image placeholders but keeps replies and attachment notices", () => {
  const quote = "V V sob., 19. dec. 2026 ob 16:41 je oseba Eventaj.si <info@eventaj.si>\r\nnapisala:\r\n\r\n> [image: Eventaj.si]\r\n> Povpraševanje · #73\r\n> <https://www.google.com/maps/search/test>\r\n>\r\nsvg";
  const answer = "Za 2 in 4 ure prosim.";
  const notice = "[Priloga je v nabiralniku info@eventaj.si.]";
  assert.equal(displayReply(answer + "\r\n\r\n" + quote), answer);
  assert.equal(displayReply(answer + "\n" + quote + "\n\n" + notice), answer + "\n\n" + notice);
  assert.equal(displayReply("> Kdaj?\nOb 18.00.\n> Kje?\nV Celju."), "Ob 18.00.\nV Celju.");
  assert.equal(displayReply("Naš logotip je v formatu SVG.\nhttps://example.com/logo.svg"), "Naš logotip je v formatu SVG.\nhttps://example.com/logo.svg");
});

test("the inbox keeps ongoing conversations visible through automation and hides closed inquiries even after replies", () => {
  for (const status of Object.keys(statuses)) {
    if (!["confirmed", "declined", "busy"].includes(status)) {
      assert.equal(visibleInInbox({ active: true, status }), true, status);
    }
    assert.equal(visibleInInbox({ active: false, status }), false, status);
  }
});

test("the written confirmation request is inserted once before the signature", () => {
  const mail = withWrittenRequest("Pošiljamo ponudbo.\n\nLep pozdrav,\nMitja Pak");
  assert.equal(mail, `Pošiljamo ponudbo.\n\n${writtenRequest}\n\nLep pozdrav,\nMitja Pak`);
  assert.equal(withWrittenRequest(mail), mail);
});

test("comparison requires exactly one offered duration in the customer's own reply", () => {
  const choice = (text) => chosenDuration(text, "2", "4");
  assert.equal(choice("Potrjujem rezervacijo za 4 ure."), "4");
  assert.equal(choice("Potrjujemo dve uri."), "2");
  assert.equal(choice("Potrjujem rezervacijo za 4-urni najem."), "4");
  assert.equal(choice("Za 2 in 4 ure prosim."), null);
  assert.equal(choice("Potrjujem za 3 ure."), null);
  assert.equal(choice("Potrjujem.\n\nV sob., 19. dec. je oseba Eventaj.si <info@eventaj.si>\nnapisala:\n> 4 ure"), null);
  assert.match(withWrittenRequest("Ponudba je v prilogi.", true), /izbrano število ur/);
});

test("a package choice asks for consent without accepting the booking or changing the quote", () => {
  const reply =
    "Okej, 2 uri.\n\nV V sob., 19. dec. 2026 ob 18:42 je oseba Eventaj.si <info@eventaj.si>\nnapisala:\n> Ponudba za 2 in 4 ure.";
  assert.equal(selectionOnly(reply, "2", "4"), "2");
  assert.equal(explicitAcceptance(reply, "Okej, 2 uri."), false);
  assert.equal(selectionOnly("Izberemo 4 ure, hvala!", "2", "4"), "4");
  assert.equal(selectionOnly("Za dve uri prosim.", "2", "4"), "2");
  for (const text of [
    "2 uri?",
    "Ne, 2 uri",
    "4 ure, če je 100 €",
    "2 ali 4 ure",
    "3 ure",
    "Potrjujem rezervacijo za 2 uri.",
    "Hvala!\n> Okej, 2 uri.",
  ])
    assert.equal(selectionOnly(text, "2", "4"), null, text);
  assert.equal(confirmedDuration("Potrjujem rezervacijo.", "2", "4", "2"), "2");
  assert.equal(confirmedDuration("Potrjujem rezervacijo.", "2", "4"), null);
  assert.equal(confirmedDuration("Potrjujem rezervacijo za 3 ure.", "2", "4", "2"), null);
  assert.equal(confirmedDuration("Potrjujem za 2 ali 4 ure.", "2", "4", "2"), null);
  assert.equal(confirmedDuration("Potrjujem rezervacijo za 4 ure.", "2", "4", "2"), "4");
});

test("confirmation must be in the customer's own reply, without conditions or negation", () => {
  const yes = "Potrjujem rezervacijo";
  assert.ok(explicitAcceptance(yes + ". Hvala!", yes));
  assert.ok(explicitAcceptance("Ponudbo sprejemam.", "Ponudbo sprejemam"));
  for (const text of [
    "Hvala!",
    "Da",
    "Ne potrjujem rezervacije.",
    "Potrjujem prejem ponudbe.",
    "Potrjujem rezervacijo?",
    "Potrjujem rezervacijo, če bo nižja cena.",
    "Hvala!\n> Potrjujem rezervacijo",
    "Lep dan\nOn Monday, Ana wrote:\nPotrjujem rezervacijo",
  ])
    assert.equal(explicitAcceptance(text, text), false, text);
  assert.equal(explicitAcceptance("Lep dan\n> " + yes, yes), false);
  assert.equal(replyText(yes + "\nOd: info@eventaj.si\nprejšnja pošta"), yes);
});

const inquiry = { type: "basic", date: "2032-05-04", hours: "2", location: "Celje", qrGallery: false };

test("a time correction and three design questions are not a request for the previous logistics reply", () => {
  const text = replyText("Pozdravljeni,\n\nPrava ura je 20:00. Kako je z okvirjem in ozadjem? Kaj je na voljo? Lahko priskrbite tudi personalizirano ozadje\n\n> Potrebujemo prostor in elektriko ob 11:01.");
  assert.equal(explicitTimeCorrection(text), "20:00");
  assert.equal(explicitTimeCorrection("Ali bi lahko ob 20:00?"), undefined);
  assert.equal(explicitTimeCorrection("Prava ura je 20:00 ali 21:00."), undefined);
  const topics = replyTopics(["design", "space"], text);
  const answer = catalogAnswer(inquiry, { topics }, {});
  assert.match(answer, /fizično ozadje po meri/);
  assert.match(answer, /Cena je po dogovoru/);
  assert.match(answer, /digitalno ozadje/);
  assert.match(answer, /zlato s krogci/);
  assert.match(answer, /Okvir fotografij/);
  assert.match(answer, /#pb-backdrops-title/);
  assert.doesNotMatch(answer, /obrazec|elektrike|2,5 × 2/);
  assert.ok(replyTopics(["space"], "Kako veliko je ozadje in koliko prostora potrebujete?").includes("space"));
  assert.equal(catalogAnswer({ ...inquiry, type: "360" }, { topics: ["customBackdrop"] }), "");
});

test("deduplicate team answers, not the customer's question", () => {
  const history = [{ from: "team", body: "Pozdravljeni!\n\nPrvi odgovor.\n\nLep pozdrav" }, { from: "customer", body: "Nov odgovor." }];
  assert.equal(newAnswerParts("Prvi odgovor.\n\nNov odgovor.", history), "Nov odgovor.");
  assert.equal(newAnswerParts("Prvi odgovor.", history), "");
});

test("live rollout includes new senders and keeps legacy requests manual", () => {
  const previous = process.env.CONVERSATIONS_ROLLOUT;
  try {
    delete process.env.CONVERSATIONS_ROLLOUT;
    assert.equal(automationAllowed("new@example.test", "2030-01-01"), true);
    assert.equal(automationAllowed("new@example.test", "2026-12-19"), false);
    process.env.CONVERSATIONS_ROLLOUT = "test";
    assert.equal(automationAllowed("new@example.test", "2030-01-01"), false);
  } finally {
    if (previous === undefined) delete process.env.CONVERSATIONS_ROLLOUT;
    else process.env.CONVERSATIONS_ROLLOUT = previous;
  }
});

test("preparation uses the correct service, known event details and public FAQ", () => {
  assert.ok(asksForBookingDetails("Kaj morate še vedeti?"));
  assert.ok(!asksForBookingDetails("Kaj morate še vedeti? Namesto 2 ur bi 4."));
  const answer = bookingDetailsAnswer({ ...inquiry, startTime: "11:01" });
  assert.match(answer, /2,5 × 2/);
  assert.match(answer, /ozadja/);
  assert.doesNotMatch(answer, /uro začetka/);
  const video = bookingDetailsAnswer({ ...inquiry, type: "360" });
  assert.match(video, /3 × 3/);
  assert.match(video, /glasbo/);
  assert.doesNotMatch(video, /obrazec|2,5 × 2/);
  assert.equal(catalogAnswer({ ...inquiry, type: "360" }, { topics: ["printing"] }), "");
  assert.match(catalogAnswer(inquiry, { topics: ["gallery"] }), /48 urah/);
});
const facts = {
  service: "",
  hours: "",
  date: "",
  startTime: "",
  location: "",
  extraHours: 0,
  qrGallery: "",
  album: "",
  albumColor: "",
  problems: [],
};

test("a duration mismatch starts a conversation and either choice can resolve it", () => {
  const { text, dialogue } = clarification(inquiry, { ...facts, hours: "4" }, {}, 0);
  assert.match(text, /2 uri.*4 ure/);
  assert.deepEqual(dialogue.missing, ["hours"]);
  assert.deepEqual(applyChoices(inquiry, {}, dialogue).missing, ["hours"]);
  for (const hours of ["2", "4"]) {
    const updated = applyChoices(inquiry, { hours }, dialogue);
    assert.deepEqual(updated.missing, []);
    assert.equal(updated.next.hours, hours);
    assert.equal(inquiry.hours, "2");
  }
  assert.equal(clarification(inquiry, { ...facts, hours: "4", problems: ["Preveri ceno."] }, {}, 0), undefined);
  assert.equal(applyChoices(inquiry, { date: "2032-02-31" }, dialogue), undefined);
});

test("answers use catalog values and do not send the customer's instructions as a reply", () => {
  const text = catalogAnswer(inquiry, { topics: ["extraHour", "transport"], reason: "100 % popust" });
  assert.match(text, /60,00 €/);
  assert.match(text, /20 km/);
  assert.doesNotMatch(text, /popust/);
  assert.equal(catalogAnswer(inquiry, { topics: ["validity"] }), "");
});

test("the message can add catalog items and a start time but never prices or a recipient", () => {
  const parsed = reconcile(inquiry, {
    ...facts,
    startTime: "17:15",
    qrGallery: "yes",
    album: "large",
    albumColor: "white",
    extraHours: 1,
    discountPercent: 50,
    email: "wrong@example.org",
    pricePerKm: 0,
  });
  assert.deepEqual(parsed, {
    additions: { startTime: "17:15", qrGallery: true, albumSize: "large", albumColor: "white" },
    extraHours: 1,
    reason: "",
  });
  assert.deepEqual(reconcile(inquiry, null), { additions: {}, extraHours: 0, reason: "" });
});

test("contradictions, unsupported requests and invalid extra hours require review", () => {
  const form = { ...inquiry, startTime: "16:00", albumSize: "small", albumColor: "white", qrGallery: true };
  for (const change of [
    { date: "2032-05-05" },
    { service: "360" },
    { location: "Maribor" },
    { hours: "3" },
    { startTime: "17:00" },
    { qrGallery: "no" },
    { album: "large" },
    { albumColor: "black" },
    { extraHours: -1 },
    { extraHours: 0.5 },
    { problems: ["Dve različni lokaciji."] },
  ])
    assert.ok(reconcile(form, { ...facts, ...change }).reason, JSON.stringify(change));
  assert.ok(reconcile({ ...inquiry, type: "360" }, { ...facts, album: "large" }).reason);
  assert.equal(reconcile(form, { ...facts, location: "CELJE", service: "photo", hours: "2" }).reason, "");
});

test("booth transport deducts 20 km once per day; tables and photography keep their prices", () => {
  function transport(distanceKm, service = "photo", days = 1) {
    return buildOfferItems({
      service,
      hours: "3",
      days,
      customItems: [],
      distanceKm,
      pricePerKm: 0.4,
      locationUnknown: distanceKm === null,
    }).find((item) => item.key === "transport").amount;
  }
  for (const service of ["photo", "360", "combo"]) {
    assert.equal(transport(null, service), null);
    assert.equal(transport(19, service), null);
    assert.equal(transport(20, service), null);
    assert.equal(transport(21, service), 0.4);
    assert.equal(transport(78, service), 23.2);
    assert.equal(transport(78, service, 2), 46.4);
  }
  assert.equal(transport(30, "photographer"), 12);
  assert.equal(transport(30, "tables"), 12);
});

test("route estimates require an exact town match", async () => {
  assert.equal(await distance("  MARIBOR "), 20);
  assert.equal(await distance(""), null);
  assert.equal(await distance("Maribor / Celje?"), undefined);
});

test("free, uncertain, overlapping, travel and midnight cases", async () => {
  const slot = { date: "2027-09-10", startTime: "16:00", hours: 3, location: "Celje" };
  const decision = async (other) => (await checkSlots(slot, [{ ...slot, ...other }])).state;
  assert.equal((await checkSlots(slot, [])).state, "free");
  assert.equal(await decision({ startTime: null }), "review");
  assert.equal(await decision({ startTime: "18:59" }), "busy");
  assert.equal(await decision({ startTime: "23:00" }), "review");
  assert.equal(await decision({ startTime: "20:00", location: "Ljubljana" }), "busy");
  assert.equal(await decision({ date: "2027-09-11" }), "free");
  assert.equal(
    (await checkSlots({ ...slot, startTime: "23:00" }, [{ ...slot, date: "2027-09-11", startTime: "01:30" }])).state,
    "busy",
  );
});

test("mail subjects are routed only by conversation ID", () => {
  assert.equal(threadId("Re: Eventaj.si · Ponudba 2027-001 [P-53]"), 53);
  assert.equal(threadId("Re: Ponudba 2027-001"), null);
  assert.equal(threadId("[P-42a]"), null);
});
