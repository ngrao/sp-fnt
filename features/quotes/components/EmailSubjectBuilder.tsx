"use client"
import React, { forwardRef, useImperativeHandle, useRef } from 'react'
import { Mail } from 'lucide-react'

export interface EmailSubjectBuilderHandle {
  insertProperty: (prop: string) => void
}

export const EmailSubjectBuilder = forwardRef<
  EmailSubjectBuilderHandle,
  { value: string; onChange: (v: string) => void; onFocus?: () => void }
>(function EmailSubjectBuilder({ value, onChange, onFocus }, ref) {
  const inputRef = useRef<HTMLInputElement>(null)

  const insertProperty = (prop: string) => {
    const el = inputRef.current
    if (!el) { onChange(value + prop); return }
    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? start
    const next = value.slice(0, start) + prop + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + prop.length, start + prop.length)
    })
  }

  useImperativeHandle(ref, () => ({ insertProperty }))

  return (
    <div className="border-b border-gray-200 bg-gray-100">
      <div className="p-8">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-8">
          <div className="flex items-center gap-2 mb-4">
            <Mail className="w-4 h-4 text-blue-500" />
            <span className="text-sm font-semibold text-gray-700">Email Subject</span>
          </div>
          <input
            ref={inputRef}
            value={value}
            onChange={e => onChange(e.target.value)}
            onFocus={onFocus}
            placeholder="Enter email subject line… e.g. Quote for {{Service}} at {{Address}}"
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
          />
        </div>
      </div>
    </div>
  )
})
