'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import clsx from 'clsx'
import { Input } from '@/shared/ui'

export type AbnResult = {
  Abn: string
  Name: string
  Gst: string
}

const ABN_GUID = process.env.ABN_GUID || "620c981f-8dcf-4438-a520-d61431163b55"

export function AbnLookup({
  value,
  label,
  onChange,
  onSelect,
  disabled = false
}: {
  value: string
  label?: string
  onChange: (v: string) => void
  onSelect: (r: AbnResult) => void
  disabled: boolean
}) {
  const [results, setResults] = useState<AbnResult[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const wrapperRef = useRef<HTMLDivElement>(null)

  /* ---------------- Outside click close ---------------- */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  /* ---------------- ABN Search ---------------- */
  useEffect(() => {
    if (!value || value.length < 2) {
      setResults([])
      setOpen(false)
      return
    }

    const t = setTimeout(async () => {
      try {
        setLoading(true)

        const clean = value.replace(/\s/g, '')
        const isNumeric = /^\d+$/.test(clean)

        const url = isNumeric
          ? 'https://abr.business.gov.au/json/ABNLookup.aspx'
          : 'https://abr.business.gov.au/json/MatchingNames.aspx'

        const params = isNumeric
          ? { abn: clean, guid: ABN_GUID }
          : { name: value, guid: ABN_GUID }

        const searchParams = new URLSearchParams(
          Object.entries(params).filter(([, v]) => v != null) as [string, string][]
        )
        console.log(process.env.ABN_GUID)
        const res = await fetch(`${url}?${searchParams.toString()}`)
        const text = await res.text()

        const json = JSON.parse(text.replace(/^callback\(|\)$/g, ''))
        setResults(json.Names ?? [])
        setOpen(true)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => clearTimeout(t)
  }, [value])

  /* ---------------- Keyboard ---------------- */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || !results.length) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => (i + 1) % results.length)
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => (i - 1 + results.length) % results.length)
    }
    if (e.key === 'Enter' && activeIndex >= 0) {
      const r = results[activeIndex]
      onSelect(r)
      setOpen(false)
    }
  }

  return (
    <div ref={wrapperRef} className="relative space-y-1">
      {label && <label className="text-sm font-medium">{label}</label>}

      <div className="relative">
        <Input
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type ABN, ACN or business name"
          disabled={disabled}
        />

        {loading && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
        )}
      </div>

      {open && results.length > 0 && (
        <div className="absolute z-20 w-full bg-white border rounded shadow">
          {results.map((r, i) => (
            <div
              key={r.Abn}
              className={clsx(
                'px-3 py-2 cursor-pointer',
                i === activeIndex ? 'bg-slate-100' : 'hover:bg-slate-50',
              )}
              onClick={() => {
                onSelect(r)
                setOpen(false)
              }}
            >
              <div className="font-medium">{r.Name}</div>
              <div className="text-xs">ABN: {r.Abn}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
