# ADR 0004: Orari dei comandi ancorati all'orologio del server

Stato: bozza (da allineare al codice dopo F5 e D5)

## Contesto

Oggi il server controlla la velocità tra le visite usando gli orari dichiarati dal telefono, e non c'è un limite al passato: un comando può dire «ero a Milano tre ore fa» e rendere possibile qualsiasi spostamento. Inoltre un telefono con l'orologio sbagliato vede respinte azioni oneste con `timestamp-in-future`.

## Decisione

Gli orari dei comandi si ancorano all'orologio del server: un batch non può raccontare più tempo di quello realmente trascorso dall'ultimo controllo del server.

| Regola | Cosa fa | Motivo del rifiuto |
|---|---|---|
| R1, limite alto | L'orario del comando non può essere nel futuro (tolleranza di 5 minuti; già presente) | `timestamp-in-future` |
| R2, limite basso | L'orario non può essere prima dell'ultima volta che il server ha visto quel dispositivo (l'ultimo `received_at` in `processed_ops`) o, per un dispositivo nuovo, prima dell'accesso (ora di emissione del token), meno 5 minuti di tolleranza | `timestamp-before-account` |
| R3, orologio sbagliato | L'app manda `sentAt` (l'ora del telefono all'invio); il server calcola lo scarto con il proprio orologio e, se supera 60 secondi, sposta gli orari del batch di quello scarto | Nessun rifiuto: evita i falsi rifiuti |
| R4, velocità | Resta il controllo tra le visite (massimo 55 m/s, la costante `MAX_SPEED_MPS` già presente), ma ora si calcola sul tempo corretto e ancorato | `implausible-speed` |

## Conseguenze

- Chi gioca online sincronizza dopo ogni azione e non ha margine.
- Chi resta offline può raccontare solo il tempo realmente passato dall'ultima sincronizzazione.
- Un dispositivo nuovo (per esempio dopo aver cancellato i dati del browser) parte dall'istante del login, non dalla creazione dell'account.
- In futuro il limite tra le visite si può stringere a 15 m/s: non è una decisione presa.

## Limite dichiarato

Dentro la finestra offline reale un baro che sceglie orari coerenti con un GPS falso plausibile non viene scoperto: l'orario resta dichiarato dal telefono, ma è limitato al tempo realmente trascorso tra due controlli del server.

## Alternative scartate

- Fidarsi solo dell'orario del telefono: permette di inventare qualsiasi tempo.
- Vietare del tutto il gioco offline: contraddice la scelta offline-first del progetto.

## Chi la realizza

Fabio sul server (passo F5); Dennis con l'invio di `sentAt` (passo D5).