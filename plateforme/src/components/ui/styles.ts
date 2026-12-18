export const champ = 'w-full rounded-lg border border-ligne bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none'
export const etiquette = 'mb-1 block text-xs font-semibold text-gris'
export const carte = 'rounded-2xl border border-ligne bg-white p-5'
export const boutonPrincipal = 'rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50'
export const boutonSecondaire = 'rounded-lg border border-ligne bg-white px-4 py-2 text-sm font-semibold hover:border-accent disabled:opacity-50'
export const puce = (actif: boolean) => `rounded-full border px-3 py-1 text-sm ${actif ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-ligne bg-white'}`
