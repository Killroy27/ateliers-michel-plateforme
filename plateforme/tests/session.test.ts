import { describe, expect, test } from 'vitest'
import { decoderJeton, encoderJeton } from '@/lib/session-jeton'

const SECRET = 'secret-de-test'

describe('jeton de session', () => {
  test('aller-retour', () => {
    const j = encoderJeton({ userId: 'u1', atelierId: 'a1', role: 'ADMIN' }, SECRET)
    expect(decoderJeton(j, SECRET)).toEqual({ userId: 'u1', atelierId: 'a1', role: 'ADMIN' })
  })
  test('jeton modifié refusé', () => {
    const j = encoderJeton({ userId: 'u1', atelierId: 'a1', role: 'COMMERCIAL' }, SECRET)
    const [corps, sig] = j.split('.')
    const falsifie = Buffer.from(JSON.stringify({ userId: 'u1', atelierId: 'a1', role: 'ADMIN' })).toString('base64url') + '.' + sig
    expect(decoderJeton(falsifie, SECRET)).toBeNull()
    expect(decoderJeton(corps + '.x', SECRET)).toBeNull()
    expect(decoderJeton(j, 'autre')).toBeNull()
  })
})
