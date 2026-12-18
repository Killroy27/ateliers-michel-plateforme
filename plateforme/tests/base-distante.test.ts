/* Hébergement : base Turso (libSQL) en ligne, SQLite fichier en local. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createClient } from '@libsql/client'
import { describe, expect, test } from 'vitest'
import { configBase, creerClient } from '@/lib/db'
import { appliquerMigrations } from '../scripts/migrer-turso'

describe('choix de la base', () => {
  test('Turso prioritaire quand il est configuré, avec son jeton', () => {
    expect(configBase({ TURSO_DATABASE_URL: 'libsql://demo.turso.io', TURSO_AUTH_TOKEN: 'jeton', DATABASE_URL: 'file:./x.db' }))
      .toEqual({ type: 'libsql', url: 'libsql://demo.turso.io', jeton: 'jeton' })
  })
  test('sinon SQLite fichier, avec la base de développement par défaut', () => {
    expect(configBase({ DATABASE_URL: 'file:./prisma/essai.db' })).toEqual({ type: 'sqlite', url: 'file:./prisma/essai.db' })
    expect(configBase({})).toEqual({ type: 'sqlite', url: 'file:./prisma/dev.db' })
  })
  test('une DATABASE_URL libsql:// passe aussi par Turso', () => {
    expect(configBase({ DATABASE_URL: 'libsql://autre.turso.io' }).type).toBe('libsql')
  })
})

describe('migrations sur une base libSQL', () => {
  test('toutes les migrations s’appliquent une fois, puis Prisma lit la base via l’adaptateur libSQL', async () => {
    const url = `file:${path.join(mkdtempSync(path.join(tmpdir(), 'turso-')), 'base.db').replace(/\\/g, '/')}`
    const client = createClient({ url })
    const premieres = await appliquerMigrations(client, path.join(process.cwd(), 'prisma', 'migrations'))
    expect(premieres.length).toBeGreaterThanOrEqual(3)
    expect(await appliquerMigrations(client, path.join(process.cwd(), 'prisma', 'migrations'))).toEqual([])
    client.close()
    const prisma = creerClient({ type: 'libsql', url })
    expect(await prisma.utilisateur.count()).toBe(0)
    await prisma.$disconnect()
  })
})
