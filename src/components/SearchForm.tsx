import { useRef, type FormEvent } from 'react'
import { MAX_QUERY_LENGTH } from '../api/tvmaze'

interface SearchFormProps {
  text: string
  onTextChange: (text: string) => void
  onSearch: (query: string) => void
  onClear: () => void
}

export function SearchForm({ text, onTextChange, onSearch, onClear }: SearchFormProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const query = text.trim()
    if (query !== '') onSearch(query)
  }

  return (
    <form role="search" onSubmit={onSubmit} className="mb-6 flex flex-wrap gap-2">
      <input
        ref={inputRef}
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        aria-label="Show name"
        placeholder="Show name"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        className="min-w-0 flex-1 basis-40 rounded-md bg-white px-3 py-2 text-slate-900 ring-1 ring-slate-500 placeholder:text-slate-500 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400"
      />
      <button
        type="submit"
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
      >
        Search
      </button>
      <button
        type="button"
        onClick={() => {
          onClear()
          inputRef.current?.focus()
        }}
        className="rounded-md bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-slate-500 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
      >
        Clear
      </button>
    </form>
  )
}
