import { readFileSync } from 'node:fs'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { Book3D } from '@/components/books/book-3d'

describe('Book3D', () => {
  test('renders a Mamluk finial, corner spandrels, and grain overlay on typeset covers', () => {
    const html = renderToStaticMarkup(
      <Book3D title="خلاصة قصة فلسطين" author="محمد إلهامي" tone="sandstone" />,
    )

    const ornament = html.match(/<svg[^>]*data-slot="book-3d-ornament"[^>]*>[\s\S]*?<\/svg>/)?.[0]
    expect(ornament).toBeDefined()
    expect(ornament).toContain('viewBox="0 0 120 44"')
    expect(ornament).toContain('aria-hidden="true"')
    expect(ornament).toContain('focusable="false"')
    expect(ornament).toContain('<path')
    expect(ornament).not.toContain('<rect')
    expect(ornament).not.toContain('<circle')

    for (const corner of ['tl', 'tr', 'br', 'bl']) {
      expect(html).toMatch(
        new RegExp(
          `<svg[^>]*data-slot="book-3d-corner"[^>]*data-corner="${corner}"[^>]*aria-hidden="true"`,
        ),
      )
    }
    expect(html.match(/data-slot="book-3d-corner"/g) ?? []).toHaveLength(4)
    expect(html).toMatch(/<span[^>]*data-slot="book-3d-grain"[^>]*aria-hidden="true"/)

    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)
  })

  test('omits grain overlay and typeset art when rendering a cover image', () => {
    const html = renderToStaticMarkup(
      <Book3D title="كتاب مصور" image={{ src: '/cover.jpg', alt: '' }} tone="lapis" />,
    )

    expect(html).toContain('data-slot="book-3d-image"')
    expect(html).not.toContain('data-slot="book-3d-grain"')
    expect(html).not.toContain('data-slot="book-3d-art"')
  })

  test('defines seamless fractal-noise grain and per-tone calibration in book-3d.css', () => {
    const css = readFileSync(new URL('./book-3d.css', import.meta.url), 'utf8')

    expect(css).toContain('--book-grain: url("data:image/svg+xml,')
    expect(css).toContain('feTurbulence')
    expect(css).toContain("[data-slot='book-3d-grain']")
    for (const tone of ['marble', 'rose', 'ochre']) {
      expect(css).toMatch(new RegExp(`\\[data-tone='${tone}'\\]\\s*\\{[\\s\\S]*?--grain-blend:`))
    }
  })
})
