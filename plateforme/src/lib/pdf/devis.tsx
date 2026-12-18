import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { FicheCalculee, LigneCalculee } from '../calcul/types'

export interface DonneesDevisPdf {
  numero: string
  date: Date
  validiteJours: number
  acomptePct: number
  tauxHoraireCents: number
  atelier: { raisonSociale: string; adresse: string; siret: string; rcs: string; tvaIntra: string; rge: string; assureurDecennale: string; mediateur: string; email: string; telephone: string }
  client: { prenom: string; nom: string; adresse: string; ville: string; email: string; telephone: string }
  commercial: { prenom: string; nom: string; email: string; telephone: string }
  fiche: FicheCalculee
  regles: { code: string; libelle: string; mention: string; source: string }[]
}

/** Helvetica (polices standard) n'encode que WinAnsi : on remplace ce qui sort de ce jeu. */
export function propre(t: string): string {
  return t
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/Δ/g, 'Delta ')
    .replace(/[‐-―]/g, '-')
    .replace(/[^\x20-\x7e\u00a0-\u00ff€œŒ’‘“”…•²³°]/g, '')
}
const fmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const eur = (c: number) => propre(fmt.format(c / 100))
const pct = (t: number) => propre(`${(t * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`)
const num = (x: number, d = 2) => propre(x.toLocaleString('fr-FR', { maximumFractionDigits: d }))
const jour = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })

const ORANGE = '#F27C00'
const s = StyleSheet.create({
  page: { padding: 36, fontSize: 9, fontFamily: 'Helvetica', color: '#222221' },
  entete: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  marque: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: ORANGE },
  titre: { fontSize: 13, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  petit: { fontSize: 8, color: '#6B6B6B' },
  bloc: { borderWidth: 1, borderColor: '#E5E5E5', borderRadius: 4, padding: 8, marginBottom: 10 },
  ligne: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#EEEEEE', paddingVertical: 4 },
  th: { fontFamily: 'Helvetica-Bold', backgroundColor: '#FFF1E2' },
  c1: { width: 24 }, c2: { flex: 1 }, c3: { width: 70 }, c4: { width: 30, textAlign: 'right' }, c5: { width: 62, textAlign: 'right' }, c6: { width: 40, textAlign: 'right' }, c7: { width: 66, textAlign: 'right' },
  total: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  gras: { fontFamily: 'Helvetica-Bold' },
  pied: { position: 'absolute', bottom: 20, left: 36, right: 36, fontSize: 7, color: '#6B6B6B', textAlign: 'center' },
  signature: { height: 70, borderWidth: 1, borderColor: '#BBBBBB', borderStyle: 'dashed', marginTop: 6 },
})

const PICTO: Record<string, string> = { FENETRE: '[F]', PORTE_FENETRE: '[PF]', BAIE: '[B]', PORTE_ENTREE: '[P]', VOLET: '[V]', AGENCEMENT: '[A]' }

function Pied({ d, page }: { d: DonneesDevisPdf; page: number }) {
  const a = d.atelier
  return (
    <Text style={s.pied} fixed>
      {propre(`${a.raisonSociale} · ${a.adresse} · SIRET ${a.siret} · ${a.rcs} · TVA ${a.tvaIntra} · ${a.rge} · Décennale : ${a.assureurDecennale} — Devis ${d.numero} — page ${page}/3`)}
    </Text>
  )
}

function Ligne({ l }: { l: LigneCalculee }) {
  const perf = [l.uw !== null ? `Uw ${num(l.uw)}` : null, l.sw !== null ? `Sw ${num(l.sw)}` : null].filter(Boolean).join(' · ')
  return (
    <View style={s.ligne} wrap={false}>
      <Text style={s.c1}>{PICTO[l.categorie] ?? ''}</Text>
      <View style={s.c2}>
        <Text style={s.gras}>{propre(`${l.designation}${l.indicatif ? ' · sur mesure, prix indicatif' : ''}`)}</Text>
        <Text style={s.petit}>{propre(`Réf. ${l.gammeRef}${perf ? ' · ' + perf : ''}${l.habillageCents ? ` · habillage ${eur(l.habillageCents)} HT` : ''}`)}</Text>
      </View>
      <Text style={s.c3}>{propre(`${l.largeurCm} × ${l.hauteurCm} cm`)}</Text>
      <Text style={s.c4}>{l.quantite}</Text>
      <Text style={s.c5}>{eur(l.puHtCents)}</Text>
      <Text style={s.c6}>{pct(l.tauxTva)}</Text>
      <Text style={s.c7}>{eur(l.totalHtCents)}</Text>
    </View>
  )
}

