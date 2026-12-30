# Formati condivisi

Questo documento fissa i formati che usiamo tutti: il file di un luogo, le azioni che l'app invia al server e i punteggi. I tipi delle azioni sono definiti in `packages/shared/src/sync.ts` (versione del protocollo: `PROTOCOL_VERSION = 1`); se codice e documento non coincidono, vale il codice. I valori di punti e badge sono una proposta da approvare nella PR.

## 1. Il file di un luogo

Ogni luogo è un file in `content/poi/<id>.json`. Esempio: `content/poi/basilica-san-nicola.json`.

| Campo | Contenuto |
|---|---|
| `id` | Identificatore del luogo (es. `basilica-san-nicola`) |
| `version` | Numero di versione del contenuto |
| `geofence` | `{ "type": "circle", "lat", "lng", "radiusMeters" }`: area in cui si sblocca il luogo |
| `note` | Nota interna (coordinate e raggio indicativi, da calibrare sul campo) |
| `source` | `{ "name", "url" }`: fonte ufficiale dei contenuti |
| `i18n.it`, `i18n.en` | Testi per lingua: `title`, `story`, `quiz` |
| `mission` | `{ "id", "steps" }`: passi della missione (es. `["story", "quiz"]`) |

Ogni domanda dentro `quiz` ha questa forma:

| Campo | Contenuto |
|---|---|
| `id` | Identificatore della domanda (es. `q1`) |
| `question` | Testo della domanda |
| `options` | Elenco delle risposte |
| `correctIndex` | Posizione della risposta giusta, conta da 0 (0 = prima risposta) |
| `explanation` | Spiegazione mostrata dopo la risposta |

Regole:
- Italiano e inglese hanno gli stessi `id` e lo stesso `correctIndex`, con le opzioni nello stesso ordine.
- Le coordinate e il raggio sono indicativi e si verificano sul posto.
- Se un dato non è confermato dalla fonte si scrive `DA VERIFICARE`.

## 2. Azioni inviate al server

Le crea Dennis (app), le legge Fabio (server). L'app salva le azioni in una coda locale (outbox) e le invia al server quando c'è connessione.

### 2.1 Il comando (una voce dell'outbox)

| Campo | Tipo | Contenuto |
|---|---|---|
| `deviceId` | testo, non vuoto | Identificatore del dispositivo |
| `seq` | intero, 0 o più | Numero progressivo del comando su quel dispositivo |
| `type` | testo | Uno tra `VisitPoi`, `StoryViewed`, `QuizAnswered`, `MissionCompleted` |
| `payload` | oggetto | I dati specifici dell'azione (vedi 2.2) |
| `position` | oggetto, facoltativo | Posizione dell'utente: `lat` (da -90 a 90), `lng` (da -180 a 180), `accuracy` (0 o più, di solito in metri) |
| `createdAt` | data e ora ISO | Quando l'azione è avvenuta sul dispositivo, es. `2026-12-04T10:15:00.000Z` |

La coppia (`deviceId`, `seq`) identifica l'operazione: se lo stesso comando arriva due volte (per esempio dopo un errore di rete), il server lo riconosce e non lo conta due volte.

### 2.2 Il payload per ogni azione

| Azione | Quando si crea | `payload` | `position` |
|---|---|---|---|
| `VisitPoi` | L'utente entra nell'area di un luogo | `{ "poiId" }` | Sì, serve al server per controllare il geofence |
| `StoryViewed` | L'utente legge il racconto del luogo | `{ "poiId" }` | No |
| `QuizAnswered` | L'utente risponde a una domanda | `{ "poiId", "questionId", "answerIndex" }` | No |
| `MissionCompleted` | L'utente completa tutti i passi della missione | `{ "poiId", "missionId" }` | No |

Corrispondenze con il file del luogo:
- `poiId` è l'`id` del luogo (es. `basilica-san-nicola`).
- `questionId` è l'`id` di una domanda (es. `q1`).
- `answerIndex` è la posizione della risposta scelta, conta da 0 come `correctIndex`.
- `missionId` è `mission.id` (es. `m-san-nicola`).

Il campo `payload` nel codice è un oggetto generico: i campi della tabella sopra non sono controllati da `sync.ts`, quindi li rispettiamo per accordo.

