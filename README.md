# ExpLore

Serious game location-based (offline-first) sul patrimonio culturale di Bari.
PWA con 15 luoghi, quiz bilingue (italiano e inglese), classifica di squadra e
sincronizzazione con un server autoritativo.

## Requisiti
- Node.js 22 e npm
- Docker Desktop (con Docker Compose)
- Git (Git Bash o WSL per gli script `.sh`)

## Configurazione (una volta)
Comandi per PowerShell, dalla cartella del progetto.

    Copy-Item .env.example .env
    npm ci

Avviare Docker.
Apri `.env` e imposta:
- `POSTGRES_PASSWORD`: una password a scelta.
- `AUTH_SECRET`: una stringa casuale di almeno 16 caratteri, obbligatoria
  (generala con `openssl rand -hex 32`).

## Avvio come giocatore (stack completo)
Avvia database, server e proxy Caddy con l'app già compilata.

    npm run stack:up
    $env:DATABASE_URL="postgres://explore:<password>@localhost:5432/explore" 
    docker compose exec db psql -U explore -d explore -c "ALTER USER explore PASSWORD '<password>'"
    npm run seed -w apps/server

- L'app è su http://localhost (porte 80 e 8443).
- `seed` carica i 15 luoghi nel database: serve solo la prima volta e quando cambiano
  coordinate o raggi (i due comandi intermedi sono utili solo se la password viene cambiata).
- Per spegnere: `npm run stack:down`.
- La geolocalizzazione funziona su `localhost` nel browser del PC. Su telefono serve
  HTTPS: imposta `SITE_ADDRESS` con un dominio oppure usa un tunnel
  (`cloudflared tunnel --url http://localhost:5173` con il client in sviluppo).

## Avvio come sviluppatore
Il database gira in Docker; server e client sul PC con ricarica automatica.

    npm run db:up
    $env:DATABASE_URL="postgres://explore:<password>@localhost:5432/explore" 
    docker compose exec db psql -U explore -d explore -c "ALTER USER explore PASSWORD '<password>'"
    npm run seed -w apps/server
    npm run dev:server     # terminale 1: API su http://localhost:3000
    npm run dev:client     # terminale 2: client Vite (indirizzo stampato nel terminale)

In sviluppo ogni luogo ha il pulsante «Simula arrivo», che inserisce una posizione dentro
l'area senza muoversi: serve per provare sblocchi, quiz, sincronizzazione e
cancellazione dei dati dal PC.

## Controlli

    npm run validate:content        # valida i 15 luoghi, l'informativa e le sfide
    npm test -w apps/client         # test del client
    npm test -w apps/server         # test del server
    npm run build                   # compila shared, server e client

Prove manuali (richiedono lo stack attivo; da Git Bash o WSL):

    bash scripts/smoke-sync.sh
    bash scripts/smoke-two-clients.sh

## Struttura
- `apps/client`: PWA (React + Vite)
- `apps/server`: backend (NestJS, monolite modulare)
- `packages/shared`: tipi e schemi condivisi
- `content/`: pacchetti JSON dei luoghi, sfide di squadra, testi legali
- `infra/`: configurazioni Docker, proxy Caddy e script SQL del database
- `scripts/`: validazione dei contenuti e prove di sincronizzazione
- `docs/`: documentazione (vedi sotto)

## Documentazione
- `docs/formati.md`: formati condivisi tra client e server
- `docs/regole-gioco.md`: punteggi, badge e sfide
- `docs/requisiti-mvp.md`: requisiti dell'MVP
- `docs/adr/`: decisioni architetturali (ADR 0001–0005)
- `docs/BACKLOG.md`: attività per fase
- `docs/prove-fase3.md`: scenari di prova
- `docs/lighthouse-fase3.html`: report Lighthouse

## Workflow Git
- `main` si modifica solo tramite pull request.
- Un branch per funzionalità: `feature/<nome-breve>`.
- Almeno una revisione di un altro componente prima del merge.
- Commit in stile Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).