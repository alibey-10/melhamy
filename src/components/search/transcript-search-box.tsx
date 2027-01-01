import { useEffect, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, SearchIcon } from '@hugeicons/core-free-icons'

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { MAX_TRANSCRIPT_QUERY_LENGTH } from '@/lib/transcript-search'

const DEBOUNCE_MS = 250

export function TranscriptSearchBox({
  query,
  onSearch,
  onPrefetch,
  action,
  placeholder,
  label,
  clearLabel,
}: {
  query: string
  onSearch: (query: string) => void
  onPrefetch?: () => void
  action?: string
  placeholder: string
  label: string
  clearLabel: string
}) {
  const [value, setValue] = useState(query)
  // Tracks the last query emitted so URL catch-up does not clobber active typing.
  const requested = useRef(query)

  useEffect(() => {
    if (query !== requested.current) {
      requested.current = query
      setValue(query)
    }
  }, [query])

  function search(next: string) {
    const trimmed = next.trim()
    if (trimmed === requested.current) return
    requested.current = trimmed
    onSearch(trimmed)
  }

  useEffect(() => {
    const timer = setTimeout(() => search(value), DEBOUNCE_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <form
      role="search"
      action={action}
      method="get"
      onSubmit={(event) => {
        event.preventDefault()
        search(value)
      }}
    >
      <InputGroup size="lg">
        <InputGroupAddon>
          <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
        </InputGroupAddon>
        <InputGroupInput
          // Plain text rather than `search`, so browsers don't add a second clear button.
          type="text"
          inputMode="search"
          enterKeyHint="search"
          name="q"
          value={value}
          onFocus={onPrefetch}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && value) {
              event.preventDefault()
              setValue('')
              search('')
            }
          }}
          placeholder={placeholder}
          aria-label={label}
          maxLength={MAX_TRANSCRIPT_QUERY_LENGTH}
          autoComplete="off"
        />
        {value ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={clearLabel}
              onClick={(event) => {
                setValue('')
                search('')
                event.currentTarget.closest('form')?.querySelector('input')?.focus()
              }}
            >
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    </form>
  )
}
