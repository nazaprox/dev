import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import HomePage from '../src/pages/HomePage'

describe('HomePage', () => {
  it('affiche le titre principal et un lien vers les jeux', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: /des casse-têtes/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /voir les jeux/i })).toHaveAttribute('href', '/jeux')
  })

  it('propose les jeux disponibles', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /taquin 4x4/i })).toHaveAttribute('href', '/jeux/taquin')
  })
})
