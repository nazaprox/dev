import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const pages = [
  { name: 'accueil', path: '/', heading: /casse-têtes/i },
  { name: 'jeux', path: '/jeux', heading: /^Jeux$/ },
  { name: 'cube', path: '/jeux/rubik-3x3', heading: /Rubik/ },
  { name: 'taquin', path: '/jeux/taquin', heading: /^Taquin$/ },
  { name: '2048', path: '/jeux/2048', heading: /^2048$/ },
  { name: 'anagramme', path: '/jeux/anagramme', heading: /Anagrammes/ },
  { name: 'pong', path: '/jeux/pong', heading: /^Pong$/ },
  { name: 'clicker', path: '/jeux/clicker', heading: /^Clicker$/ },
  { name: 'vitesse', path: '/jeux/vitesse-clic', heading: /Vitesse de clic/ },
  { name: 'cyber-ferme', path: '/jeux/cyber-ferme', heading: /Cyber-Ferme/ },
  { name: 'concours', path: '/concours', heading: /^Concours$/ },
  { name: 'pass', path: '/pass', heading: /Pass et soutien/ },
]

// Erreurs JavaScript et erreurs de console, collectées pendant la visite.
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`)
  })
  return errors
}

test.beforeAll(() => {
  mkdirSync('e2e/screenshots', { recursive: true })
})

test.describe('chaque page', () => {
  for (const p of pages) {
    test(`${p.name} : s'affiche, sans erreur ni débordement`, async ({ page }, testInfo) => {
      const errors = watchErrors(page)
      await page.goto(p.path)
      await expect(page.getByRole('heading', { level: 1, name: p.heading })).toBeVisible()
      await page.waitForTimeout(500)
      await page.screenshot({ path: `e2e/screenshots/${testInfo.project.name}-${p.name}.png`, fullPage: true })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(overflow, 'pas de défilement horizontal').toBe(false)
      expect(errors, 'aucune erreur JavaScript').toEqual([])
    })
  }
})

test('navigation : les liens du menu fonctionnent', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Concours', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Concours de vitesse de clic' })).toBeVisible()
  await page.getByRole('link', { name: 'Pass', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Pass et soutien/ })).toBeVisible()
})

test('page inconnue : message de secours', async ({ page }) => {
  await page.goto('/introuvable')
  await expect(page.getByText('Page introuvable')).toBeVisible()
})

test('cube : un glissement sur une rangée compte un coup', async ({ page }) => {
  await page.goto('/jeux/rubik-3x3')
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  // Laisse à Three.js le temps de dessiner la première image avant le geste.
  await page.waitForTimeout(1000)
  const box = (await canvas.boundingBox())!
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await page.mouse.move(cx - 90, cy - 70)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(cx - 90 + (180 * i) / 10, cy - 70)
  await page.mouse.up()
  await expect(page.getByText(/Coups : 1/)).toBeVisible()
})

test('taquin : une tuile adjacente à la case vide se déplace', async ({ page }) => {
  await page.goto('/jeux/taquin')
  await page.getByRole('radio', { name: '5×5' }).click()
  await page.getByRole('button', { name: 'Commencer' }).click()
  const tiles = page.getByRole('button', { name: /^Tuile \d+$/ })
  await expect(tiles).toHaveCount(24)
  const before = await tiles.allInnerTexts()
  for (let i = 0; i < 24; i++) {
    await tiles.nth(i).click()
  }
  expect(await tiles.allInnerTexts()).not.toEqual(before)
})

test('2048 : les flèches du clavier déplacent les tuiles', async ({ page }) => {
  await page.goto('/jeux/2048')
  const cells = page.locator('div.grid.grid-cols-4 > div')
  const before = JSON.stringify(await cells.allInnerTexts())
  let changed = false
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    await page.keyboard.press(key)
    if (JSON.stringify(await cells.allInnerTexts()) !== before) {
      changed = true
      break
    }
  }
  expect(changed).toBe(true)
})

test('anagramme : passer révèle le bon mot', async ({ page }) => {
  await page.goto('/jeux/anagramme')
  await page.getByRole('button', { name: 'Passer' }).click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Le mot était')
  const word = (await status.innerText()).split(':')[1].trim().toLowerCase()
  const shown = await page.getByRole('button', { name: /Retirer la lettre/ }).allInnerTexts()
  expect(shown.join('').toLowerCase()).toBe(word)
})

test('pong : la partie démarre et la raquette répond au doigt', async ({ page }) => {
  await page.goto('/jeux/pong')
  await page.getByRole('button', { name: 'Jouer' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  const box = (await page.locator('canvas').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.9)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.9, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(800)
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('clicker : cliquer rapporte des pièces', async ({ page }) => {
  await page.goto('/jeux/clicker')
  const button = page.getByRole('button', { name: 'Cliquer' })
  for (let i = 0; i < 5; i++) await button.click()
  await expect(page.locator('p.text-4xl')).toHaveText('5')
})

test('vitesse de clic : le résultat s’affiche après la durée', async ({ page }) => {
  await page.goto('/jeux/vitesse-clic')
  const zone = page.getByRole('button', { name: 'Zone de clic' })
  await zone.click()
  for (let i = 0; i < 8; i++) await zone.click({ delay: 10 })
  await expect(page.getByText('clics par seconde')).toBeVisible({ timeout: 10_000 })
})

test('cyber-ferme : le processeur produit des tokens et les onglets répondent', async ({ page }) => {
  await page.goto('/jeux/cyber-ferme')
  const cpu = page.getByTestId('cpu')
  for (let i = 0; i < 10; i++) await cpu.click({ delay: 20 })
  await expect(page.getByTestId('tokens')).not.toHaveText('0')
  await page.getByRole('tab', { name: 'Algos' }).click()
  await expect(page.getByText('Clavier mécanique')).toBeVisible()
  await page.getByRole('tab', { name: 'Prestige' }).click()
  await expect(page.getByText('Mémoire cache persistante')).toBeVisible()
})

test('concours : le bouton Participer ouvre le jeu', async ({ page }) => {
  await page.goto('/concours')
  await expect(page.getByText('Un seul compte par personne')).toBeVisible()
  await page.getByRole('link', { name: 'Participer' }).click()
  await expect(page).toHaveURL(/\/jeux\/vitesse-clic$/)
})

test('pass : les achats restent désactivés tant que le paiement n’est pas activé', async ({ page }) => {
  await page.goto('/pass')
  await expect(page.getByText('Les paiements ne sont pas encore activés')).toBeVisible()
  const buttons = page.getByRole('button', { name: 'Bientôt disponible' })
  await expect(buttons).toHaveCount(4)
  for (let i = 0; i < 4; i++) await expect(buttons.nth(i)).toBeDisabled()
})

test('PWA : le manifeste et le service worker sont présents', async ({ page, request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  expect(await manifest.text()).toContain('Hub Casse-tête')
  await page.goto('/')
  const registered = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false
    for (let i = 0; i < 40; i++) {
      if (await navigator.serviceWorker.getRegistration()) return true
      await new Promise((r) => setTimeout(r, 250))
    }
    return false
  })
  expect(registered).toBe(true)
})
