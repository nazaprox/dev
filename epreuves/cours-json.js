// Contenu structuré d'un cours (format JSON). Blocs autorisés : titre, texte, formule, exemple, liste.
// Le rendu côté navigateur n'utilise jamais innerHTML : le contenu est affiché en texte.

export const TYPES_BLOC = ['titre', 'texte', 'formule', 'exemple', 'liste']
const MAX_BLOCS = 300

export function validCoursJson(texte) {
  let blocs
  try {
    blocs = JSON.parse(texte)
  } catch {
    return { errors: ['Le contenu n’est pas du JSON valide.'], blocs: null }
  }
  if (!Array.isArray(blocs)) return { errors: ['Le contenu doit être une liste de blocs.'], blocs: null }
  if (blocs.length === 0) return { errors: ['Ajoute au moins un bloc.'], blocs: null }
  if (blocs.length > MAX_BLOCS) return { errors: [`Maximum ${MAX_BLOCS} blocs.`], blocs: null }
  const errors = []
  const propres = blocs.map((b, i) => {
    const n = i + 1
    if (!b || typeof b !== 'object') {
      errors.push(`Bloc ${n} : objet attendu.`)
      return null
    }
    if (!TYPES_BLOC.includes(b.type)) {
      errors.push(`Bloc ${n} : type inconnu (${TYPES_BLOC.join(', ')}).`)
      return null
    }
    if (b.type === 'liste') {
      if (!Array.isArray(b.items) || b.items.length === 0) {
        errors.push(`Bloc ${n} : une liste a besoin de « items ».`)
        return null
      }
      return { type: 'liste', items: b.items.slice(0, 100).map((x) => String(x).slice(0, 500)) }
    }
    const texte = String(b.texte ?? '').trim()
    if (!texte) {
      errors.push(`Bloc ${n} : « texte » est vide.`)
      return null
    }
    if (texte.length > 5000) {
      errors.push(`Bloc ${n} : texte trop long (5000 caractères maximum).`)
      return null
    }
    return { type: b.type, texte }
  })
  if (errors.length) return { errors, blocs: null }
  return { errors: [], blocs: propres }
}
