# ADR 0005: Invio delle azioni con Background Sync

Stato: bozza (da allineare al codice dopo D1)

## Contesto

Le azioni create offline vanno inviate al server appena torna la connessione, anche ad app chiusa.

## Decisione

Si usa il Background Sync del browser: con il telefono in modalità aereo, una visita viene messa in coda e parte appena la rete torna attiva, anche se l'app è chiusa.

Dove il Background Sync non è disponibile, come su iOS, vale un ripiego: l'invio parte solo con l'app aperta, in quattro momenti: all'avvio dell'app, quando torna la rete (evento `online`), quando l'app torna in primo piano e dopo ogni azione. Se l'invio fallisce, si riprova con attesa crescente da 2 a 60 secondi.

## Conseguenze

- Il Background Sync funziona solo su Chromium (Android).
- Su iOS, con l'app chiusa non parte nulla: la coda si svuota alla prossima apertura.