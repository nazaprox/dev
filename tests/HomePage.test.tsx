import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import HomePage from '../src/pages/HomePage'

describe('HomePage', () => {
  it('affiche le titre et un lien vers les jeux', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: /casse-têtes gratuits/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /voir les jeux/i })).toHaveAttribute('href', '/jeux')
  })
})
