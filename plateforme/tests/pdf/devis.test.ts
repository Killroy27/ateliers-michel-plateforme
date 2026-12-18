import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { actionFiche } from '@/lib/fiche-service'
import { genererPdfDevis } from '@/lib/devis-service'
import { preparerBaseTest } from '../helpers/db'
import { lirePdf } from '../helpers/pdf'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
beforeAll(async () => { db = await preparerBaseTest('pdf') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('devis PDF', () => {
  test('scénario 1 : 3 pages, total et mention TVA réduite', async () => {
    const id = await releveScenario1(db)
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, new Date('2026-12-18T10:00:00'))
    const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, new Date('2026-12-18T10:00:00'))
    const d = await db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
    const pdf = await genererPdfDevis(db, BRUNO, d.id)
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF')
    const { pages, texte } = lirePdf(pdf)
    expect(pages).toBe(3)
    const compact = texte.replace(/\s/g, '')
    expect(compact).toContain('2110,49')
    expect(compact).toContain('5,5')
    expect(texte).toMatch(/278-0 bis A/)
    expect((await db.devis.findUniqueOrThrow({ where: { id: d.id } })).pdfPath).toBeTruthy()
  })
})
