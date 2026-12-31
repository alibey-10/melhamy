import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  notFound,
} from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'

import { NotFound } from '@/components/layout/not-found'
import { content } from '@/content'
import { getRouter } from '@/router'
import { Route as RootRoute } from '@/routes/__root'

vi.mock('@/routeTree.gen', async () => {
  const { createRootRoute: createMockRootRoute } = await import('@tanstack/react-router')
  return { routeTree: createMockRootRoute() }
})

afterEach(() => {
  vi.restoreAllMocks()
})

function buildTestRouter(initialEntry: string) {
  const rootRoute = createRootRoute({
    notFoundComponent: NotFound,
  })
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <p>home</p>,
  })
  const blogSlugRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/blog/$slug',
    loader: () => {
      throw notFound()
    },
    component: () => <p>post</p>,
  })
  const routeTree = rootRoute.addChildren([indexRoute, blogSlugRoute])
  const history = createMemoryHistory({ initialEntries: [initialEntry] })

  return createRouter({
    routeTree,
    history,
    isServer: true,
    defaultNotFoundComponent: NotFound,
  })
}

describe('NotFound', () => {
  test('has non-empty copy with no dot dividers', () => {
    for (const value of Object.values(content.notFound)) {
      expect(value.trim().length).toBeGreaterThan(0)
      expect(value).not.toMatch(/[·•∙⋅]/)
    }
  })

  test('is configured on both the root route and the router instance', () => {
    expect(RootRoute.options.notFoundComponent).toBe(NotFound)
    expect(getRouter().options.defaultNotFoundComponent).toBe(NotFound)
  })

  test('renders the Islamic-history 404 view for an unmatched route without warnings', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const router = buildTestRouter('/missing-folio')

    await router.load()
    const html = renderToStaticMarkup(<RouterProvider router={router} />)

    expect(warnSpy).not.toHaveBeenCalled()
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/)
    expect(html).toContain(content.notFound.code)
    expect(html).toContain(content.notFound.title)
    expect(html).toContain(content.notFound.description)
    expect(html).toContain('data-slot="button"')
    expect(html).toContain('shadow-btn-primary')
    expect(html).toMatch(new RegExp(`href="/"[^>]*>.*${content.notFound.homeAction}.*</a>`))
    expect(html).not.toContain('<nav')
    expect(html).not.toMatch(/[·•∙⋅]/)
  })

  test('renders the NotFound view when a child route loader throws notFound()', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const router = buildTestRouter('/blog/missing')

    await router.load()
    const html = renderToStaticMarkup(<RouterProvider router={router} />)

    expect(warnSpy).not.toHaveBeenCalled()
    expect(html).toContain(content.notFound.title)
    expect(html).toContain(content.notFound.homeAction)
  })
})
