# Pogovori

## Zagon

Samodejna obdelava je privzeto vključena za nova spletna povpraševanja ob omogočenem pošiljanju. Nastavitev `CONVERSATIONS_ROLLOUT=test` jo omeji na testni naslov. Pri Domenci naj produkcijski filter preverja oznako pogovora v zadevi brez omejitve na testnega pošiljatelja.

1. Namesti odvisnosti s `pnpm install --frozen-lockfile`. Za obstoječo bazo po nastavitvi `NEON_DB_URL` zaženi `node --env-file=.env scripts/conversations.mjs`. Za novo bazo to stori tudi `scripts/db-migrate.mjs`. Migracija ne pošilja sporočil.
2. Za ponudbe se uporabljajo obstoječi `ANTHROPIC_API_KEY`, `ANTHROPIC_WORKSPACE_ID` in `RESEND_API_KEY`. Resend mora dovoljevati pošiljanje z info@eventaj.si. V produkciji na Vercelu je samodejno pošiljanje vključeno. `CONVERSATIONS_SEND=false` ga izključi. Drugje se vključi samo z `CONVERSATIONS_SEND=true`. Ta nastavitev ne vpliva na obstoječi obvestili o prejemu obrazca.
3. Na strežniku nastavi `IMAP_PASSWORD` za info@eventaj.si. Privzeti strežnik je mail.eventaj.si na vratih 993 s TLS. Po potrebi nastavi `IMAP_HOST`. Aplikacija odpre samo INBOX v načinu za branje. Uporabi [nastavitve Domence](https://www.domenca.com/podpora/kb/kako-nastavim-svoj-program-za-e-posto-2/).
4. Na Vercelu nastavi `CRON_SECRET` na dolgo naključno vrednost, če še ni nastavljen. Obstoječe opravilo za datoteke uporablja isto spremenljivko. Po spremembah ponovno objavi aplikacijo. Skrivnosti sodijo v strežniške nastavitve okolja.
5. Za naslove zunaj seznama mest v `schedule.ts` nastavi `GOOGLE_ROUTES_API_KEY` z dostopom do [Routes API](https://developers.google.com/maps/documentation/routes/compute_route_directions). Ponudniku se posredujeta kraja poti. Brez ključa delujejo razdalje iz seznama, druge znane lokacije ostanejo za ročni vnos. Če lokacija ni podana, prevoza ni. Za stojnice se od enosmerne poti iz Lenarta odšteje 20 km, preostanek se obračuna po 0,40 €/km. Pri ročnem vnosu vnesi celotno razdaljo.

## Preverjanje

- Odpri `/admin/pogovori` kot skrbnik in izberi **Avtomatizacija → Osveži prejeto pošto**. Med uporabo se pogled osveži vsako minuto. Ob prvi sinhronizaciji se pregleda približno zadnjih 30 dni, nato čas od zadnjega uspešnega preverjanja z enodnevnim prekrivanjem.
- Prejemnik odgovori na info@eventaj.si. Sporočilo se shrani, če se ujemata naslov pošiljatelja in oznaka `[P-123]` ali številka poslane ponudbe v obliki `Ponudba 2026-001`. Ostala pošta in priloge ostanejo v nabiralniku. Odgovor ustavi opomnik. Pri primerjalni ponudbi odgovor »Okej, 2 uri.« izbere trajanje. Sistem na prostem terminu enkrat zaprosi za pisno potrditev te izbire. Po izrecni potrditvi preveri ponudbo in koledar, vpiše rezervacijo ter pri Photo Booth ali kombinaciji pošlje obrazec. Po telefonskem dogovoru lahko rezervacijo še vedno potrdi skrbnik.
- Pri `next dev` nastavi `LOCAL_INBOX_WATCH=true`, `CONVERSATIONS_SEND=true` in podatke za pošto. Med delovanjem lokalnega strežnika se za aktivne pogovore približno vsakih 15 sekund preveri nabiralnik, približno enkrat na minuto pa tudi čakajoča opravila in opomniki. Opomniki zahtevajo uspešno sinhronizacijo in se pošiljajo med 9. in 18. uro po slovenskem času.
- Na novem spletnem povpraševanju za stojnico preveri PDF, podpis, veljavnost in čas pošiljanja. Za preizkus uporabi lastni naslov. Stari zapisi in ročni vnosi se ne pošljejo samodejno. Opomniki so omejeni na ponudbe, poslane prek Pogovorov. Obstoječo ročno ustvarjeno ponudbo lahko pošlješ iz **Preglej osnutek**.
- `GET /api/conversations/sync` zahteva `Authorization: Bearer <CRON_SECRET>`. Vercel ga pokliče vsak dan ob 08.00 UTC. Najprej preveri nabiralnik, nato obravnava čakajoče vnose in opomnike. Brez uspešnega preverjanja ne pošlje opomnikov. Na drugem gostovanju nastavi enakovredno opravilo.
- Če je dostava nejasna, preveri dnevnik Resend. Odklep v Pogovorih sam ne pošlje ničesar. Če je ponudba prispela, jo v Povpraševanjih označi kot poslano, preden nadaljuješ. Zaščita pred ponovitvami uporablja različico pogovora v bazi ter [ključ za enkratno pošiljanje pri Resendu](https://resend.com/docs/dashboard/emails/idempotency-keys).
- Lokalni preizkusi brez pošiljanja so na voljo z `node --test lib/conversations/conversations.test.mjs` na Node 22.15 ali novejšem in `pnpm build`.
## Resend in Domenca

Po objavi na javni domeni HTTPS v Resend Webhooks dodaj pot `/api/webhooks/resend` za `email.received`. Podpisno skrivnost tega webhooka shrani v okolje strežnika kot `RESEND_WEBHOOK_SECRET` in ponovno objavi. Brez nje pot vrne 503. Za branje izvirnikov so še vedno potrebne nastavitve IMAP.

V Domenci ohrani lokalno dostavo v info@eventaj.si in posreduj kopijo odgovorov z oznako [P-številka] ali Ponudba LLLL-številka na izbrani naslov iz Resend Receiving (v kodi je shranjen le SHA-256 naslova). Najprej omeji pravilo na testnega pošiljatelja. Kopija vključuje tudi morebitne priloge. Ne spreminjaj zapisov MX.

Preveri original v INBOX, kopijo v Receiving, status 204 v Resend in en sam vnos ter pričakovani odgovor v Pogovorih tudi po ponovitvi dogodka. Status 204 sam ne dokazuje uvoza. Preverjanje po urniku ostane kot varovalo, če kopija prispe pred izvirnikom. Lokalni test brez pošiljanja z Node 26 je `node --test scripts/resend-hook.test.mjs`.
