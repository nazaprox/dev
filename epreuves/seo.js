// Sitemap généré à partir du contenu publié : accueil, cours, épreuves de la banque et entraînements.

const escape = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function sitemapXml(env) {
  const site = String(env.PUBLIC_ORIGIN ?? 'https://pixam-site.pages.dev').replace(/\/$/, '')
  const [cours, depots, epreuves] = await Promise.all([
    env.DB.prepare('SELECT id FROM cours WHERE publie = 1').all(),
    env.DB.prepare("SELECT id FROM depots WHERE statut = 'approuve'").all(),
    env.DB.prepare('SELECT slug FROM epreuves WHERE publiee = 1').all(),
  ])
  const urls = [
    { loc: `${site}/`, priority: '1.0', freq: 'weekly' },
    { loc: `${site}/cours.html`, priority: '0.9', freq: 'weekly' },
    { loc: `${site}/banque.html`, priority: '0.8', freq: 'daily' },
    ...cours.results.map((c) => ({ loc: `${site}/cours.html?id=${encodeURIComponent(c.id)}`, priority: '0.7', freq: 'monthly' })),
    ...depots.results.map((d) => ({ loc: `${site}/depot.html?id=${encodeURIComponent(d.id)}`, priority: '0.6', freq: 'monthly' })),
    ...epreuves.results.map((e) => ({ loc: `${site}/epreuve.html?slug=${encodeURIComponent(e.slug)}`, priority: '0.7', freq: 'monthly' })),
  ]
  const body = urls
    .map((u) => `  <url><loc>${escape(u.loc)}</loc><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } })
}
