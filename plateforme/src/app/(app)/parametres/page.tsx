import { redirect } from 'next/navigation'
import { FormParametres } from '@/components/reglages/FormParametres'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

export default async function Parametres() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const p = await prisma.parametres.findUniqueOrThrow({ where: { atelierId: s.atelierId } })
  const { atelierId: _a, modifiePar, modifieLe, ...valeurs } = p
  const derniere = modifiePar && modifieLe
    ? `Dernière modification · ${modifiePar} · ${modifieLe.toLocaleDateString('fr-FR')} à ${modifieLe.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
    : null
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Paramètres</h1>
        <p className="text-sm text-gris">Les règles de calcul de l’atelier. Chaque modification s’applique aux prochains calculs de fiche.</p>
      </div>
      <FormParametres valeurs={valeurs} derniereModif={derniere} />
    </div>
  )
}
