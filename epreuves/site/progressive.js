// Affichage progressif : la structure de la page apparaît tout de suite, puis les éléments arrivent par lots.
// Évite qu'une longue liste bloque l'écran et donne une impression de lenteur.

export function showSkeleton(container, count = 6) {
  container.innerHTML = ''
  container.setAttribute('aria-busy', 'true')
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div')
    el.className = 'exam-card skeleton'
    el.setAttribute('aria-hidden', 'true')
    container.append(el)
  }
}

// Ajoute les éléments par lots, à chaque image affichée. Le navigateur reste réactif entre deux lots.
export function renderProgressive(container, items, renderItem, batch = 12) {
  container.innerHTML = ''
  let index = 0
  const step = () => {
    const end = Math.min(index + batch, items.length)
    const fragment = document.createDocumentFragment()
    for (; index < end; index++) fragment.append(renderItem(items[index]))
    container.append(fragment)
    if (index < items.length) requestAnimationFrame(step)
    else container.setAttribute('aria-busy', 'false')
  }
  if (items.length) requestAnimationFrame(step)
  else container.setAttribute('aria-busy', 'false')
}
