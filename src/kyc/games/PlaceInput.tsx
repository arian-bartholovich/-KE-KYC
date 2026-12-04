import { useState } from 'react'
import type { GameProps } from '../types'

/** Ett ortnamn. Svaret sparas som fritext. */
export default function PlaceInput({ question, value, onChange }: GameProps) {
  const [text, setText] = useState(value?.freeText ?? '')
  return (
    <div className="@3xl:max-w-[560px]">
      <input
        value={text}
        onChange={(e) => {
          const t = e.target.value
          setText(t)
          onChange(t.trim().length >= 2 ? { questionId: question.id, answer: ['ort'], freeText: t.trim(), inputMethod: 'keyboard' } : null)
        }}
        placeholder={(question.settings.placeholder as string) ?? ''}
        aria-label={question.title}
        className="kyc-field h-16 w-full !rounded-full px-6 text-[20px] tracking-[-0.02em] @3xl:h-20 @3xl:text-[26px]"
      />
    </div>
  )
}
