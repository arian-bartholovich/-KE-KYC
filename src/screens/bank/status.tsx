import { AlertTriangle, Check, X } from 'lucide-react'
import type { FlagStatus } from '../../engine/flags'
import { statusTone } from './ui'

/** Vilken flagga som visar status för varje lagkrav i checklistan. */
export const requirementFlag: Record<string, string> = {
  'r-identity': 'identitet',
  'r-purpose': 'ursprung',
  'r-income': 'ursprung',
  'r-volume': 'ursprung',
  'r-pep': 'pep',
  'r-beneficial': 'huvudman',
  'r-business': 'kontanter',
  'r-crossborder': 'utland',
  'r-credit': 'kredit',
}

/** Liten ikon för statusorden: bock, varning eller kryss. Alltid samma färg som ordet. */
export function StatusIcon({ status }: { status: FlagStatus }) {
  return (
    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full bk-tone-${statusTone[status]}`} role="img" aria-label={status}>
      {status === 'Klar' ? <Check size={14} strokeWidth={2.75} /> : status === 'Att utreda' ? <AlertTriangle size={13} strokeWidth={2.5} /> : <X size={14} strokeWidth={2.75} />}
    </span>
  )
}
