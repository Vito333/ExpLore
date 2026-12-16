# ADR 0003: Accesso con password e recupero con codice

Stato: bozza (decisione presa; il codice arriva con F2 e F3)

## Contesto

Ogni azione deve appartenere a un giocatore e non raccogliamo email, quindi non possiamo recuperare l'account per posta.

## Decisione

- Il giocatore accede con nickname e password.
- Il nickname è unico, senza distinguere maiuscole e minuscole: un nickname già presente dà errore 409.
- La password è salvata come hash `scrypt` con un sale casuale per ogni password, quindi non si può risalire alla password. Lo stesso vale per il codice di recupero.
- Alla registrazione il server genera un codice di recupero, mostrato una sola volta.
- Con il codice di recupero si imposta una nuova password: il vecchio codice smette di valere e ne viene mostrato uno nuovo.
- Dopo 5 tentativi di password sbagliati l'account è bloccato per 15 minuti (errore 429). Il blocco vale anche per il recupero.

## Conseguenze

- Nessun dato personale oltre al nickname.
- Se si perdono sia la password sia il codice di recupero, l'account non si recupera.
- Il token di accesso non scade.
- Rientrando con la password si ritrovano punti, luoghi, racconti, missioni e badge intatti.