Esempio di `VisitPoi`:

```json
{
  "deviceId": "device-abc123",
  "seq": 0,
  "type": "VisitPoi",
  "payload": { "poiId": "basilica-san-nicola" },
  "position": { "lat": 41.1299, "lng": 16.8703, "accuracy": 15 },
  "createdAt": "2026-12-04T10:15:00.000Z"
}
```

Esempio di `QuizAnswered`:

```json
{
  "deviceId": "device-abc123",
  "seq": 2,
  "type": "QuizAnswered",
  "payload": { "poiId": "basilica-san-nicola", "questionId": "q1", "answerIndex": 1 },
  "createdAt": "2026-12-04T10:17:30.000Z"
}
```

### 2.3 Invio e risposta

L'app invia un oggetto con l'elenco dei comandi, al massimo 200 per invio:

```json
{ "commands": [ ... ] }
```

Per ogni comando il server risponde con:

| Campo | Contenuto |
|---|---|
| `deviceId` | Lo stesso del comando |
| `seq` | Lo stesso del comando |
| `outcome` | `acked` o `rejected` |
| `reason` | Testo facoltativo che spiega il motivo |

Significato degli esiti:
- `acked`: il server ha preso in carico il comando. Vale anche per un reinvio o un duplicato (es. visita già registrata): in quel caso `reason` lo indica, ad esempio `already-visited` o `already-answered`, e i punti non si contano due volte.
- `rejected`: il server ha rifiutato il comando. `reason` ne spiega il motivo, ad esempio `too-far`, `implausible-speed`, `timestamp-in-future`, `timestamp-before-account`, `visit-required`, `unknown-poi`, `wrong-answer`.

L'app può rimuovere un comando dall'outbox quando riceve una risposta per quella coppia (`deviceId`, `seq`).

## 3. Punti e badge

Il punteggio ufficiale lo calcola solo il server. L'app può mostrare una stima, ma vale quello del server.

| Azione | Punti |
|---|---|
| Visita al luogo | 10 |
| Racconto letto | 5 |
| Risposta corretta | 10 per domanda |
| Missione completata | 20 |

Regole:
- Ogni azione dà punti una sola volta per giocatore e per luogo (per le domande: una sola volta per domanda, conta la prima risposta).
- La risposta è corretta se `answerIndex` è uguale al `correctIndex` della domanda.
- Il punteggio della squadra è la somma dei punteggi dei suoi membri.

Esempio: la Basilica ha 4 domande, quindi dà al massimo 10 + 5 + 40 + 20 = 75 punti.

Badge:

| Badge | Come si ottiene |
|---|---|
| Primo passo | Visitare il primo luogo |
| Curioso | Leggere il racconto di 5 luoghi |
| Esperto | Rispondere correttamente a tutte le domande di un luogo |
| Missione compiuta | Completare la missione di un luogo |
| Esploratore | Completare la missione in 5 luoghi |
| Maestro di Bari | Completare la missione in tutti i 15 luoghi |

## 4. Accesso e profilo

Gli indirizzi iniziano con `/api` e le richieste e le risposte sono JSON.

Le richieste protette (`GET /api/me`, `DELETE /api/me`) usano l'intestazione `Authorization: Bearer <token>`. Il token non scade. Un token non valido, o di un utente che ha cancellato i suoi dati, dà 401.

### POST /api/auth/register

Richiesta:

| Campo | Tipo | Regole |
|---|---|---|
| `nickname` | testo | Da 2 a 30 caratteri, spazi ai lati tolti |
| `password` | testo | Da 8 a 100 caratteri |
| `teamName` | testo | Da 2 a 30 caratteri, spazi ai lati tolti |
| `consent` | booleano | Deve essere `true` |

Risposta: `{ "token", "userId", "recoveryCode" }`. Il `recoveryCode` va mostrato al giocatore subito: il server lo restituisce una sola volta.

Errori:
- 400 se un campo non rispetta le regole (la risposta elenca gli errori campo per campo), compreso `consent` diverso da `true`;
- 409 se il nickname è già in uso (messaggio «Nickname già in uso»).

La squadra con quel nome viene creata se non esiste, altrimenti il giocatore entra in quella esistente.

