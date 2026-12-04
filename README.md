# ÅKE – prototyp

AI-driven KYC-onboarding för AI Safety Fixathon (Track 3). All data är hittepå. AI, inloggning och backend simuleras.

## Starta

Öppna en terminal i den här mappen och skriv:

```
npm install
npm run dev
```

Öppna sedan adressen som visas, oftast http://localhost:5173. Är den porten upptagen visas en annan, t.ex. 5174.

## Sidor

| Adress | Vad |
|---|---|
| `/` | Välj vy (startskärm) |
| `/om` | Om ÅKE och uppgiften |
| `/kund` | Kundvyn i telefonram |
| `/bank` | Bankvyn för handläggare |
| `/spelbibliotek` | Dold sida för att testa spelen ett och ett |

## Demo på 2 minuter

1. Klicka på **Kund**, sedan **Starta**. Välj **Driver företag** och **Skicka pengar utomlands** för att se följdfrågor.
2. På slutskärmen klickar du på **Se vad banken ser** och sedan **Logga in**.
3. Klicka på en källa-chip, och fatta sedan ett beslut.
4. Visa **Logg** och **Rättvisetest**.

Beslut och logg finns bara kvar tills sidan laddas om.

## Mappar

- `src/data/` – frågor (`questions.json`), regler, lagkrav och hittepå-kunder (`mock-data.json`)
- `src/engine/` – flödesmotor, juridisk checklista, poäng, riskbedömning
- `src/games/` – spelen och registret (se `HUR-MAN-LÄGGER-TILL-ETT-SPEL.md`)
- `src/components/`, `src/screens/` – utseende och skärmar
- `src/styles/` – designtokens och rörelser

Lagparagraferna i datan är förenklade sammanfattningar. Låt någon med juridisk kunskap kontrollera dem innan prototypen används utanför teamet.
