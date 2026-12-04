import { motion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { spring } from '../styles/motion'

type Theme = 'dark' | 'light'

function readTheme(): Theme {
  try {
    return localStorage.getItem('ake-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/** Segmenterad kontroll i iOS-stil för mörkt/ljust tema. Mörkt är standard. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('ake-theme', theme)
    } catch {
      /* privat läge – gör inget */
    }
  }, [theme])

  const options: Array<{ id: Theme; icon: typeof Sun; label: string }> = [
    { id: 'dark', icon: Moon, label: 'Mörkt tema' },
    { id: 'light', icon: Sun, label: 'Ljust tema' },
  ]

  return (
    <div className="glass-pill inline-flex gap-0.5 p-1">
      {options.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={theme === id}
          onClick={() => setTheme(id)}
          className="relative grid h-8 w-8 place-items-center rounded-full"
        >
          {theme === id && (
            <motion.span layoutId="theme-seg" transition={spring} className="absolute inset-0 rounded-full bg-white/20" />
          )}
          <Icon size={15} strokeWidth={1.5} className="relative" />
        </button>
      ))}
    </div>
  )
}
