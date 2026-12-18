'use client'
import type { Actions } from './Releve'
import { EtapeOptions } from './EtapeOptions'
import { EtapeFiche } from './EtapeFiche'
import { EtapeDevis } from './EtapeDevis'

export function EtapesSuivantes(p: Actions & { etape: number }) {
  if (p.etape === 4) return <EtapeOptions {...p} />
  if (p.etape === 5) return <EtapeFiche {...p} />
  return <EtapeDevis {...p} />
}
