/*
 * Étape de build (Vercel) : prépare la base Turso.
 * - applique les migrations manquantes ;
 * - charge les données de démo uniquement si la base est vide (jamais d'écrasement des essais du jury).
 * En local (fichier SQLite), ne fait rien : la base se gère avec prisma migrate et prisma/seed.ts.
 */
import path from 'node:path'
import { createClient } from '@libsql/client'
import { configBase, creerClient } from '../src/lib/db'
import { appliquerMigrations } from './migrer-turso'

export async function preparerBase(env: Record<string, string | undefined>): Promise<{ migrations: string[]; donnees: 'chargees' | 'conservees' | 'local' }> {
  const cfg = configBase(env)
  if (cfg.type !== 'libsql') return { migrations: [], donnees: 'local' }
  const client = createClient({ url: cfg.url, authToken: cfg.jeton })
  const migrations = await appliquerMigrations(client, path.join(process.cwd(), 'prisma', 'migrations'))
  client.close()
  const prisma = creerClient(cfg)
  try {
    if (await prisma.atelier.count()) return { migrations, donnees: 'conservees' }
    const { chargerDemo } = await import('../prisma/seed')
    await chargerDemo(prisma, env.DEMO_MOT_DE_PASSE)
    return { migrations, donnees: 'chargees' }
  } finally {
    await prisma.$disconnect()
  }
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/preparer-base.ts')) {
  preparerBase(process.env)
    .then((r) => console.log(`Base : ${r.migrations.length} migration(s) appliquée(s), données ${r.donnees}.`))
    .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1) })
}
