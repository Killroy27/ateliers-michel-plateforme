'use server'
import { redirect } from 'next/navigation'
import { trouverCompte } from '@/lib/comptes'
import { deconnecter, ouvrirSession } from '@/lib/session'

export async function connecter(formData: FormData) {
  const compte = await trouverCompte(String(formData.get('compte') ?? ''))
  if (!compte) redirect('/connexion')
  await ouvrirSession({ userId: compte.id, atelierId: compte.atelierId, role: compte.role })
  redirect('/')
}

export async function seDeconnecter() {
  await deconnecter()
  redirect('/connexion')
}
