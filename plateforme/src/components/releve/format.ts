const f = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
export const euros = (cents: number) => f.format(cents / 100)
export const pct = (t: number) => `${(t * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
export const h = (x: number) => `${x.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`