export function DevisPdf({ d }: { d: DonneesDevisPdf }) {
  const f = d.fiche
  const a = d.atelier
  const fin = new Date(d.date.getTime() + d.validiteJours * 86400000)
  const tauxTtc = Math.round(d.tauxHoraireCents * (1 + (f.tva[0]?.taux ?? 0.1)))
  const reduit = f.lignes.some((l) => l.tauxTva < 0.1)
  const postes: [string, number][] = [
    [f.habillageCents ? `Fournitures (menuiseries, options et habillage ${eur(f.habillageCents)})` : 'Fournitures (menuiseries et options)', f.fournituresCents],
    [`Main-d'œuvre de pose : ${num(f.heures.total)} h × ${eur(d.tauxHoraireCents)} HT (${eur(tauxTtc)} TTC) — ${f.nbPoseurs} poseur(s), ${num(f.nbJours, 1)} jour(s)`, f.moCents],
    ['Déplacement', f.deplacementCents],
    ['Repas des poseurs', f.repasCents],
    ['Équipement (nacelle / échafaudage)', f.equipementCents],
    ['Location de grue', f.grueCents ?? 0],
    ['Frais annexes', f.fraisAnnexesCents ?? 0],
    ['Énergie et consommables', f.energieCents],
  ]
  return (
    <Document title={`Devis ${d.numero}`} author={a.raisonSociale} language="fr">
      {/* Page 1 — ouvrages */}
      <Page size="A4" style={s.page}>
        <View style={s.entete}>
          <View>
            <Text style={s.marque}>{propre(a.raisonSociale)}</Text>
            <Text style={s.petit}>{propre(a.adresse)}</Text>
            <Text style={s.petit}>{propre(`${a.telephone} · ${a.email}`)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.titre}>{propre(`DEVIS ${d.numero}`)}</Text>
            <Text>{propre(`Date : ${jour(d.date)}`)}</Text>
            <Text>{propre(`Valable jusqu'au ${jour(fin)} (${d.validiteJours} jours)`)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[s.bloc, { flex: 1 }]}>
            <Text style={s.petit}>Client</Text>
            <Text style={s.gras}>{propre(`${d.client.prenom} ${d.client.nom}`)}</Text>
            <Text>{propre(d.client.adresse)}</Text>
            <Text>{propre(`${d.client.telephone} · ${d.client.email}`)}</Text>
          </View>
          <View style={[s.bloc, { flex: 1 }]}>
            <Text style={s.petit}>Votre interlocuteur</Text>
            <Text style={s.gras}>{propre(`${d.commercial.prenom} ${d.commercial.nom}`)}</Text>
            <Text>{propre(`${d.commercial.telephone} · ${d.commercial.email}`)}</Text>
          </View>
        </View>
        <Text style={[s.titre, { marginTop: 4 }]}>Ouvrages</Text>
        <View style={[s.ligne, s.th]}>
          <Text style={s.c1} /><Text style={s.c2}>Désignation</Text><Text style={s.c3}>Cotes (L × H)</Text>
          <Text style={s.c4}>Qté</Text><Text style={s.c5}>PU HT</Text><Text style={s.c6}>TVA</Text><Text style={s.c7}>Total HT</Text>
        </View>
        {f.lignes.map((l) => <Ligne key={l.index} l={l} />)}
        <Text style={[s.petit, { marginTop: 8 }]}>
          {propre('Cotes relevées lors de la visite ; elles seront vérifiées sur place avant la mise en fabrication. [F] fenêtre · [PF] porte-fenêtre · [B] baie · [P] porte · [V] volet · [A] agencement.')}
        </Text>
        <Pied d={d} page={1} />
      </Page>

      {/* Page 2 — récapitulatif */}
      <Page size="A4" style={s.page}>
        <Text style={s.titre}>{propre(`Récapitulatif — devis ${d.numero}`)}</Text>
        <View style={s.bloc}>
          {postes.filter(([, c]) => c > 0).map(([lib, c]) => (
            <View key={lib} style={s.total}><Text style={{ flex: 1, paddingRight: 8 }}>{propre(lib)}</Text><Text>{eur(c)}</Text></View>
          ))}
          {f.remiseCents > 0 && <View style={s.total}><Text>Remise commerciale</Text><Text>{propre(`- ${eur(f.remiseCents)}`)}</Text></View>}
        </View>
        <View style={[s.bloc, { marginLeft: 220 }]}>
          <View style={s.total}><Text style={s.gras}>Total HT</Text><Text style={s.gras}>{eur(f.totalHtCents)}</Text></View>
          {f.tva.map((t) => (
            <View key={t.taux} style={s.total}><Text>{propre(`TVA ${pct(t.taux)} sur ${eur(t.baseCents)}`)}</Text><Text>{eur(t.montantCents)}</Text></View>
          ))}
          <View style={[s.total, { borderTopWidth: 1, borderTopColor: ORANGE, marginTop: 4, paddingTop: 4 }]}>
            <Text style={[s.gras, { fontSize: 11 }]}>{f.indicatif ? 'Total TTC estimatif' : 'Total TTC'}</Text><Text style={[s.gras, { fontSize: 11 }]}>{eur(f.totalTtcCents)}</Text>
          </View>
          <View style={s.total}><Text>{propre(`Acompte à la commande (${pct(d.acomptePct / 100)})`)}</Text><Text>{eur(f.acompteCents)}</Text></View>
        </View>
        {f.indicatif && (
          <View style={s.bloc}>
            <Text style={s.gras}>Prix indicatif, sous réserve de confirmation fournisseur</Text>
            <Text>{propre('Les ouvrages sur mesure sont chiffrés à titre indicatif. Une révision vous sera proposée avant commande si le prix confirmé par le fournisseur dépasse le seuil prévu aux conditions.')}</Text>
          </View>
        )}
        <Text style={[s.titre, { fontSize: 10 }]}>Mentions fiscales</Text>
        {d.regles.map((r) => (
          <Text key={r.code} style={{ marginBottom: 4 }}>{propre(`${r.code} — ${r.mention} (${r.source})`)}</Text>
        ))}
        <Text style={[s.titre, { fontSize: 10, marginTop: 8 }]}>Conditions</Text>
        <Text>{propre(`Devis gratuit, valable ${d.validiteJours} jours. Acompte de ${pct(d.acomptePct / 100)} à la commande, solde à la fin du chantier. Délai de fabrication communiqué à la commande. Garantie décennale : ${a.assureurDecennale}. Médiateur de la consommation : ${a.mediateur}.`)}</Text>
        <Pied d={d} page={2} />
      </Page>

      {/* Page 3 — accord, attestation, rétractation */}
      <Page size="A4" style={s.page}>
        <Text style={s.titre}>Bon pour accord</Text>
        <View style={s.bloc}>
          <Text>{propre(`Je soussigné(e) ${d.client.prenom} ${d.client.nom} accepte le devis ${d.numero} d'un montant de ${eur(f.totalTtcCents)} TTC et verse un acompte de ${eur(f.acompteCents)}.`)}</Text>
          <Text style={{ marginTop: 6 }}>{propre('Fait à ............................................, le ......../......../............')}</Text>
          <Text style={{ marginTop: 6 }}>{propre('Signature précédée de la mention « Bon pour accord » :')}</Text>
          <View style={s.signature} />
        </View>
        {reduit && (
          <>
            <Text style={s.titre}>{propre('Attestation simplifiée — TVA à taux réduit')}</Text>
            <View style={s.bloc}>
              <Text>{propre("J'atteste que les travaux portent sur un local à usage d'habitation achevé depuis plus de deux ans, et qu'ils ne concourent pas à la production d'un immeuble neuf (art. 278-0 bis A et 279-0 bis du CGI). Je conserve une copie de cette attestation et des factures.")}</Text>
              <Text style={{ marginTop: 8 }}>{propre('Nom, date et signature :')}</Text>
              <View style={[s.signature, { height: 50 }]} />
            </View>
          </>
        )}
        <Text style={s.titre}>Formulaire de rétractation</Text>
        <View style={s.bloc}>
          <Text style={s.petit}>{propre('Contrat conclu hors établissement : vous disposez de 14 jours à compter de la signature pour vous rétracter (art. L221-18 du Code de la consommation). Complétez et renvoyez ce formulaire uniquement si vous souhaitez vous rétracter.')}</Text>
          <Text style={{ marginTop: 6 }}>{propre(`À l'attention de ${a.raisonSociale}, ${a.adresse}, ${a.email} :`)}</Text>
          <Text>{propre(`Je vous notifie par la présente ma rétractation du contrat portant sur le devis ${d.numero}.`)}</Text>
          <Text style={{ marginTop: 6 }}>{propre('Commandé le : ................  Nom du client : ..............................................')}</Text>
          <Text style={{ marginTop: 6 }}>{propre('Adresse : ..........................................................................................')}</Text>
          <Text style={{ marginTop: 6 }}>{propre('Date et signature :')}</Text>
          <View style={[s.signature, { height: 40 }]} />
        </View>
        <Pied d={d} page={3} />
      </Page>
    </Document>
  )
}
