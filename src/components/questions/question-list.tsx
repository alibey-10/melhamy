import { linkOptions } from '@tanstack/react-router'

import { WriteUpItem } from '@/components/questions/write-up-item'
import { content } from '@/content'
import { fill } from '@/lib/format'
import { AXES, axisAnchor, axisOf } from '@/lib/question-axes'
import { QUESTIONS } from '@/lib/podcast-questions'

const t = content.questions

/** The written-up questions, one section per axis, each linking to its own page. */
export function QuestionList() {
  return (
    <div className="flex flex-col gap-14">
      {AXES.map((axis) => {
        const questions = QUESTIONS.filter((q) => axisOf(q.number) === axis.number)
        if (!questions.length) return null
        const id = axisAnchor(axis.number)
        return (
          <section
            key={axis.number}
            id={id}
            data-axis={axis.number}
            aria-labelledby={`${id}-title`}
            className="scroll-mt-48 lg:scroll-mt-36"
          >
            <h2 id={`${id}-title`} className="mb-2 text-2xl font-semibold text-primary sm:text-3xl">
              {axis.name}
            </h2>
            <ol className="divide-y divide-border border-y border-border">
              {questions.map((q) => (
                <WriteUpItem
                  key={q.number}
                  link={linkOptions({
                    to: '/questions/$number',
                    params: { number: String(q.number) },
                  })}
                  label={fill(t.questionLabel, { number: q.number })}
                  cta={t.readAnswer}
                  {...q}
                />
              ))}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
