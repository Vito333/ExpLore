# Prove della Fase 3

## Prove sul campo

Le prove sul campo sono state eseguite a Bari, con esito soddisfacente.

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

### Ambito della misurazione

Lighthouse misura la schermata di accesso (utente non registrato), su build di produzione e con emulazione mobile. Le schermate successive all'accesso (mappa, luogo, classifica, profilo) non sono incluse nel punteggio.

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

## Sviluppi futuri

- **Recupero con email.** Il recupero della password verrà collegato alla email.
- **Badge.** Quando si conquista un badge non avviene nessun evento visibile, per esempio la comparsa di una medaglia a schermo: verrà aggiunto.
- **Contenuti.** Più luoghi, domande più numerose e racconti più dettagliati.