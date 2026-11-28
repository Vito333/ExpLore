# ADR 0002 - Strategia di risoluzione dei conflitti

- **Stato:** proposta
- **Contesto:** i giocatori giocano offline. Due compagni possono completare la stessa
  missione, o lo stesso giocatore può usare due dispositivi, e poi sincronizzare in
  momenti diversi.
- **Decisione:**
  - il server è l'autorità: calcola il punteggio ufficiale, il client mostra punti provvisori;
  - ogni comando ha un identificativo (deviceId, seq) e viene applicato una sola volta;
  - badge e luoghi visitati si uniscono (merge): un'azione valida non va persa;
  - per le missioni di squadra concorrenti decide l'ordine di arrivo validato dal server;
  - se un compagno aveva già completato la missione, il giocatore riceve un messaggio.
- **Alternative scartate:**
  - last-write-wins su tutti i dati: può far perdere azioni valide;
  - CRDT: più flessibile ma troppo complesso da realizzare e verificare nei tempi;
  - database sincronizzanti già pronti: si perde il controllo del protocollo.
- **Conseguenze:** serve la tabella `processed_ops` e un protocollo documentato;
  meno flessibile di un approccio decentralizzato; la consistenza è solo eventuale.
