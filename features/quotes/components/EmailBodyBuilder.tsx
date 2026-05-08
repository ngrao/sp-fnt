"use client"
import React, { forwardRef, useImperativeHandle, useRef } from 'react'
import dynamic from 'next/dynamic'
import 'react-quill-new/dist/quill.snow.css'
import { MailOpen } from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false }) as any

export interface EmailBodyBuilderHandle {
  insertProperty: (prop: string) => void
}

const normalizeHtml = (html: string) =>
  html.replace(/\{\{[^}]*\}\}/g, m => m.replace(/&nbsp;/g, ' ').replace(/\u00a0/g, ' '))

export const EmailBodyBuilder = forwardRef<
  EmailBodyBuilderHandle,
  { value: string; onChange: (v: string) => void; onFocus?: () => void }
>(function EmailBodyBuilder({ value, onChange, onFocus }, ref) {
  const quillRef = useRef<any>(null)

  const insertProperty = (prop: string) => {
    const editor = quillRef.current?.getEditor()
    if (editor) {
      const range = editor.getSelection(true)
      const index = range ? range.index : editor.getLength()
      editor.insertText(index, prop, 'user')
      onChange(normalizeHtml(editor.root.innerHTML))
      return
    }
    onChange(value + prop)
  }

  useImperativeHandle(ref, () => ({ insertProperty }))

  return (
    <div className="bg-gray-100">
      <div className="p-8">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-8">
          <div className="flex items-center gap-2 mb-4">
            <MailOpen className="w-4 h-4 text-blue-500" />
            <span className="text-sm font-semibold text-gray-700">Email Body</span>
          </div>
          <div
            className="border border-gray-200 rounded-lg overflow-hidden"
            onClick={onFocus}
          >
            <ReactQuill
              ref={quillRef}
              theme="snow"
              value={value}
              onChange={onChange}
              onFocus={onFocus}
              modules={{
                toolbar: [
                  ['bold', 'italic', 'underline'],
                  [{ list: 'ordered' }, { list: 'bullet' }],
                  ['link', 'clean'],
                ],
              }}
              formats={['bold', 'italic', 'underline', 'list', 'link']}
              style={{ minHeight: 220 }}
            />
          </div>
        </div>
      </div>
    </div>
  )
})
