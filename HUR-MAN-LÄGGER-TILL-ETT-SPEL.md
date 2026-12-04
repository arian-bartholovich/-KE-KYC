# Hur man lägger till ett spel i ÅKE

Den här guiden är skriven för att du ska kunna ge den till Claude Code.
Skriv till exempel:

> Läs HUR-MAN-LÄGGER-TILL-ETT-SPEL.md och lägg till ett nytt spel som heter **Snurrhjul**: kunden snurrar ett hjul med svarsalternativen och klickar för att välja. Använd det på frågan "Vad ska du främst använda kontot till?".

---

## Så fungerar det (kort)

ÅKE har tre delar som är skilda åt:

| Del | Var | Vad den gör |
|---|---|---|
| **Frågorna** | `src/data/questions.json` | All text, alternativ, vilken lag frågan bygger på och vilket spel som visar den. |
| **Spelen** | `src/games/` | Visar *en* fråga snyggt och lämnar ett svar. Vet ingenting om lagar, risk eller flödet. |
| **Motorn** | `src/engine/` | Bestämmer nästa fråga, räknar lagkrav, äger den juridiska checklistan och poängen. |

Ett spel kan därför aldrig råka hoppa över ett lagkrav eller ge olika poäng för olika svar. Det sköter motorn.

Ramen runt spelet (rubrik, "Varför frågar vi?", progressbar och kravräknare) läggs på automatiskt av `src/components/GameFrame.tsx`. Ett nytt spel ser därför ut som resten av appen utan extra arbete.

---

## Steg för steg

### 1. Skapa en ny fil i `src/games/`

Döp den efter spelet, t.ex. `src/games/Snurrhjul.tsx`. Utgå från mallen längre ner.

### 2. Lägg till en rad i registret

Öppna `src/games/registry.ts`.

Importera spelet högst upp:

```ts
import Snurrhjul from './Snurrhjul'
```

Lägg till ett objekt i listan `games`:

```ts
{
  type: 'snurrhjul',                 // namnet du skriver i questions.json
  name: 'Snurrhjul',                 // visas i /spelbibliotek
  description: 'Kunden snurrar ett hjul och väljer ett alternativ.',
  component: Snurrhjul,
  example: {                         // exempelfråga för /spelbibliotek
    id: 'exempel-snurrhjul',
    title: 'Vad ska du främst använda kontot till?',
    options: [
      { value: 'vardag', label: 'Vardag' },
      { value: 'spara', label: 'Sparande' },
    ],
    settings: {},
  },
},
```

### 3. Använd spelet på en fråga

Öppna `src/data/questions.json` och ändra `"gameType"` på frågan:

```json
"gameType": "snurrhjul"
```

### 4. Testa

1. Kör `npm run dev`.
2. Öppna **/spelbibliotek** (t.ex. http://localhost:5174/spelbibliotek). Klicka på spelet och prova det. Svaret visas under listan.
3. Gå igenom kundvyn och kontrollera att spelet dyker upp på rätt fråga.

Skriver du fel `gameType` kraschar inget. Frågan visas med Standardkort i stället, och konsolen visar ett meddelande.

---

## Reglerna ett spel måste följa

1. **Ta emot `GameProps`** och inget annat: `question`, `initialAnswer` (om kunden backar) och `onAnswer`.
2. **Anropa `onAnswer` en gång** när kunden är klar, med svaret i standardformat:
   ```ts
   onAnswer({
     questionId: question.id,   // alltid frågans id
     value: 'spara',            // själva värdet (text, siffra eller ja/nej)
     label: 'Sparande',         // läsbar text som visas för banken
     meta: { … },               // valfritt, extra information
   })
   ```
3. **Importera inget från `src/engine/flow.ts`, `rewards.ts` eller `data.ts`.** Spelet ska inte veta något om lagkrav, risk eller poäng.
4. **Ingen nudging.** Alla svarsalternativ ska se lika "bra" ut: samma storlek, samma färg och ingen text som antyder att ett svar är bättre.
5. **Använd bankens utseende (vitmärkning).** Spelen visas i kundens app, som ser ut som bankens egen app (just nu "Exempelbanken"), inte som ÅKE. Använd klasserna i `src/styles/white-label.css`:
   - `app-option` för svarsalternativ, med `aria-pressed` för valt svar
   - `app-button` och `app-button-secondary` för knappar
   - `app-card`, `app-soft`, `app-input` och `app-range`
   - färgerna `var(--brand)`, `var(--app-ink)` och `var(--app-muted)`

   Hårdkoda aldrig färger. Då byter spelet automatiskt utseende när en annan bank används (`src/data/white-label.json`). Rörelser ska vara korta och utan studs: `hard` eller `hardEase` från `src/styles/motion.ts`.
6. **Ingen rubrik eller "Varför frågar vi?"** i spelet. Ramen lägger till dem.
7. **Inställningar** som spelet behöver (t.ex. antal varv) läggs i `"settings"` på frågan i `questions.json` och läses från `question.settings`.

---

## Mall

Kopiera till `src/games/MittSpel.tsx` och byt namn:

```tsx
import { motion } from 'framer-motion'
import { hard } from '../styles/motion'
import type { GameProps } from '../engine/types'

/** Kort beskrivning av spelet på svenska. */
export default function MittSpel({ question, initialAnswer, onAnswer }: GameProps) {
  // Inställningar från questions.json, med standardvärden
  const settings = question.settings as { exempel?: number }

  return (
    <div className="flex flex-col gap-2.5">
      {question.options.map((opt) => (
        <motion.button
          key={opt.value}
          type="button"
          aria-pressed={initialAnswer?.value === opt.value}
          whileTap={{ scale: 0.985 }}
          transition={hard}
          onClick={() => onAnswer({ questionId: question.id, value: opt.value, label: opt.label })}
          className="app-option"
        >
          {opt.label}
        </motion.button>
      ))}
    </div>
  )
}
```

---

## Lägga till en ny fråga (utan nytt spel)

Lägg till ett nytt objekt i `src/data/questions.json`:

```json
{
  "id": "q-min-fraga",
  "title": "Frågan som kunden ser",
  "why": "En mening om varför banken frågar.",
  "ruleId": "ptl-3-12",
  "requirementId": "r-purpose",
  "showIf": null,
  "gameType": "cards",
  "options": [
    { "value": "a", "label": "Alternativ A" },
    { "value": "b", "label": "Alternativ B" }
  ]
}
```

- **`ruleId`** måste finnas bland `rules` i `src/data/mock-data.json`. Hitta inte på nya lagparagrafer.
- **`requirementId`** är det lagkrav frågan uppfyller, eller `null` om frågan bara bygger på bankpolicy.
- **`showIf`** gör frågan till en följdfråga, t.ex. `{ "questionId": "q-occupation", "equals": "foretag" }` eller `{ "questionId": "q-usage", "in": ["utland-skicka", "utland-ta-emot"] }`.
- **`notice`** (valfri) visas överst på följdfrågor: "Vi behöver veta lite mer, eftersom lagen kräver det vid …".

Frågorna visas i samma ordning som i filen.
