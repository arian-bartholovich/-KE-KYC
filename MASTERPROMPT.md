# ÅKE – masterprompt

Bygg prototypen ÅKE i den här mappen. Läs hela den här filen och `mock-data.json` innan du börjar. Jag kan inte programmera, så förklara kort på enkel svenska vad du gjort och vad jag ska klicka på.

## 1. Vad ÅKE är
En AI-driven KYC-onboarding (kundkännedom enligt penningtvättsreglerna, AML) för bankkonton och kreditkort. Prototypen visas för teamet inför AI Safety Fixathon. Den ska främst **se riktigt snygg ut och kännas verklig**; den behöver inte fungera fullt ut. All data är hittepå, och AI, inloggning och backend simuleras.

- **ÅKE är B2B-infrastruktur som banker köper.** Kunden ser aldrig ÅKE: frågeflödet körs vitmärkt inuti bankens egen app, med bankens namn och färg. Banken (handläggaren) använder ÅKE:s analysverktyg, och där syns ÅKE fullt ut. Uppdelningen Kund/Bank i prototypen finns bara för att kunna visa båda perspektiven.
- **Kunden** får ett kort, spelifierat och anpassat frågeflöde i stället för ett långt formulär. Varje fråga förklarar kort varför banken frågar.
- **Banken** får en färdig riskbedömning där varje slutsats har en tydlig källa (lagparagraf), som en juridisk AI som alltid anger källa.
- **AI:n beslutar aldrig.** Den analyserar och rekommenderar; handläggaren godkänner, begär mer information eller eskalerar.
- **Den juridiska checklistan är vanlig kod:** flödet kan inte avslutas förrän alla obligatoriska krav är uppfyllda.

## 2. Uppgiften (Track 3 – Walma AI: "Europe at Full Speed. Accelerating Decision-Making")
- **Problem:** EU-regler, nationella lagar, myndigheters vägledning och interna policyer bildar ett regellandskap som nästan ingen ser som helhet. Det kostar tid och bromsar beslut.
- **Uppdrag:** ge organisationer överblick över reglerna och gör dem till snabbare, bättre underbyggda beslut som stödjer innovation och AI-säkerhet. Fokus är AI/digital teknik, men andra områden med liknande utmaningar är välkomna. Vårt område är AML, och ÅKE är självt ett AI-system under dessa regler.
- **Leverans:** en prototyp där någon fattar ett snabbare, bättre underbyggt beslut i ett konkret scenario. Det viktiga är att göra regelkomplexitet till konkreta insikter, utan att kompromissa med säkerhet eller ansvarsskyldighet.
- **Bonus:** utvärdera AI-lösningar mot lagar och policyer, begripligt för icke-tekniska beslutsfattare.

**Så svarar ÅKE** (prototypen ska visa detta tydligt):
| Uppgiften ber om | ÅKE |
|---|---|
| Snabbare, underbyggt beslut i konkret scenario | Handläggaren beslutar om en ny kund med färdig bedömning där varje slutsats har källa |
| Regelkomplexitet → insikter | Varje skäl är en konkret rekommendation med lagstöd, inte en lagsammanfattning |
| Koppla ihop regellager | Varje fråga kopplad till EU-regler, svensk lag, FI:s föreskrifter, GDPR eller bankpolicy |
| Förenkling | Skiljer lagkrav från bankpolicy; visar vad som *inte* behövde frågas och varför (GDPR uppgiftsminimering) |
| Trygga beslut | Grön juridisk checklista + källor visar när det är säkert att säga ja |
| Säkerhet och ansvar | Människan beslutar, rättvisetest, full logg med lagstöd |

## 3. Teknik och arkitektur
- Vite + React + TypeScript, Tailwind CSS, Framer Motion (alla animationer), lucide-react (ikoner, strokeWidth 1.5).
- Ingen backend. Data i `src/data/`: kopiera `rules`, `requirements`, `customers` och `officer` från `mock-data.json` till `src/data/mock-data.json`, och flytta `questions` till `src/data/questions.json` (lägg till fältet `gameType` på varje fråga).
- "AI" simuleras: korta fördröjningar, en "ÅKE tänker…"-indikator och text som skrivs ut tecken för tecken.
- All text i gränssnittet på **svenska**.
- Hitta inte på nya lagparagrafer; använd bara reglerna i datan.
- Komponenter i `src/components/`, skärmar i `src/screens/`, spel i `src/games/`, flödesmotor i `src/engine/`.

