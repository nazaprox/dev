// Intègre les fichiers de site/ dans un module JavaScript, pour un déploiement sans dossier d'assets.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const site = join(root, 'site')
const files = {}

function walk(dir) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, name.name)
    if (name.isDirectory()) walk(full)
    else files['/' + relative(site, full).split('\\').join('/')] = readFileSync(full, 'utf8')
  }
}
walk(site)

mkdirSync(join(root, 'dist'), { recursive: true })
writeFileSync(join(root, 'dist', 'site-assets.js'), `export const STATIC_FILES = ${JSON.stringify(files)};\n`)
console.log(`Fichiers intégrés : ${Object.keys(files).join(', ')}`)
