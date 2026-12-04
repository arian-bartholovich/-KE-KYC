import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { pressable } from '../styles/motion'

/** "Tillbaka till Välj vy" – finns i både kundvyn och bankvyn. */
export default function BackToStart({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  return (
    <motion.button
      type="button"
      {...pressable}
      onClick={() => navigate('/')}
      className={`glass-pill inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted hover:text-text ${className}`}
    >
      <ArrowLeft size={16} strokeWidth={1.5} />
      Tillbaka till Välj vy
    </motion.button>
  )
}