**Modulärt för spel och frågor** (jag lägger till egna spel och frågor senare; bygg infrastrukturen och designen nu):
- **Frågor som data:** alla frågor i `questions.json`, aldrig hårdkodade. Varje fråga har id, titel, "varför frågar vi"-text, regel-ID, vilket lagkrav den uppfyller, `showIf` och `gameType`. En ny fråga = en ny rad.
- **Spel som moduler:** varje spel är en egen komponent i `src/games/` med samma gränssnitt: får in frågan (titel, alternativ, inställningar) och lämnar svar i standardformat via `onAnswer`. Spelet vet inget om lagkrav, risk eller flödet. Ett register (`src/games/registry.ts`) kopplar `gameType` till komponent; ett nytt spel = en ny fil + en rad i registret. Saknas spelet visas standardkorten i stället för att krascha.
- **Motorn är skild från spelen:** `src/engine/` bestämmer nästa fråga (showIf), räknar uppfyllda lagkrav, styr kravräknaren, äger den juridiska checklistan (flödet kan aldrig avslutas förrän alla obligatoriska krav är uppfyllda) och regeln "belöna att man svarar, aldrig vad man svarar", så att inget spel kan bryta mot dem.
- **Exempelspel nu (snygga men enkla):** Standardkort (klickbara svarskort), Ja/Nej-kort, Reglage med stor siffra, Fritext med AI-tolkning. Avancerade spel bygger jag senare.
- **Gemensam ram** runt varje spel: rubrik, "Varför frågar vi?", progressbar och kravräknare, plus gemensamma designtokens, så att nya spel automatiskt får samma utseende.
- **Dold sida `/spelbibliotek`** där varje spel kan testas för sig med exempeldata.
- **`HUR-MAN-LÄGGER-TILL-ETT-SPEL.md`** på enkel svenska: vilka filer man skapar, vilken rad man lägger till i registret, och en mall, skriven så att jag kan be Claude Code följa den.

## 4. Design
**Plattform:** bygg **bara en desktopversion** nu. Kundvyn visas i en telefonram på datorskärmen; bankvyn är en vanlig desktoplayout. Strukturera koden så att en riktig mobilversion kan läggas till senare.

**Referens:** bild 2 i `design-references/` (gradienter och stor typografi). Använd bara stil och färg, aldrig texten. Bild 1 används inte längre.

**Stil: editorial/swiss, typografi först.** Ska *inte* se AI-genererad ut. Liquid glass-stilen är ersatt och ska inte användas.

**Förbjudet:** suddiga färgklickar, frostat glas/`backdrop-filter`, glaskort, gradient-text, små pill-badges, ikoner i cirklar, mjuka skuggor, centrerade layouter och stora rundade kort.

- **Typsnitt (tre stycken, från Google Fonts):**
  - **"Inter Tight"** bara för stora rubriker och jättesiffror: VERSALER, mycket stora, `line-height: 0.9`, `letter-spacing: -0.03em`.
  - **"JetBrains Mono"** för alla små versaletiketter: 11–12px, vikt 500, `letter-spacing: 0.06em`.
  - **"Inter"** (inte Tight) för brödtext: 13–14px, vikt 400, `letter-spacing: 0`.
  - Använd aldrig Inter Tight för små texter; det blir trångt.
