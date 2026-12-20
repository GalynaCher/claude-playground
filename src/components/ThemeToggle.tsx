import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

export function ThemeToggle() {
  // The script in index.html has already applied the saved theme.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'

  useEffect(() => {
    // Back and Forward can restore a page from the browser cache without running the script in
    // index.html, so a theme chosen on another page has to be applied here.
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      try {
        const savedTheme: Theme = localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
        document.documentElement.dataset.theme = savedTheme
        setTheme(savedTheme)
      } catch {
        // Storage is blocked: keep the current theme.
      }
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  function toggle() {
    document.documentElement.dataset.theme = nextTheme
    setTheme(nextTheme)
    try {
      // index.html reads the same key.
      localStorage.setItem('theme', nextTheme)
    } catch {
      // Storage is blocked: the theme still changes, but only until the page reloads.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${nextTheme} theme`}
      className="rounded-md bg-white p-2 text-slate-900 ring-1 ring-slate-500 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
    >
      {/* The sun takes the text color: dark in the light theme, light in the dark theme. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="4" fill="currentColor" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    </button>
  )
}
