#!/usr/bin/env bash
# Prova rapida: registra un utente, invia azioni due volte, prova una posizione falsa
BASE=${BASE:-http://localhost:3000/api}
NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
DEV="dev-smoke-$RANDOM"
H='Content-Type: application/json'

TOKEN=$(curl -s -X POST "$BASE/auth/register" -H "$H" \
  -d '{"nickname":"prova","teamName":"squadra-test","consent":true, "password":"password-sicura-123"}' \
  | sed -E 's/.*"token":"([^"]+)".*/\1/')
echo "token: ${TOKEN:0:20}..."

BODY='{"commands":[
 {"deviceId":"'$DEV'","seq":0,"type":"VisitPoi","payload":{"poiId":"basilica-san-nicola"},"position":{"lat":41.1299,"lng":16.8703,"accuracy":10},"createdAt":"'$NOW'"},
 {"deviceId":"'$DEV'","seq":1,"type":"StoryViewed","payload":{"poiId":"basilica-san-nicola"},"createdAt":"'$NOW'"}
]}'
echo "--- primo invio";    curl -s -X POST "$BASE/sync" -H "$H" -H "Authorization: Bearer $TOKEN" -d "$BODY"; echo
echo "--- secondo invio (i punti NON devono aumentare)"
curl -s -X POST "$BASE/sync" -H "$H" -H "Authorization: Bearer $TOKEN" -d "$BODY"; echo

FAR='{"commands":[{"deviceId":"'$DEV'-far","seq":0,"type":"VisitPoi","payload":{"poiId":"basilica-san-nicola"},"position":{"lat":41.18,"lng":16.8703,"accuracy":10},"createdAt":"'$NOW'"}]}'
echo "--- posizione a ~5 km (deve essere rejected / too-far)"
curl -s -X POST "$BASE/sync" -H "$H" -H "Authorization: Bearer $TOKEN" -d "$FAR"; echo
echo "--- classifica"; curl -s "$BASE/leaderboard"; echo
