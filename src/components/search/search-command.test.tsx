import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { HighlightText, Snippet } from '@/components/search/search-command'
import { content } from '@/content'

describe('SearchCommand', () => {
  test('highlights diacriticized Arabic words inside mark tags without splitting combining marks', () => {
    const sample = 'نحن نرى الواقع يُزوَّر أمام أعيننا وكان عليٌّ حاضرًا'
    const words = ['يزور', 'علي']

    const highlighted = renderToStaticMarkup(<HighlightText text={sample} words={words} />)
    expect(highlighted).toContain('>يُزوَّر</mark>')
    expect(highlighted).toContain('>عليٌّ</mark>')

    const snippet = renderToStaticMarkup(<Snippet text={sample} words={words} />)
    expect(snippet).toContain('>يُزوَّر</mark>')
    expect(snippet).toContain('>عليٌّ</mark>')
  })

  test('uses one videos tab label and contains no dot dividers', () => {
    expect(content.search.videos).toBeTruthy()
    expect(content.search.noVideos).toBeTruthy()
    for (const value of Object.values(content.search)) {
      expect(value).not.toMatch(/[·•∙⋅]/)
    }
  })
})
