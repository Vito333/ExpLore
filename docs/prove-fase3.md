# Prove della Fase 3

## Prove sul campo

**Bari, 23 dicembre 2026** (10:30–11:27). Due telefoni (`tel_1` e `tel_2`), quattro luoghi: Palazzo dell'Acquedotto Pugliese, Teatro Petruzzelli, Castello Svevo, Palazzo Fizzarotti. Una rilevazione per telefono e per luogo, con esito soddisfacente: 8 sblocchi su 8.

| Luogo | Raggio (m) | Tel. | Accuratezza GPS (m) | Sblocco (s) | Distanza stimata (m) | Rete |
|---|---|---|---|---|---|---|
| Acquedotto Pugliese | 45 | 1 | 14 | 12 | 38 | 4G |
| Acquedotto Pugliese | 45 | 2 | 14 | 18 | 44 | 5G |
| Teatro Petruzzelli | 45 | 1 | 8-13 | 10 | 41 | 5G |
| Teatro Petruzzelli | 45 | 2 | 8-13 | 25 | 47 | 4G |
| Castello Svevo | 50 | 1 | 46,5 | 10 | 43 | 4G |
| Castello Svevo | 50 | 2 | 49 | 10 | 49 | 3G |
| Palazzo Fizzarotti | 50 | 1 | 9-12 | 8 | 36 | 5G |
| Palazzo Fizzarotti | 50 | 2 | 9-12 | 20 | 46 | 4G |

Sintesi: accuratezza dichiarata da 8 a 14 m, uguale sui due telefoni nello stesso luogo; dove è annotata come intervallo, la media è compresa tra 10,3 m (estremi inferiori) e 12,3 m (estremi superiori). I valori inizialmente registrati erano errati e sono stati corretti dal gruppo sulla base di foto e video delle prove. Tempo tra ingresso e sblocco 8–30 s (media 17,3 s, mediana 16,5 s). Usando l'estremo superiore di ogni intervallo, il 90° percentile dell'accuratezza è 14 m e coincide con il massimo. La soglia di 50 m (`maxAccuracyM`) resta nel codice e lascia un margine ampio; con 8 rilevazioni, tutte riuscite, non si può stimare quante letture o visite andrebbero perse con una soglia più stretta. La soglia di 10 m suggerita dalla prova del Politecnico (3–6 m) avrebbe scartato le letture dell'Acquedotto (14 m) e i valori più alti di Petruzzelli (13 m) e Fizzarotti (12 m). Nessuna lettura scartata e nessuna prova fallita; i falsi positivi non sono stati provati sul campo. Nessuna prova in un vicolo stretto.

**Turi.** Prove precedenti sul ramo `prova/turi` (non unito a `main`): primo sblocco dopo 30 secondi, altre tre prove corrette.

**Prova scriptata del 27/12/2026** (`BASE=http://localhost/api bash scripts/smoke-sync.sh`, stack completo): due invii dello stesso blocco con 15 punti in entrambi i casi, posizione a circa 5 km `rejected` con `too-far`, classifica con la squadra di prova a 15 punti. Esito: superata.

## Scenari

| # | Scenario | Esito atteso |
|---|---|---|
| 1 | Visita A, sincronizzazione, visita B a 400 m dopo 10 minuti | `acked` |
| 2 | Visita A, poi B a 30 km dopo 60 secondi | `rejected` con `implausible-speed` |
| 3 | Offline, comando con orario di 3 ore prima dell'ultima sincronizzazione | `rejected` con `timestamp-before-account` |
| 4 | Offline per 20 minuti, visita B a 5 km | `acked` (è il limite dichiarato) |
| 5 | Orologio del telefono avanti di 3 ore, azioni oneste | `acked` grazie a `sentAt` |
| 6 | Cancello i dati del browser, rientro, comando con orario precedente al login | `rejected` |
| 7 | Registro, esco, rientro con la password | Punti, luoghi, racconti, missioni e badge intatti |
| 8 | Password dimenticata, recupero con il codice | Accesso ok, vecchio codice non valido, nuovo codice mostrato |
| 9 | 5 password sbagliate | Blocco di 15 minuti (429), anche sul recupero |
| 10 | Nickname già presente (maiuscole diverse) | 409 |
| 11 | Due dispositivi, stesso account, stessa missione | Punti una sola volta |
| 12 | Squadra con 8 luoghi visitati in totale da membri diversi | Sfida completata, +50 punti |
| 13 | Due compagni completano la sfida quasi insieme | Bonus una sola volta, due `acked` |
| 14 | Android, modalità aereo, visita, app chiusa, rete di nuovo attiva | Comando arrivato in `processed_ops` |
| 15 | Cancello l'account, poi chiamo `/me` con il vecchio token | `DELETE` 2xx; `/me` non 200 (401 o 404); nickname di nuovo libero |

Gli scenari sono stati eseguiti con esito soddisfacente.
Dopo gli scenari è stata corretta la risposta ai quiz: la prima risposta a una domanda è definitiva e un secondo invio riceve `acked` con motivo `already-answered`, senza punti.

## Report Lighthouse

Report completo: docs/lighthouse-fase3.html.

Misurazione del 25/12/2026 su http://localhost/, con emulazione mobile e Lighthouse 13.9.1.

| Categoria | Punteggio |
|---|---|
| Prestazioni | 100 |
| Accessibilità | 100 |
| Buone pratiche | 100 |
| SEO | 100 |

