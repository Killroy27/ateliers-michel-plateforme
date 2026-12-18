import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ImportTarif } from '@/components/reglages/ImportTarif'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

export default async function ImportTarifPage() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const fournisseurs = await prisma.fournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { nom: 'asc' } })
  return (
    <div className="space-y-6">
      <div>
        <Link href="/fournisseurs" className="text-sm text-gris hover:text-accent">← Fournisseurs</Link>
        <h1 className="text-3xl font-semibold">Importer un tarif</h1>
        <p className="text-sm text-gris">Excel ou CSV : les valeurs sont lues directement dans le fichier, l’IA ne fait qu’associer les colonnes. PDF : l’IA lit le document, chaque prix est à vérifier.</p>
      </div>
      <ImportTarif fournisseurs={fournisseurs.map((f) => ({ id: f.id, nom: f.nom }))} />
    </div>
  )
}