- **Fylld + outlinad text:** blanda fylld text med outlinad text (`-webkit-text-stroke`, transparent fyllning) för kontrast.
- **Jättestora siffror** som designelement, t.ex. "2 MIN", "100%", "6/6", "03/06". Outlinade siffror får minst 2–3px kontur, annars fylld text.
- **Hårt rutnät:** tunna linjer (1px, vit ~25 %) delar upp ytorna. Små etiketter i versaler, gärna i två kolumner. Vänsterjustera allt. Text i olika delar av skärmen linjeras mot samma kolumner (t.ex. headern mot panelerna under).
- **Fyll ytan:** inga tomma paneler. Skärmar som Välj vy ska rymmas på en skärm (100vh) utan scroll.
- **Länkar** är understrukna och har en liten pil →.
- **Färg:** bakgrund ren svart (#000). Färgen kommer från kraftiga, mättade gradienter som fyller hela paneler kant till kant: orange #FF4D00 → gul #FFD400 (kund), elektrisk blå #1E2BFF → lila #9B3BFF → rosa (bank), röd → blå. Ett svagt brus/grain-lager ovanpå gradienterna så att de känns tryckta, inte digitala.
- **Former:** nästan inga rundningar (0–4px). Enda "knapp-ikonen" är en rund pilknapp: svart cirkel med vit pil.
- **Vertikal text** (`writing-mode: vertical-rl`) som navigation eller etiketter längs kanten där det passar.
- **Vitmärkning:** ÅKE:s editorial-stil gäller Välj vy, Om ÅKE och demoramen runt telefonen. Bankvyn har en egen ljus stil (se nedan). **Inuti telefonramen** syns i stället den påhittade banken "Exempelbanken" med eget enkelt namn, egen färg och ett lugnt, vanligt bankapp-utseende. Bankens namn och färger ligger i `src/data/white-label.json` och i CSS-variabler (`--brand` m.fl.), så att en annan bank kan byta varumärke utan att röra spelen. ÅKE syns i kundens app bara som en liten diskret rad längst ner: "Drivs av ÅKE".
- **Bankvyn** har en egen, ljus och lugn stil för långa läspass (som ett juridiskt arbetsverktyg), inte editorial-stilen: varmvit bakgrund (#FAF9F7), ljusgrå sidomeny, vita kort med tunn kant och rundade hörn (ca 14px). Rubriker, namn och aktens text i serif (Source Serif 4); gränssnitt i Inter; små versaletiketter ("DEL 1", "KONTROLL MOT LISTOR"). Färg bara för status: grönt för källor och "ingen träff", orange för "möjlig träff", "osäkert" och "att utreda", rött för hög risk. Klickbara källor som små gröna märken (bankpolicy i grått). Klassen `.bank` i `src/styles/bank.css` håller alla färger.

**Animationer (Framer Motion):** korta, hårda och typografiska, 200–500 ms med skarp ease-out (inga studsiga fjädrar). Respektera `prefers-reduced-motion`.
- Text glider in rad för rad (maskad, underifrån).
- Linjer ritas ut från vänster eller uppifrån.
- Gradienter rör sig långsamt.
- Välj vy → vald panel växer över hela skärmen och blir nästa vy.
- Frågor byts med en hård glidning i sidled.
- Sidopaneler glider in rakt, utan fjädring.

## 5. Skärmar

### Välj vy (startskärm) – en demo-växel
- Tydligt en demo-växel för prototypen: etiketten "DEMO — VÄLJ PERSPEKTIV".
- Svart skärm. "ÅKE" jättestort uppe till vänster, undertexten "Snabbare onboarding. Bevisbar efterlevnad." liten bredvid.
- Skärmen delas av en tunn linje i två halvor: **KUNDENS UPPLEVELSE** (i bankens app; orange–gul gradient) och **BANKENS VERKTYG** (för handläggare; blå–lila gradient). Var och en har en jättestor versal rubrik, två små etiketter (t.ex. "ÖPPNA KONTO / KREDITKORT", "CIRKA 2 MIN") och den runda pilknappen nere till höger.
- Hover: gradienten blir intensivare och rubriken byter till outlinad.
- **"OM ÅKE →"** som liten textlänk, understruken med en liten pil.
- Allt ryms på en skärm (100vh) utan scroll. Headerns texter linjeras mot samma kolumner som panelerna under. Panelerna fylls med innehåll (t.ex. numrerade rader som förklarar vyn), inte tomma ytor.
- Knapp "Tillbaka till Välj vy" i båda vyerna.

### Om ÅKE
Scrollbar sida i samma design: problemet, idén, tabellen i avsnitt 2 som kort/rutnät (inte en tråkig tabell), raden "ÅKE är B2B-infrastruktur: kunden möter sin egen bank, banken får ÅKE:s analysverktyg." och raden "AI:n gör förarbetet – människan fattar beslutet."

### Kundvy (kundens upplevelse)
- Demoram i editorial-stil till vänster. **Datorläget är pausat (dec 2026): vi utvecklar bara mobil.** Koden för datorramen (DesktopFrame) finns kvar men växeln är borttagen. Bankens app (vitmärkt, "Exempelbanken") visas i en telefonram eller i ett webbläsarfönster. Samma app i båda; layouten anpassar sig efter sin egen bredd (containerfrågor).
- Koden ligger i `src/kyc/`: `questions.json` (scener och frågor), `config.json` (trösklar, högriskländer för demon, demoperson), `engine.ts` (regelmotor: vilka skärmar och följdfrågor som visas, JSON-posten), `games/` (spelen) och `KycApp.tsx` (ramen).
- **Ordning:** "Är du redan kund?" (Ja/Nej) → "Vad vill du göra?" (ny kund: Bankkonto / Konto + kreditkort; befintlig kund: Uppdatera uppgifter / Ansök om kreditkort). Lika stora knappar, inget förval, ett tryck går vidare. → Logga in med BankID (simulerat). → Ny kund: scenerna. Befintlig kund: sparade svar (demodata i config.json) som granskningskort med Stämmer / Ändra; Ändra öppnar spelet igen. Kreditkort lägger till Din budget (K1 sysselsättning, K2 inkomst, K3 boende och kostnad, K4 hushåll, lån och lånekostnad). → Kvitto "Tack! En handläggare går igenom din ansökan." (ingen riskklass visas).
- **Navigering i scenerna:** inget kort i botten; ett tunt streck per scen direkt på bakgrunden (svart när du passerat) och tunna pilar.
- **Till bankvyn:** valen (ny/befintlig kund, ärende, granskning) sparas i JSON-posten. Bankvyn gör om posten till ett ärende (src/engine/fromKyc.ts, intervall blir mittvärden) och visar valen i faktarutan.
- **Scener:** helfärgad bakgrund per scen. Pengarnas väg = lila, Om dig = lugn grön, Din värld = blå, Din budget = orange (bara vid kreditkort). Stor ren rubrik (Inter 400, tät spärrning) med undertitel i en tonad nyans. Alla kontroller är tunna konturer i scenens ton och blir svarta när de är valda (som kalendercirklarna i referensen); inga grå halvgenomskinliga rutor. Monokromt bankmärke (svart rundel med bokstav), frågan i klartext med ett litet runt "?" bredvid: hovra (dator) eller tryck (telefon) för att se "Varför frågar vi?" och lagrummet. Stora siffror med liten etikett längst ner (antal svar, hur fullt "kontot" är – samma belöning oavsett svar). Ett vitt kort längst ner med ett streck per scen (räknar scener, går aldrig bakåt) och runda bakåt/framåt-knappar.
- **Spel i Pengarnas väg:** pillhög (piller faller, tryck → rätar upp sig i en lista), ratt som en äggklocka (BigDial: kunden vrider ratten under en fast visare, räfflorna klickar med ljud och vibration, snäpper till närmaste intervall med studs; startar på ett tomt "Vrid"-läge; intervallknappar som tryckalternativ), cirkelrutnät för antal insättningar (bara intervallet sparas, aldrig dagarna), ja/nej-kort, tap-lista, länder med sökruta, stapel för tillgångarnas ursprung.
- **Följdfrågor** visas direkt efter frågan som utlöser dem: F1 kontantbelopp, F2 utland (länder, riktning, anledning, belopp och antal per år), F3 vem som sätter in, F7 ursprung (vid belopp över tröskel eller högriskland).
- **Spelregler:** inget svar får se bättre ut, inga förval, Fortsätt låst tills ett aktivt val gjorts, tryck och vrid (dra har alltid ett tryckalternativ), ingen beteendedata sparas.
- **Sparas:** en JSON-post med alla svar (`{questionId, answer, inputMethod}`), lagrum per fråga, vilka följdfrågor som utlöstes och av vilket svar. "Visa vad som sparas" visar posten i demon.
- **Om dig:** lugn stil utan studsar. Egen räkning och PEP med håll-för-att-bekräfta (samma hålltid, 1,2 s, för alla svar) och "Vad räknas?". F4 fritext med AI-tolkning som kunden måste bekräfta (originaltexten sparas bredvid). F5 vem, funktion, land och om uppdraget pågår. F7 ursprung visas här om PEP och den inte redan visats.
- **Din värld:** blå. Jordglob (d3-geo, Natural Earth 1:50m i public/countries-50m.json) som man drar för att snurra; tryck på ett land så visas landets namn och kunden bekräftar. Sökrutan överst snurrar globen till landet ("Lie" → Liechtenstein). Alla länder ser likadana ut, valda blir svarta. Globen används för alla landsfrågor (medborgarskap med "Statslös", födelseland, skatteländer, utlandsbetalningar, PEP-land). Födelseort som text. Skatt i annat land och skatt i USA som två egna ja/nej-kort. F6 skattenummer per land (eller "Har inget nummer").
- **Kvar att bygga:** signering med BankID före kvittot, och det gemensamma granskningskortet för nya kunder.

### Bankvy (bankens verktyg = ÅKE-produkten)
- Här är ÅKE produkten: ÅKE-namnet syns fullt ut ("ÅKE · Kundkännedom" med ett svart Å-märke).
- Fejk-inloggning "Logga in som handläggare", förifyllt Sara Lindqvist, Compliance, kort laddanimation. Efter inloggning öppnas demoärendet med flaggor direkt.
- **Sidomeny (ljusgrå, avdelad med en linje):** "+ Nytt ärende" (öppnar kundvyn), Ärenden med en lista över kunderna ("Elin B.") och ett märke per kund (antal saker att ta ställning till i orange, eller grön bock), Regelregister, Uppföljning, Historik, Rättvisetest. Längst ner: "Regelregister 2026-11-20 verifierat · v1.4.2", "S. Lindqvist, handläggare" och "← Välj perspektiv".
- **Toppfält:** brödsmulor "Ärenden / KYC-2026-0xxxx" och en demoväxel "Demo: med flaggor" / "Demo: låg risk" som hoppar mellan två förvalda ärenden.
- **Ärende:** namnet stort i serif, en faktarad (fiktiv kund · personnummer · ort · produkt · inkom · signerat med BankID) och flikarna **Översikt / Formulär / Logg**.
- **Översikt:**
  - Sammanfattning i serif som ÅKE "skriver" första gången ärendet öppnas, och tre små kort: 1 · Vem är kunden? 2 · Vad ska banken användas till? 3 · Hur stor är risken?
  - **Del 1 Vem är kunden?** Identitet, egen räkning, verklig huvudman.
  - **Del 2 Vad ska banken användas till?** Produkt, syfte, insättningar per månad (och i förhållande till inkomsten), sysselsättning, utlandsbetalningar.
  - **Del 3 Hur stor är risken?** "Kontroll mot listor" (PEP, högrisktredjeländer, sanktionslistor) med statusmärken. Listträffar kommer från externa register och hålls isär från kundens egna svar. "Saknas eller osäkert" (t.ex. AI-tolkning av fritext). "ÅKE:s förslag" med risknivå, juridisk checklista och skälen med klickbara källor. Knapparna **Godkänn / Begär mer information / Eskalera** med bekräftelsedialog, toast och rad i loggen.
  - "Inte efterfrågat – och varför" (t.ex. arbetsgivaruppgifter: bankpolicy, inte lagkrav; GDPR art. 5.1 c).
  - Alltid synligt: "ÅKE rekommenderar och anger källor. Handläggaren fattar beslutet."
- **Formulär:** kundkännedomen skriven som en akt (A. Identitet och egen räkning, B. Produkt, syfte och omfattning, C. Utlandsbetalningar, D. Politiskt utsatt ställning, E. Inkomst och sysselsättning, F. Inte efterfrågat). Varje fält: etikett, en mening i serif och källan högerställd. Fält att utreda har en orange prick. Klick på ett fält visar **"Underlag för fältet"** i en panel till höger som en tidslinje: frågan kunden såg (och vilket spel), kundens svar som rådata, extern källa (ej kundens svar), varför frågan ställdes (följdfråga eller "Alltid.") och regeln ur regelregistret.
- **Fråga om akten:** en chatt längst ner i panelen. Svarar bara utifrån akten och regelregistret, med källa (regel eller "fråga N") efter varje påstående. "Kan inte godkänna, avslå eller ändra svar."
- **Logg:** tidslinje för ärendet, nyast först: kundens svar, AI-tolkning, signering, listkontroll, ÅKE:s bedömning och handläggarens beslut (vem, vad, när, vilken källa).
- **Regelregister:** sökbart, filtrerbart på Lag / Föreskrift / Policy. Klick på en källa öppnar regeln i en panel från höger.
- **Uppföljning:** beslutade kunder med datum för nästa uppföljning (tätare vid högre risk).
- **Historik:** alla beslut i sessionen.
- **Rättvisetest:** två identiska svar med olika namn → identisk bedömning, grön "Ingen skillnad".
- **Data:** hittepå-kunderna i `mock-data.json` har bara svar och listkontroller. Bedömningen räknas fram av samma `assess()` som för riktiga kunder, och akten byggs av `src/engine/caseFile.ts`.

## 6. Arbetsordning
Stanna efter varje steg så att jag kan titta. Efter varje steg: kör `npm run dev`, kontrollera att konsolen är fri från fel, och berätta vilken adress jag ska öppna och vad jag ska klicka på.
1. Projektuppsättning, designtokens, data, flödesmotor och spelregister.
2. Välj vy och Om ÅKE.
3. Kundvyn med exempelspelen och `/spelbibliotek`.
4. Bankvyn.
5. Finputs, animationer och `HUR-MAN-LÄGGER-TILL-ETT-SPEL.md`.