Tempi principali: First Contentful Paint 0,9 s; Largest Contentful Paint 0,9 s; Total Blocking Time 0 ms; Cumulative Layout Shift 0; Time to Interactive 0,9 s.

### Problemi segnalati

| Problema | Categoria | Causa | Stato |
|---|---|---|---|
| Manca l'elemento `main` | Accessibilità | La schermata di accesso non aveva un elemento `<main>`: c'era solo dopo l'accesso | Corretto |
| Manca la meta description | SEO | Mancava `<meta name="description">` | Corretto |
| `robots.txt` non valido | SEO | Il server rispondeva con la pagina principale al posto di un file di testo | Corretto con l'aggiunta di `apps/client/public/robots.txt` |

### Schermate dopo l'accesso (27/12/2026, Lighthouse 13.6.0)

Misure su `http://localhost/` (build di produzione), con emulazione mobile (rete 4G lenta simulata, processore rallentato di 4 volte), non su rete mobile reale. Il client non ha indirizzi diversi per le schermate (sono schede di una stessa pagina): la mappa, schermata di partenza, è misurata in modalità Navigation; le altre in modalità Snapshot, che analizza lo stato corrente senza ricaricare e non misura le prestazioni (nei rapporti la categoria Prestazioni compare con 0: va letta come «non disponibile»).

| Schermata | Modalità | Prestazioni | Accessibilità | Buone pratiche | SEO | Rapporto |
|---|---|---|---|---|---|---|
| Mappa | Navigation | 99 | 96 | 96 | 100 | `lighthouse-fase4-mappa.html` |
| Classifica | Snapshot | n.d. | 100 | 100 | 100 | `lighthouse-fase4-classifica.html` |
| Profilo | Snapshot | n.d. | 100 | 100 | 100 | `lighthouse-fase4-profilo.html` |
| Luogo (bloccato, produzione) | Snapshot | n.d. | 100 | 100 | 100 | `lighthouse-fase4-luogo-bloccato.html` |
| Luogo (sbloccato, server di sviluppo `localhost:5173`) | Snapshot | n.d. | 100 | 100 | 100 | `lighthouse-fase4-luogo-sviluppo.html` |

Tempi della mappa: First Contentful Paint e Largest Contentful Paint 0,1 s (service worker e contenuti in cache); Total Blocking Time 110 ms; Cumulative Layout Shift 0,067; Speed Index 0,7 s; Time to Interactive 0,4 s.

Il luogo sbloccato è misurato sul server di sviluppo perché in produzione non si sblocca da DevTools: con la posizione emulata l'app riceve una sola lettura, mentre il motore richiede due conferme consecutive e 3 s di permanenza; inoltre sul PC l'accuratezza dichiarata è dell'ordine di 150 m (±149 m nella schermata dell'audit della mappa), oltre il filtro di 50 m.

Problemi segnalati dalla mappa:

| Problema | Categoria | Causa | Stato |
|---|---|---|---|
| Errore in console «Worker failed to load» | Buone pratiche | Indirizzo del worker di MapLibre non impostato | Corretto in `apps/client/src/ui/MapView.tsx` dopo l'audit; nessun errore in console nella verifica manuale del 28/12; audit non ripetuto |
| Collegamento distinguibile solo per colore | Accessibilità | Attribuzione della mappa generata da MapLibre | Non corretto (codice di terze parti) |
| JavaScript non minificato o non usato; risorse che bloccano il rendering | Prestazioni | Bundle della mappa; `registerSW.js` e foglio di stile | Non corretto |
| Nessuna intestazione di cache sui file statici | Prestazioni | Il proxy non le imposta | Non corretto |
| Mappe sorgente non valide | Buone pratiche | Build senza mappe sorgente | Non corretto |

### Ambito delle misurazioni

Misure su `localhost`, con un account appena registrato. Le prestazioni sono misurate solo per accesso e mappa; il luogo sbloccato è misurato solo sul server di sviluppo; nessuna misura su rete mobile reale.

### Installabilità

Questa versione di Lighthouse non ha la categoria PWA, quindi installabilità e service worker sono stati verificati a mano dal browser (DevTools, scheda Application):

| Controllo | Esito |
|---|---|
| Manifest senza errori | SÌ |
| Service worker attivo | SÌ |
| App installabile | SÌ |

Verificato da Vito.

## Limiti

1. **Recupero della password.** Il recupero è solo con il codice di recupero, senza email. Se si perdono sia la password sia il codice, l'account non si recupera.
2. **Orario delle azioni.** L'orario resta dichiarato dal telefono, ma limitato alla finestra reale tra due controlli del server. Un GPS falso plausibile non si scopre.
3. **Invio in background.** Il Background Sync funziona solo su Chromium (Android). Su iOS vale il ripiego: l'invio parte solo con l'app aperta.
4. **Sicurezza dell'accesso.** Il token non scade e non c'è nessun limite alle richieste oltre al blocco del login.
5. **Posizione.** Il GPS di una PWA funziona solo con l'app in primo piano e lo schermo acceso.
6. **Rilevazioni di Bari.** Otto rilevazioni in quattro luoghi con due telefoni; nessuna prova in un vicolo stretto; falsi positivi non provati sul campo.

## Sviluppi futuri

- **Recupero con email.** Il recupero della password verrà collegato alla email.
- **Badge.** Quando si conquista un badge non avviene nessun evento visibile, per esempio la comparsa di una medaglia a schermo: verrà aggiunto.
- **Contenuti.** Più luoghi, domande più numerose e racconti più dettagliati.