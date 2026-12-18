#!/usr/bin/env bash
# Due dispositivi dello stesso account inviano le stesse azioni: i punti non devono raddoppiare
BASE=${BASE:-http://localhost:3000/api}
NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
H='Content-Type: application/json'
NICK="due-client-$RANDOM"
TOKEN=$(curl -s -X POST "$BASE/auth/register" -H "$H" \
  -d '{"nickname":"'$NICK'","password":"secret~+removed","teamName":"squadra-test","consent":true}' \
  | sed -E 's/.*"token":"([^"]+)".*/\1/')
cmds() { # $1 = deviceId
  echo '{"sentAt":"'$NOW'","commands":[
   {"deviceId":"'$1'","seq":0,"type":"VisitPoi","payload":{"poiId":"castello-svevo"},"position":{"lat":41.127901,"lng":16.866398,"accuracy":10},"createdAt":"'$NOW'"},
   {"deviceId":"'$1'","seq":1,"type":"StoryViewed","payload":{"poiId":"castello-svevo"},"createdAt":"'$NOW'"}]}'
}
send() { curl -s -X POST "$BASE/sync" -H "$H" -H "Authorization: Bearer $TOKEN" -d "$1"; echo; }
echo "--- dispositivo B"; send "$(cmds dev-B)"
echo "--- dispositivo A (stesse azioni: attesi acked con reason already-*)"; send "$(cmds dev-A)"
echo "--- profilo: punti attesi 15 (10 visita + 5 racconto), non 30"
curl -s "$BASE/me" -H "Authorization: Bearer $TOKEN"; echo