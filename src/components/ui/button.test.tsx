import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { Button, buttonVariants } from '@/components/ui/button'

describe('buttonVariants', () => {
  test('gives default (primary) buttons Float-inspired shadow depth and hover lift', () => {
    const classes = buttonVariants()

    expect(classes).toContain('rounded-lg')
    expect(classes).toContain('border-0')
    expect(classes).toContain('shadow-btn-primary')
    expect(classes).toContain('hover:shadow-btn-primary-hover')
    expect(classes).toContain('active:shadow-btn-primary-active')
    expect(classes).toContain('hover:not-aria-[haspopup]:-translate-y-0.5')
  })

  test('gives outline, secondary, and destructive buttons subtle Oat-inspired depth', () => {
    for (const variant of ['outline', 'secondary', 'destructive'] as const) {
      const classes = buttonVariants({ variant })

      expect(classes).toContain('shadow-btn-outline')
      expect(classes).toContain('hover:shadow-btn-outline-hover')
      expect(classes).toContain('active:shadow-btn-outline-active')
      expect(classes).toContain('hover:not-aria-[haspopup]:-translate-y-0.5')
    }
  })

  test('renders links via Button render prop with button slot and variant styles', () => {
    const html = renderToStaticMarkup(
      <Button variant="outline" nativeButton={false} render={<a href="/example" />}>
        Link
      </Button>,
    )

    expect(html).toMatch(/<a[^>]*href="\/example"[^>]*data-slot="button"[^>]*>Link<\/a>/)
    expect(html).toContain('shadow-btn-outline')
  })

  test('keeps ghost and link buttons flat without shadow depth or hover lift', () => {
    for (const variant of ['ghost', 'link'] as const) {
      const classes = buttonVariants({ variant })

      expect(classes).not.toContain('shadow-btn-')
      expect(classes).not.toContain('-translate-y-')
    }
  })
})
