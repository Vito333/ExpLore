// Copia i luoghi di content/poi nella tabella pois. Si può rilanciare quante volte si vuole.
const { Pool } = require('pg');
const fs = require('node:fs');
const path = require('node:path');

const dir = process.env.CONTENT_DIR ?? path.resolve(__dirname, '../../../content/poi');
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://explore:change_me@localhost:5432/explore',
});

async function main() {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json');
  for (const f of files) {
    const poi = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const g = poi.geofence;
    await pool.query(
      `INSERT INTO pois (id, name, location, radius_m)
       VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography, $5)
       ON CONFLICT (id) DO UPDATE
         SET name = EXCLUDED.name, location = EXCLUDED.location, radius_m = EXCLUDED.radius_m`,
      [poi.id, poi.i18n.it.title, g.lng, g.lat, Math.round(g.radiusMeters)],
    );
    console.log('POI caricato:', poi.id);
  }
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
