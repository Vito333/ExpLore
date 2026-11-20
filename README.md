# ExpLore

Serious game location-based (offline-first) sul patrimonio culturale di Bari.

## Avvio rapido
    cp .env.example .env
    docker compose up -d db

## Struttura
- `apps/client`: PWA (React + Vite)
- `apps/server`: backend (NestJS, monolite modulare)
- `packages/shared`: tipi e schemi condivisi
- `content/`: pacchetti JSON dei POI
- `infra/`: configurazioni Docker, proxy e DB
- `docs/adr/`: decisioni architetturali
- `docs/BACKLOG.md`: attività per fase

## Workflow Git
- `main` si modifica solo tramite pull request.
- Un branch per funzionalità: `feature/<nome-breve>`.
- Almeno una revisione di un altro componente prima del merge.
- Commit in stile Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
