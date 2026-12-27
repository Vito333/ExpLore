# Backlog

## Fase 0 - M1 Requisiti e ambiente (settimana 2)
- [✓] Struttura repository, Docker, database PostGIS
- [✓] Requisiti e ambito dell'MVP
- [✓] Stato dell'arte

## Fase 1 - M2 Architettura e scheletro PWA (settimana 4)
- [✓] Pacchetto shared: schemi Zod del protocollo di sync
- [✓] Scheletro server NestJS con moduli e /api/health
- [✓] Scheletro client PWA (Vite, Service Worker, manifest)
- [✓] Stack Docker Compose completo e CI
- [✓] ADR strategia di risoluzione dei conflitti
- [✓] Verifica precoce geofence su dispositivi reali

## Fase 2 - M3 MVP completo (settimana 7)
- [✓] Geofence client: Haversine, filtri, isteresi, permanenza minima
- [✓] Outbox locale con Dexie e Background Sync
- [✓] Endpoint POST /sync idempotente (processed_ops)
- [✓] Validazione server con PostGIS e plausibilita
- [✓] Pacchetti contenuto per 3-4 POI (it/en)
- [✓] Game Engine: missioni e condizioni di sblocco
- [✓] Punteggi, badge e classifica di squadra
- [✓] Sfide di squadra con ricompensa idempotente
- [✓] Consenso privacy e cancellazione dati

## Fase 3 - M4 Test e blocco funzionalita (settimana 9)
- [✓] Simulazione di due client offline sulla stessa missione
- [✓] Test unitari su filtri e condizioni di sblocco
- [✓] Prove sul campo a Turi
- [✓] Prove sul campo a Bari
- [✓] Audit Lighthouse (schermata di accesso) e accessibilita

## Fase 4 - M5 Consegna (settimana 10)
- [ ] Relazione finale
- [ ] Consegna applicazione e relazione
