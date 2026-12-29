import { describe, expect, it } from 'vitest'
import { validCoursJson } from '../cours-json.js'

describe('contenu JSON d’un cours', () => {
  it('accepte une suite de blocs correcte', () => {
    const { errors, blocs } = validCoursJson(JSON.stringify([
      { type: 'titre', texte: 'Fonctions affines' },
      { type: 'texte', texte: 'Une fonction affine s’écrit f(x) = ax + b.' },
      { type: 'formule', texte: 'a = (y2 - y1) / (x2 - x1)' },
      { type: 'liste', items: ['a : coefficient directeur', 'b : ordonnée à l’origine'] },
    ]))
    expect(errors).toEqual([])
    expect(blocs.length).toBe(4)
  })
  it('refuse du JSON cassé, un type inconnu et une liste sans items', () => {
    expect(validCoursJson('{pas du json').errors[0]).toMatch(/JSON valide/)
    expect(validCoursJson(JSON.stringify([{ type: 'video', texte: 'x' }])).errors[0]).toMatch(/type inconnu/)
    expect(validCoursJson(JSON.stringify([{ type: 'liste', items: [] }])).errors[0]).toMatch(/items/)
  })
  it('refuse un contenu qui n’est pas une liste', () => {
    expect(validCoursJson(JSON.stringify({ type: 'texte', texte: 'x' })).errors[0]).toMatch(/liste de blocs/)
  })
  it('un texte vide est refusé', () => {
    expect(validCoursJson(JSON.stringify([{ type: 'texte', texte: '   ' }])).errors[0]).toMatch(/vide/)
  })
})
