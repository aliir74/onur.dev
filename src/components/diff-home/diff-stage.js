'use client'

import { useEffect, useRef } from 'react'

import { startDiff } from './engine'

// million-ignore
export function DiffStage({ children, className }) {
  const root = useRef(null)

  useEffect(() => startDiff(root.current), [])

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  )
}
