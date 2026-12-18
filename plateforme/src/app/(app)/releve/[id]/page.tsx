import { notFound, redirect } from 'next/navigation'
import { Releve } from '@/components/releve/Releve'
import { ErreurMetier } from '@/lib/acces'
import { prisma } from '@/lib/db'
import { etatReleve } from '@/lib/releve-etat'
import { getSession } from '@/lib/session'

export default async function PageReleve({ params }: PageProps<'/releve/[id]'>) {
  const { id } = await params
  const s = await getSession()
  if (!s) redirect('/connexion')
  try {
    const etat = await etatReleve(prisma, s, id)
    return <Releve initial={JSON.parse(JSON.stringify(etat))} />
  } catch (e) {
    if (e instanceof ErreurMetier) notFound()
    throw e
  }
}
