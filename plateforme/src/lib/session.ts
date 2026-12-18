import 'server-only'
import { cookies } from 'next/headers'
import { decoderJeton, encoderJeton, type Session } from './session-jeton'

const COOKIE = 'am_session'

function secret(): string {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET manquant dans .env.local')
  return s
}

export async function getSession(): Promise<Session | null> {
  const c = (await cookies()).get(COOKIE)
  return c ? decoderJeton(c.value, secret()) : null
}

/** À appeler depuis une Server Function ou une Route Handler. */
export async function ouvrirSession(s: Session): Promise<void> {
  ;(await cookies()).set(COOKIE, encoderJeton(s, secret()), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 12,
  })
}

export async function deconnecter(): Promise<void> {
  ;(await cookies()).delete(COOKIE)
}
