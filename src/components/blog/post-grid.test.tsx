import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { PostGrid } from '@/components/blog/post-grid'
import { content } from '@/content'
import { formatDateParts } from '@/lib/format'
import type { PostSummary } from '@/sanity/posts'

function makePost(index: number, overrides: Partial<PostSummary> = {}): PostSummary {
  return {
    _id: `post-${index}`,
    title: `عنوان المقال ${index}`,
    slug: `post-${index}`,
    publishedAt: `2026-11-0${index}T12:00:00.000Z`,
    excerpt: `مقتطف المقال رقم ${index} في التاريخ والحضارة الإسلامية.`,
    categories: ['ساحات الفكر', 'قضايا تاريخية'],
    ...overrides,
  }
}

async function renderGrid(posts: PostSummary[], headingLevel?: 'h2' | 'h3') {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <PostGrid posts={posts} headingLevel={headingLevel} />,
  })
  const blogSlugRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/blog/$slug',
    component: () => <p>post</p>,
  })
  const routeTree = rootRoute.addChildren([indexRoute, blogSlugRoute])
  const history = createMemoryHistory({ initialEntries: ['/'] })
  const router = createRouter({
    routeTree,
    history,
    isServer: true,
  })

  await router.load()
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

describe('PostGrid', () => {
  test('renders the empty state without a list when there are no posts', async () => {
    const html = await renderGrid([])

    expect(html).toContain(content.blog.empty)
    expect(html).not.toContain('<ol')
  })

  test('renders a single post unboxed on mobile with the Ablaq plaque on desktop', async () => {
    const post = makePost(1)
    const { day, monthYear } = formatDateParts(post.publishedAt)
    const html = await renderGrid([post])

    const items = html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? []
    // Count top-level items by checking opening <li> tags that carry the grid key classes.
    expect(html).toContain('md:col-span-2')
    expect(html).not.toContain('pb-7')
    expect(html).not.toContain('md:mb-8')
    expect(items.length).toBeGreaterThanOrEqual(1)

    const articleTag = html.match(/<article\b[^>]*>/)?.[0] ?? ''
    expect(articleTag).toContain('md:bg-card')
    expect(articleTag).toContain('md:border-border/90')
    expect(articleTag).toContain('md:rounded-3xl')
    expect(articleTag).toContain('md:p-2.5')
    expect(articleTag).toContain('md:shadow-card-depth')
    expect(articleTag).toContain('md:hover:shadow-card-depth-hover')
    expect(articleTag).not.toMatch(/(?:^|\s|")bg-card(?:\s|"|$)/)
    expect(articleTag).not.toMatch(/(?:^|\s|")rounded-(?:xl|2xl|3xl)(?:\s|"|$)/)
    expect(articleTag).not.toMatch(/(?:^|\s|")p-2\.5(?:\s|"|$)/)
    expect(articleTag).not.toMatch(/(?:^|\s|")shadow-card-depth(?:\s|"|$)/)

    const plaqueTag = html.match(/<div\b[^>]*data-slot="featured-plaque"[^>]*>/)?.[0] ?? ''
    expect(plaqueTag).toContain('hidden')
    expect(plaqueTag).toContain('md:flex')
    expect(plaqueTag).toContain('rounded-lg')
    expect(html).toContain('data-slot="featured-plaque-frame"')
    expect(html).toContain(content.blog.latestArticle)
    expect(html).toContain(`>${day}</span>`)
    expect(html).toContain(monthYear)
    expect(html).toContain('md:after:inset-0')
    expect(html).not.toContain('shadow-btn-outline')
    expect(html).not.toContain('<button')
  })

  test('renders 7 posts as a normal list on mobile and a lead frontispiece + 2-col grid on desktop', async () => {
    const posts = Array.from({ length: 7 }, (_, i) => makePost(i + 1))
    const html = await renderGrid(posts, 'h3')

    expect(html.match(/<ol\b/g) ?? []).toHaveLength(1)
    expect(html.match(/<article\b/g) ?? []).toHaveLength(7)
    expect(html.match(/<h3\b/g) ?? []).toHaveLength(7)
    expect(html).not.toContain('<h2')

    const parts = html.split(/<article\b/)
    const leadLi = parts[0]
    expect(leadLi).toContain('pb-7')
    expect(leadLi).toContain('md:col-span-2')
    expect(leadLi).toContain('md:mb-8')
    expect(leadLi).toContain('md:pb-0')

    const leadArticle = parts[1]
    expect(leadArticle).toContain('md:after:inset-0')
    expect(leadArticle).toMatch(/<p class="[^"]*\bmd:hidden\b/)
    expect(leadArticle).toMatch(/<ul class="[^"]*\bhidden\b[^"]*\bmd:flex\b/)
    expect(leadArticle).toContain('line-clamp-3')
    expect(leadArticle).toContain('md:line-clamp-none')

    // Secondary items: item 1 and item 2 have border-t on mobile and md:border-t-0 on desktop.
    expect(parts[1]).toContain('border-t border-border py-7 md:border-t-0 md:pt-0')
    expect(parts[2]).toContain('border-t border-border py-7 md:border-t-0 md:pt-0')

    for (let i = 3; i <= 6; i++) {
      expect(parts[i]).toContain('border-t border-border py-7')
      expect(parts[i]).not.toContain('md:border-t-0')
    }

    for (let i = 1; i < posts.length; i++) {
      expect(parts[i + 1]).toContain(`href="/blog/${posts[i].slug}"`)
      expect(parts[i + 1]).toContain('line-clamp-3')
    }
  })

  test('renders a lead post without excerpt or categories while keeping the plaque and title link', async () => {
    const post = makePost(1, { excerpt: undefined, categories: undefined })
    const html = await renderGrid([post])

    expect(html).toContain('data-slot="featured-plaque"')
    expect(html).toContain(`href="/blog/${post.slug}"`)
    expect(html).not.toContain('<ul')
    expect(html).not.toContain('line-clamp-3')
  })

  test('follows DESIGN.md rules (no dot dividers, no side accent borders)', async () => {
    const posts = Array.from({ length: 7 }, (_, i) => makePost(i + 1))
    const html = await renderGrid(posts, 'h3')

    expect(content.blog.latestArticle).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)
  })
})
