import { expect, test } from '@playwright/test'

const pages = [
  { name: 'memory', heading: /^Memory$/ },
  { name: 'mastermind', heading: /^Mastermind$/ },
  { name: 'simon', heading: /^Simon$/ },
  { name: 'sudoku', heading: /^Sudoku$/ },
]

for (const p of pages) {
  test(`${p.name} : la page s'affiche sans erreur`, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto(`/jeux/${p.name}`)
    await expect(page.getByRole('heading', { level: 1, name: p.heading })).toBeVisible()
    await page.waitForTimeout(400)
    await page.screenshot({ path: `e2e/screenshots/${info.project.name}-jeu-${p.name}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
    expect(errors).toEqual([])
  })
}

test('memory : retourner deux cartes compte un coup', async ({ page }) => {
  await page.goto('/jeux/memory')
  const hidden = page.getByRole('button', { name: 'Carte cachée' })
  await expect(hidden).toHaveCount(16)
  await hidden.nth(0).click()
  await hidden.nth(1).click()
  await expect(page.getByText(/Coups :/)).toContainText('1')
})

test('mastermind : une combinaison complète peut être validée', async ({ page }) => {
  await page.goto('/jeux/mastermind')
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Couleur rouge' }).click()
  await page.getByRole('button', { name: 'Valider' }).click()
  await expect(page.getByLabel(/bien placé, .* mal placé/)).toHaveCount(1)
})

test('simon : la partie démarre et l’entrée est attendue', async ({ page }) => {
  await page.goto('/jeux/simon')
  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByRole('status')).toContainText('À toi', { timeout: 15000 })
  await page.getByRole('button', { name: 'Bleu' }).click()
  await expect(page.getByRole('status')).toHaveText(/À toi|Raté|Regarde/)
})

test('sudoku : une case vide accepte un chiffre', async ({ page }) => {
  await page.goto('/jeux/sudoku')
  const grid = page.getByRole('grid', { name: 'Grille de sudoku' })
  await expect(grid.getByRole('button')).toHaveCount(81, { timeout: 15000 })
  const empty = grid.getByRole('button', { name: /vide/ }).first()
  await empty.click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await expect(page.getByRole('grid', { name: 'Grille de sudoku' }).getByRole('button', { name: /valeur 5/ }).first()).toBeVisible()
})