Esempio:

```json
{ "nickname": "prova", "password": "una-password-lunga", "teamName": "squadra-test", "consent": true }
```

### POST /api/auth/login

Richiesta:

| Campo | Tipo | Regole |
|---|---|---|
| `nickname` | testo | Da 2 a 30 caratteri, spazi ai lati tolti |
| `password` | testo | Da 1 a 100 caratteri |

Risposta: `{ "token", "userId" }`.

Errori:
- 400 se un campo non rispetta le regole;
- 401 se nickname o password sono sbagliati: la risposta è la stessa nei due casi, per non rivelare se il nickname esiste.

Ogni tentativo fallito su un nickname esistente viene contato. Dopo troppi tentativi l'account è bloccato per un periodo (i valori sono nell'ADR 0003) e, finché dura il blocco, vengono rifiutati anche il login e il recupero. Un accesso riuscito azzera il conteggio.

### POST /api/auth/recover

Richiesta:

| Campo | Tipo | Regole |
|---|---|---|
| `nickname` | testo | Da 2 a 30 caratteri, spazi ai lati tolti |
| `recoveryCode` | testo | Da 8 a 40 caratteri; il server lo normalizza prima del confronto |
| `newPassword` | testo | Da 8 a 100 caratteri |

Risposta: `{ "token", "userId", "recoveryCode" }`, dove `recoveryCode` è il **nuovo** codice di recupero, mostrato una sola volta.

Se il codice è corretto: la password viene cambiata, il vecchio codice smette di valere, e il conteggio dei tentativi falliti e il blocco vengono azzerati.

Errori: 400 se un campo non rispetta le regole; 401 se nickname o codice sono sbagliati (stessa risposta nei due casi). I tentativi falliti vengono contati come nel login e il blocco vale anche qui.

### GET /api/me

Richiede il token. Risposta:

| Campo | Contenuto |
|---|---|
| `nickname` | Il nickname del giocatore |
| `team` | Il nome della squadra, oppure `null` |
| `totalPoints` | Somma dei punti del giocatore (intero) |
| `visitedPoiIds` | Elenco degli `id` dei luoghi visitati |
| `badges` | Elenco dei badge ottenuti (vedi sotto) |

I badge sono sei e sono calcolati dal server al momento della richiesta, dagli eventi di punteggio registrati:

| Badge | Identificativo | Condizione |
|---|---|---|
| Primo passo | `first-step` | Almeno un luogo visitato |
| Curioso | `curious` | Racconto letto in almeno 5 luoghi |
| Esperto | `expert` | Risposte giuste a tutte le domande di almeno un luogo |
| Missione compiuta | `mission-complete` | Almeno una missione completata |
| Esploratore | `explorer` | Missione completata in almeno 5 luoghi |
| Maestro di Bari | `master-of-bari` | Missione completata in tutti i luoghi (e il database ne contiene almeno uno) |

### DELETE /api/me

Richiede il token. Cancella i punti, i luoghi visitati, le azioni già elaborate (compreso il `deviceId`), l'utente e la squadra se resta senza giocatori. Risposta: `{ "deleted": true }`.

Dopo la cancellazione il vecchio token dà 401 e il nickname torna disponibile.

### Il campo `sentAt`

Nell'invio delle azioni (`SyncRequest`) il corpo della richiesta ha due campi:

| Campo | Tipo | Contenuto |
|---|---|---|
| `commands` | elenco | Da 0 a 200 comandi, nel formato della sezione 2 |
| `sentAt` | testo, facoltativo | Data e ora ISO dell'orologio del telefono al momento dell'invio |

Il server confronta `sentAt` con il proprio orologio e, se lo scarto supera 60 secondi, sposta gli orari dei comandi di quello scarto (ADR 0004). Se `sentAt` manca, gli orari non vengono corretti.

Esempio:

```json
{
  "sentAt": "2026-12-20T10:15:00.000Z",
  "commands": [
    {
      "deviceId": "device-abc123",
      "seq": 0,
      "type": "StoryViewed",
      "payload": { "poiId": "basilica-san-nicola" },
      "createdAt": "2026-12-20T10:14:30.000Z"
    }
  ]
}
```