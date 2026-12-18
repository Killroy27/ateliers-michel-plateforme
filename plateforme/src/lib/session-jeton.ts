import { createHmac, timingSafeEqual } from 'node:crypto'

export type Role = 'ADMIN' | 'COMMERCIAL'
export interface Session { userId: string; atelierId: string; role: Role }

function signer(corps: string, secret: string): string {
  return createHmac('sha256', secret).update(corps).digest('base64url')
}

export function encoderJeton(s: Session, secret: string): string {
  const corps = Buffer.from(JSON.stringify(s)).toString('base64url')
  return `${corps}.${signer(corps, secret)}`
}

export function decoderJeton(jeton: string, secret: string): Session | null {
  const [corps, sig] = jeton.split('.')
  if (!corps || !sig) return null
  const attendu = Buffer.from(signer(corps, secret))
  const recu = Buffer.from(sig)
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return null
  try {
    const s = JSON.parse(Buffer.from(corps, 'base64url').toString()) as Session
    if (!s.userId || !s.atelierId || (s.role !== 'ADMIN' && s.role !== 'COMMERCIAL')) return null
    return s
  } catch {
    return null
  }
}
