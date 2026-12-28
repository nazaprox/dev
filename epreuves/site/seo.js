// Balises propres à chaque cours ou épreuve (titre, description, lien canonique, partage).
export function setPageMeta({ title, description, path }) {
  document.title = title
  const set = (selector, attr, value) => {
    const el = document.querySelector(selector)
    if (el) el.setAttribute(attr, value)
  }
  set('meta[name="description"]', 'content', description)
  set('meta[property="og:title"]', 'content', title)
  set('meta[property="og:description"]', 'content', description)
  const url = `https://pixam-site.pages.dev${path}`
  set('link[rel="canonical"]', 'href', url)
  set('meta[property="og:url"]', 'content', url)
}
