# ADR 0001 - Monorepo con npm workspaces

- **Stato:** accettato
- **Contesto:** tre sviluppatori, TypeScript su client e server, tipi condivisi per il protocollo di sync.
- **Decisione:** un solo repository con `apps/*` e `packages/*`.
- **Alternative scartate:** repository separati (tipi duplicati, PR da coordinare a mano).
- **Conseguenze:** build e CI centralizzate; il repository cresce nel tempo.
