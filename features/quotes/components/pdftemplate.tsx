"use client"
import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
import { uploadImages } from '@/shared/utils/upload'
import dynamic from 'next/dynamic'
import 'react-quill-new/dist/quill.snow.css'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false }) as any
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
  useDroppable,
  useDraggable,
  DragOverlay,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  GripVertical, X, Type, Image as ImageIcon, Minus,
  AlignLeft, Table2, User, Building2, FileText,
  ChevronRight, Plus,
  ClipboardList, Wrench, List, Package,
  Mail, MailOpen,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

type ComponentType =
  | 'heading' | 'paragraph' | 'image' | 'divider'
  | 'quote-summary' | 'services-list' | 'contact-card' | 'client-info'
  | 'problems-list' | 'solutions-list' | 'items-table' | 'extras-table'

interface TemplateComponent {
  id: string
  type: ComponentType
  props: {
    content?: string
    level?: 1 | 2 | 3
    imageUrl?: string
    align?: 'left' | 'center' | 'right'
  }
}

// ─── Placeholders ────────────────────────────────────────────────────────────

const PLACEHOLDERS: Record<string, string[]> = {
  Client:   ['{{Client Name}}', '{{Client Email}}', '{{Client Phone}}'],
  Property: ['{{Property Address}}', '{{Property Suburb}}', '{{Property State}}'],
  Quote:    ['{{Quote Number}}', '{{Quote Date}}', '{{Quote Expiry}}', '{{Subtotal}}', '{{Tax}}', '{{Total}}'],
  Company:  ['{{Company Name}}', '{{Company Phone}}', '{{Company Email}}', '{{Company ABN}}'],
  Job:      ['{{Job Type}}', '{{Job Description}}', '{{Scheduled Date}}'],
}

// ─── Palette items config ─────────────────────────────────────────────────────

const PALETTE_ITEMS = [
  {
    tab: 'basic',
    items: [
      { paletteId: 'palette-heading',   type: 'heading' as ComponentType,      label: 'Heading',        icon: <Type className="w-5 h-5" />,         defaultProps: { content: 'Your Heading', level: 1 as const, align: 'left' as const } },
      { paletteId: 'palette-paragraph', type: 'paragraph' as ComponentType,    label: 'Paragraph',      icon: <AlignLeft className="w-5 h-5" />,     defaultProps: { content: 'Add your text here. Use placeholders like {{Client Name}} to auto-fill from your database.', align: 'left' as const } },
      { paletteId: 'palette-image',     type: 'image' as ComponentType,        label: 'Image',          icon: <ImageIcon className="w-5 h-5" />,     defaultProps: { imageUrl: '', align: 'center' as const } },
      { paletteId: 'palette-divider',   type: 'divider' as ComponentType,      label: 'Divider',        icon: <Minus className="w-5 h-5" />,         defaultProps: {} },
    ],
  },
  {
    tab: 'sections',
    items: [
      { paletteId: 'palette-quote-summary',   type: 'quote-summary' as ComponentType,   label: 'Quote Summary',   icon: <FileText className="w-5 h-5" />,        defaultProps: {} },
      { paletteId: 'palette-services-list',  type: 'services-list' as ComponentType,   label: 'Services List',   icon: <Table2 className="w-5 h-5" />,          defaultProps: {} },
      { paletteId: 'palette-contact-card',   type: 'contact-card' as ComponentType,    label: 'Contact Card',    icon: <Building2 className="w-5 h-5" />,       defaultProps: {} },
      { paletteId: 'palette-client-info',    type: 'client-info' as ComponentType,     label: 'Client Info',     icon: <User className="w-5 h-5" />,            defaultProps: {} },
      { paletteId: 'palette-problems-list',  type: 'problems-list' as ComponentType,   label: 'Problems',        icon: <ClipboardList className="w-5 h-5" />,   defaultProps: {} },
      { paletteId: 'palette-solutions-list', type: 'solutions-list' as ComponentType,  label: 'Solutions',       icon: <Wrench className="w-5 h-5" />,          defaultProps: {} },
      { paletteId: 'palette-items-table',    type: 'items-table' as ComponentType,     label: 'Line Items',      icon: <List className="w-5 h-5" />,            defaultProps: {} },
      { paletteId: 'palette-extras-table',   type: 'extras-table' as ComponentType,    label: 'Extras',          icon: <Package className="w-5 h-5" />,         defaultProps: {} },
    ],
  },
]

// ─── Rendered preview of each component type ─────────────────────────────────

function renderPlaceholders(text: string) {
  const parts = text.split(/({{[^}]+}})/g)
  return parts.map((part, i) =>
    /^{{.*}}$/.test(part)
      ? <span key={i} className="inline-block bg-blue-100 text-blue-600 text-xs font-mono px-1.5 py-0.5 rounded mx-0.5">{part}</span>
      : part
  )
}

function ComponentPreview({ comp }: { comp: TemplateComponent }) {
  const align = comp.props.align ?? 'left'
  const textAlign = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'

  switch (comp.type) {
    case 'heading': {
      const Tag = `h${comp.props.level ?? 1}` as 'h1' | 'h2' | 'h3'
      const sizes = { 1: 'text-3xl font-bold', 2: 'text-2xl font-semibold', 3: 'text-xl font-medium' }
      return (
        <Tag className={`${sizes[comp.props.level ?? 1]} text-gray-900 ${textAlign}`}>
          {renderPlaceholders(comp.props.content ?? '')}
        </Tag>
      )
    }
    case 'paragraph':
      return (
        <div
          className={`text-gray-700 leading-relaxed text-sm ${textAlign} ql-editor !p-0 !min-h-0 !border-0 !outline-none`}
          dangerouslySetInnerHTML={{ __html: comp.props.content ?? '<p class="text-gray-400 italic">Paragraph text…</p>' }}
        />
      )
    case 'image':
      return (
        <div className={`flex ${align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'}`}>
          {comp.props.imageUrl
            ? <img src={comp.props.imageUrl} alt="Template" className="max-w-full max-h-48 rounded-lg border border-gray-200 object-contain" />
            : <div className="w-48 h-32 bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center gap-2">
                <ImageIcon className="w-8 h-8 text-gray-400" />
                <span className="text-xs text-gray-400">Add image URL in panel</span>
              </div>
          }
        </div>
      )
    case 'divider':
      return <hr className="border-gray-300" />
    case 'quote-summary':
      return (
        <div className="border border-gray-200 rounded-lg overflow-hidden text-sm">
          <div className="bg-gray-50 px-4 py-2 font-semibold text-gray-700 border-b border-gray-200">Quote Summary</div>
          <div className="p-4 space-y-2">
            {[['Subtotal', '{{Subtotal}}'], ['Tax (GST)', '{{Tax}}']].map(([label, val]) => (
              <div key={label} className="flex justify-between text-gray-600">
                <span>{label}</span>
                <span className="font-mono text-white bg-blue-50 px-1.5 rounded text-xs">{val}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-2 mt-2">
              <span>Total</span>
              <span className="font-mono text-white bg-blue-50 px-1.5 rounded text-xs">{'{{Total}}'}</span>
            </div>
          </div>
        </div>
      )
    case 'services-list':
      return (
        <div className="border border-gray-200 rounded-lg overflow-hidden text-sm">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                {['Service / Description', 'Qty', 'Unit Price', 'Total'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-blue-50/40">
                <td colSpan={4} className="px-3 py-1.5 text-[10px] text-blue-500 font-medium border-b border-blue-100">
                  ↻ Repeats for each line item from the quote
                </td>
              </tr>
              <tr className="opacity-50 border-b border-gray-100">
                <td className="px-3 py-2 text-[11px] text-gray-500 italic">name</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">qty</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">unitPrice</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">lineTotal</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    case 'contact-card':
      return (
        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 text-sm space-y-1">
          <div className="font-bold text-gray-900 text-base">{renderPlaceholders('{{Company Name}}')}</div>
          <div className="text-gray-600">{renderPlaceholders('{{Company Phone}} · {{Company Email}}')}</div>
          <div className="text-gray-500">{renderPlaceholders('{{Company ABN}}')}</div>
        </div>
      )
    case 'client-info':
      return (
        <div className="border border-gray-200 rounded-lg p-4 bg-blue-50 text-sm space-y-1">
          <div className="font-bold text-gray-900 text-base">{renderPlaceholders('{{Client Name}}')}</div>
          <div className="text-gray-600">{renderPlaceholders('{{Property Address}}, {{Property Suburb}} {{Property State}}')}</div>
          <div className="text-gray-500">{renderPlaceholders('{{Client Phone}} · {{Client Email}}')}</div>
        </div>
      )
    case 'problems-list':
      return (
        <div className="border border-orange-200 rounded-lg overflow-hidden text-sm">
          <div className="bg-orange-50 px-4 py-2 font-semibold text-orange-700 border-b border-orange-200 flex items-center gap-2">
            <ClipboardList className="w-4 h-4" /> Problems
          </div>
          <div className="px-3 py-1.5 bg-orange-50/50 border-b border-orange-100 flex items-center gap-1.5 text-[10px] text-orange-500 font-medium">
            ↻ Repeats for each problem from the quote
          </div>
          <div className="p-3 space-y-1.5 opacity-60">
            <div className="font-medium text-gray-800 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 text-xs flex items-center justify-center font-bold shrink-0">n</span>
              <span className="text-xs text-gray-500 italic">Problem name</span>
            </div>
            <div className="text-gray-400 text-xs pl-7 italic">Problem description</div>
            <div className="flex gap-1.5 pl-7">
              <div className="w-8 h-8 bg-gray-100 border border-dashed border-gray-300 rounded flex items-center justify-center">
                <ImageIcon className="w-3 h-3 text-gray-300" />
              </div>
              <span className="text-[10px] text-gray-400 self-center">photos (if any)</span>
            </div>
          </div>
        </div>
      )
    case 'solutions-list':
      return (
        <div className="border border-green-200 rounded-lg overflow-hidden text-sm">
          <div className="bg-green-50 px-4 py-2 font-semibold text-green-700 border-b border-green-200 flex items-center gap-2">
            <Wrench className="w-4 h-4" /> Solutions
          </div>
          <div className="px-3 py-1.5 bg-green-50/50 border-b border-green-100 flex items-center gap-1.5 text-[10px] text-green-600 font-medium">
            ↻ Repeats for each solution from the quote
          </div>
          <div className="p-3 space-y-1 opacity-60">
            <div className="font-medium text-gray-800 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 text-green-600 text-xs flex items-center justify-center font-bold shrink-0">n</span>
              <span className="text-xs text-gray-500 italic">Solution name</span>
            </div>
            <div className="text-xs text-gray-500 pl-7">
              <span className="font-medium text-gray-400">Method: </span>
              <span className="italic text-gray-400">method description</span>
            </div>
            <div className="text-xs text-gray-400 pl-7 italic">Additional details</div>
          </div>
        </div>
      )
    case 'items-table':
      return (
        <div className="border border-gray-200 rounded-lg overflow-hidden text-sm">
          <div className="bg-gray-50 px-4 py-2 font-semibold text-gray-700 border-b border-gray-200 flex items-center gap-2">
            <List className="w-4 h-4" /> Line Items
          </div>
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                {['Name', 'Description', 'Unit Price', 'Hours', 'Cost'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-blue-50/30">
                <td colSpan={5} className="px-3 py-1.5 text-[10px] text-blue-500 font-medium border-b border-blue-100">
                  ↻ Repeats for each line item from the quote
                </td>
              </tr>
              <tr className="opacity-50">
                <td className="px-3 py-2 text-[11px] text-gray-500 italic">name</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">description</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">unitPrice</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">hours</td>
                <td className="px-3 py-2 text-[11px] text-gray-700 italic font-semibold">cost</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    case 'extras-table':
      return (
        <div className="border border-purple-200 rounded-lg overflow-hidden text-sm">
          <div className="bg-purple-50 px-4 py-2 font-semibold text-purple-700 border-b border-purple-200 flex items-center gap-2">
            <Package className="w-4 h-4" /> Extras
          </div>
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                {['Extra Item', 'Quantity'].map(h => (
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-purple-50/30">
                <td colSpan={2} className="px-3 py-1.5 text-[10px] text-purple-500 font-medium border-b border-purple-100">
                  ↻ Repeats for each extra from the quote
                </td>
              </tr>
              <tr className="opacity-50">
                <td className="px-3 py-2 text-[11px] text-gray-500 italic">name</td>
                <td className="px-3 py-2 text-[11px] text-gray-400 italic">quantity</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    default:
      return null
  }
}

// ─── Sortable canvas item ─────────────────────────────────────────────────────

function CanvasItem({
  comp, isSelected, onSelect, onDelete,
}: {
  comp: TemplateComponent
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: comp.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      className={`group relative rounded-xl border-2 transition-all ${
        isDragging ? 'z-50 shadow-2xl' :
        isSelected ? 'border-blue-400 shadow-md' : 'border-transparent hover:border-gray-200'
      }`}
      onClick={onSelect}
    >
      {/* Drag handle */}
      <div
        {...listeners}
        {...attributes}
        className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-8 bg-white border border-gray-200 rounded shadow-sm flex items-center justify-center cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10"
        onClick={e => e.stopPropagation()}
        title="Drag to reorder"
      >
        <GripVertical className="w-3.5 h-3.5 text-gray-400" />
      </div>

      {/* Delete button */}
      <button
        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow"
        onClick={e => { e.stopPropagation(); onDelete() }}
        title="Remove"
      >
        <X className="w-3 h-3" />
      </button>

      {/* Content */}
      <div className={`p-4 rounded-xl ${isSelected ? 'bg-blue-50/50' : 'bg-white'} min-h-[40px]`}>
        <ComponentPreview comp={comp} />
      </div>
    </div>
  )
}

// ─── Palette draggable ────────────────────────────────────────────────────────

function PaletteItem({ paletteId, label, icon }: { paletteId: string; label: string; icon: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: paletteId })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      {...listeners}
      {...attributes}
      className={`flex items-center gap-3 px-3 py-2.5 border border-gray-200 rounded-lg bg-white hover:bg-blue-500 hover:border-blue-500 cursor-grab active:cursor-grabbing transition-all select-none ${
        isDragging ? 'opacity-50 shadow-lg scale-95' : 'hover:shadow-sm'
      }`}
    >
      <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <ChevronRight className="w-3.5 h-3.5 text-gray-300 ml-auto hover:text-white" />
    </div>
  )
}

// ─── Canvas droppable wrapper ─────────────────────────────────────────────────

function CanvasDropZone({ children, isEmpty }: { children: React.ReactNode; isEmpty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas' })

  return (
    <div
      ref={setNodeRef}
      className={`transition-colors ${isOver ? 'bg-blue-50/60' : ''}`}
    >
      {isEmpty && isOver && (
        <div className="min-h-[400px] flex items-center justify-center pointer-events-none">
          <div className="border-2 border-dashed border-blue-400 rounded-2xl p-12 text-white text-center">
            <Plus className="w-8 h-8 mx-auto mb-2" />
            <p className="font-medium">Drop here to add</p>
          </div>
        </div>
      )}
      {children}
    </div>
  )
}

// ─── Properties editor ────────────────────────────────────────────────────────

function PropertiesPanel({
  comp,
  onChange,
  onClose,
}: {
  comp: TemplateComponent
  onChange: (props: Partial<TemplateComponent['props']>) => void
  onClose: () => void
}) {
  const quillRef = useRef<any>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const insertPlaceholder = (ph: string) => {
    if (comp.type === 'paragraph') {
      const editor = quillRef.current?.getEditor()
      if (editor) {
        const range = editor.getSelection(true)
        const index = range ? range.index : editor.getLength()
        editor.insertText(index, ph, 'user')
        // Quill converts spaces inside inserted text to &nbsp; — normalize them back
        const html = editor.root.innerHTML.replace(/\{\{[^}]*\}\}/g, (m: string) => m.replace(/&nbsp;/g, ' ').replace(/\u00a0/g, ' '))
        onChange({ content: html })
        return
      }
    }
    const el = inputRef.current
    if (!el) {
      onChange({ content: (comp.props.content ?? '') + ph })
      return
    }
    const start = el.selectionStart ?? (comp.props.content?.length ?? 0)
    const end = el.selectionEnd ?? start
    const current = comp.props.content ?? ''
    const next = current.slice(0, start) + ph + current.slice(end)
    onChange({ content: next })
    requestAnimationFrame(() => {
      el.focus()
      const pos = start + ph.length
      el.setSelectionRange(pos, pos)
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <span className="text-sm font-semibold text-gray-700 capitalize">
          {comp.type.replace('-', ' ')} Properties
        </span>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Heading level */}
        {comp.type === 'heading' && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Level</label>
            <div className="flex gap-2">
              {([1, 2, 3] as const).map(l => (
                <button
                  key={l}
                  onClick={() => onChange({ level: l })}
                  className={`flex-1 py-1.5 rounded-lg text-sm font-bold border transition-all ${
                    (comp.props.level ?? 1) === l
                      ? 'border-blue-400 bg-blue-50 text-white'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  H{l}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Alignment */}
        {(comp.type === 'heading' || comp.type === 'paragraph' || comp.type === 'image') && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Alignment</label>
            <div className="flex gap-2">
              {(['left', 'center', 'right'] as const).map(a => (
                <button
                  key={a}
                  onClick={() => onChange({ align: a })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium border capitalize transition-all ${
                    (comp.props.align ?? 'left') === a
                      ? 'border-blue-400 bg-blue-50 text-white'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Text content */}
        {(comp.type === 'heading' || comp.type === 'paragraph') && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Content</label>
            {comp.type === 'heading' ? (
              <input
                ref={inputRef}
                value={comp.props.content ?? ''}
                onChange={e => onChange({ content: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                placeholder="Heading text…"
              />
            ) : (
              <div className="quill-wrapper rounded-lg overflow-hidden border border-gray-200">
                <ReactQuill
                  key={comp.id}
                  ref={quillRef}
                  theme="snow"
                  value={comp.props.content ?? ''}
                  onChange={(html: string) => onChange({ content: html })}
                  modules={{
                    toolbar: [
                      ['bold', 'italic', 'underline', 'strike'],
                      [{ list: 'ordered' }, { list: 'bullet' }],
                      [{ align: [] }],
                      ['clean'],
                    ],
                  }}
                  formats={['bold', 'italic', 'underline', 'strike', 'list', 'align']}
                  style={{ minHeight: 120 }}
                />
              </div>
            )}
          </div>
        )}

        {/* Image URL */}
        {comp.type === 'image' && (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Image</label>
            <input
              value={comp.props.imageUrl ?? ''}
              onChange={e => onChange({ imageUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              placeholder="https://example.com/image.png"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">or</span>
              <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors">
                Upload image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    e.target.value = '';
                    try {
                      const [url] = await uploadImages([file]);
                      onChange({ imageUrl: url });
                    } catch {
                      alert('Failed to upload image.');
                    }
                  }}
                />
              </label>
              {comp.props.imageUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ imageUrl: '' })}
                  className="text-xs text-red-400 hover:text-red-600"
                >
                  Clear
                </button>
              )}
            </div>
            {comp.props.imageUrl && (
              <img src={comp.props.imageUrl} alt="Preview" className="h-16 rounded border border-gray-200 object-contain" />
            )}
          </div>
        )}

        {/* Placeholders */}
        {(comp.type === 'heading' || comp.type === 'paragraph') && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">Insert Placeholder</label>
            <div className="space-y-2">
              {Object.entries(PLACEHOLDERS).map(([group, phs]) => (
                <div key={group}>
                  <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">{group}</div>
                  <div className="flex flex-wrap gap-1">
                    {phs.map(ph => (
                      <button
                        key={ph}
                        onClick={() => insertPlaceholder(ph)}
                        className="text-[10px] font-mono bg-blue-50 hover:bg-blue-100 text-white px-1.5 py-0.5 rounded border border-blue-200 transition-colors"
                      >
                        {ph}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info for fixed sections */}
        {['quote-summary', 'services-list', 'contact-card', 'client-info',
           'problems-list', 'solutions-list', 'items-table', 'extras-table'].includes(comp.type) && (
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700 leading-relaxed">
            This section auto-fills from your database. No configuration needed.
          </div>
        )}
      </div>
    </div>
  )
}

// ─── HTML generator ──────────────────────────────────────────────────────────

function generateHTML(comps: TemplateComponent[]): string {
  const renderComp = (comp: TemplateComponent): string => {
    const align = comp.props.align ?? 'left'
    switch (comp.type) {
      case 'heading': {
        const tag = `h${comp.props.level ?? 1}`
        const sizes: Record<number, string> = { 1: 'font-size:28px', 2: 'font-size:22px', 3: 'font-size:18px' }
        return `<${tag} style="${sizes[comp.props.level ?? 1]};font-weight:bold;text-align:${align};margin:0 0 8px">${comp.props.content ?? ''}</${tag}>`
      }
      case 'paragraph':
        return `<p style="font-size:14px;line-height:1.6;text-align:${align};margin:0 0 8px;color:#374151">${comp.props.content ?? ''}</p>`
      case 'image':
        return comp.props.imageUrl
          ? `<div style="text-align:${align};margin:0 0 8px"><img src="${comp.props.imageUrl}" style="max-width:100%;max-height:200px;border-radius:8px" /></div>`
          : ''
      case 'divider':
        return `<hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0" />`
      case 'quote-summary':
        return `<table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e5e7eb;border-radius:8px;margin:0 0 8px">
          <tr style="background:#f9fafb"><td colspan="2" style="padding:8px 12px;font-weight:600;border-bottom:1px solid #e5e7eb">Quote Summary</td></tr>
          <tr><td style="padding:6px 12px;color:#6b7280">Subtotal</td><td style="padding:6px 12px;text-align:right">{{Subtotal}}</td></tr>
          <tr><td style="padding:6px 12px;color:#6b7280">Tax (GST)</td><td style="padding:6px 12px;text-align:right">{{Tax}}</td></tr>
          <tr style="font-weight:700;border-top:1px solid #e5e7eb"><td style="padding:8px 12px">Total</td><td style="padding:8px 12px;text-align:right">{{Total}}</td></tr>
        </table>`
      case 'services-list':
        return `<table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e5e7eb;margin:0 0 8px">
          <thead style="background:#f9fafb"><tr>
            <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e5e7eb">Service</th>
            <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e5e7eb">Qty</th>
            <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e5e7eb">Unit Price</th>
            <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e5e7eb">Total</th>
          </tr></thead>
          <tbody>{{#each services}}<tr>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">{{name}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">{{qty}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">{{unitPrice}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">{{lineTotal}}</td>
          </tr>{{/each}}</tbody>
        </table>`
      case 'contact-card':
        return `<div style="border:1px solid #e5e7eb;border-radius:8px;padding:12px;background:#f9fafb;font-size:14px;margin:0 0 8px">
          <div style="font-weight:700;font-size:16px;margin-bottom:4px">{{Company Name}}</div>
          <div style="color:#6b7280">{{Company Phone}} &middot; {{Company Email}}</div>
          <div style="color:#9ca3af;font-size:12px">{{Company ABN}}</div>
        </div>`
      case 'client-info':
        return `<div style="border:1px solid #bfdbfe;border-radius:8px;padding:12px;background:#eff6ff;font-size:14px;margin:0 0 8px">
          <div style="font-weight:700;font-size:16px;margin-bottom:4px">{{Client Name}}</div>
          <div style="color:#4b5563">{{Property Address}}, {{Property Suburb}} {{Property State}}</div>
          <div style="color:#6b7280;font-size:12px">{{Client Phone}} &middot; {{Client Email}}</div>
        </div>`
      case 'problems-list':
        return `<div style="border:1px solid #fed7aa;border-radius:8px;overflow:hidden;margin:0 0 8px;font-size:14px">
          <div style="background:#fff7ed;padding:8px 12px;font-weight:700;color:#c2410c;border-bottom:1px solid #fed7aa">Problems</div>
          {{#each problems}}
          <div style="padding:12px;border-bottom:1px solid #f3f4f6">
            <div style="font-weight:600;font-size:14px;margin-bottom:4px">{{name}}</div>
            <div style="font-size:13px;color:#6b7280;margin-bottom:8px">{{description}}</div>
            {{#if files.length}}
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              {{#each files}}<img src="{{path}}" style="width:80px;height:80px;object-fit:cover;border-radius:4px;border:1px solid #e5e7eb" alt="Problem photo" />{{/each}}
            </div>
            {{/if}}
          </div>
          {{/each}}
        </div>`
      case 'solutions-list':
        return `<div style="border:1px solid #bbf7d0;border-radius:8px;overflow:hidden;margin:0 0 8px;font-size:14px">
          <div style="background:#f0fdf4;padding:8px 12px;font-weight:700;color:#15803d;border-bottom:1px solid #bbf7d0">Solutions</div>
          {{#each solutions}}
          <div style="padding:12px;border-bottom:1px solid #f3f4f6">
            <div style="font-weight:600;font-size:14px;margin-bottom:4px">{{name}}</div>
            <div style="font-size:13px;color:#374151;margin-bottom:2px"><span style="font-weight:500">Method:</span> {{method}}</div>
            <div style="font-size:13px;color:#6b7280">{{additionalDetails}}</div>
          </div>
          {{/each}}
        </div>`
      case 'items-table':
        return `<table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e5e7eb;border-radius:8px;margin:0 0 8px">
          <thead style="background:#f9fafb">
            <tr>
              <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e5e7eb">Name</th>
              <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e5e7eb">Description</th>
              <th style="padding:6px 10px;text-align:right;border-bottom:1px solid #e5e7eb">Unit Price</th>
              <th style="padding:6px 10px;text-align:right;border-bottom:1px solid #e5e7eb">Hours</th>
              <th style="padding:6px 10px;text-align:right;border-bottom:1px solid #e5e7eb">Cost</th>
            </tr>
          </thead>
          <tbody>{{#each items}}<tr>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">{{name}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6;color:#6b7280">{{description}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6;text-align:right">{{unitPrice}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6;text-align:right">{{hours}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6;text-align:right;font-weight:600">{{cost}}</td>
          </tr>{{/each}}</tbody>
        </table>`
      case 'extras-table':
        return `<table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e9d5ff;border-radius:8px;margin:0 0 8px">
          <thead style="background:#faf5ff">
            <tr>
              <th style="padding:6px 10px;text-align:left;border-bottom:1px solid #e9d5ff;color:#7c3aed">Extra Item</th>
              <th style="padding:6px 10px;text-align:right;border-bottom:1px solid #e9d5ff;color:#7c3aed">Quantity</th>
            </tr>
          </thead>
          <tbody>{{#each extras}}<tr>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6">{{name}}</td>
            <td style="padding:6px 10px;border-bottom:1px solid #f3f4f6;text-align:right">{{quantity}}</td>
          </tr>{{/each}}</tbody>
        </table>`
      default:
        return ''
    }
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:sans-serif;padding:40px;max-width:700px;margin:0 auto}</style></head><body>${comps.map(renderComp).join('\n')}</body></html>`
}

// ─── Main component ───────────────────────────────────────────────────────────

export interface PDFTemplateBuilderHandle {
  getComponents: () => TemplateComponent[]
  getHTML: () => string
  updateSelectedProps: (props: Partial<TemplateComponent['props']>) => void
  clearSelection: () => void
  addComponent: (type: ComponentType) => void
}

interface PDFTemplateBuilderProps {
  templateId?: string
  hideRightPanel?: boolean
  onSelectionChange?: (comp: TemplateComponent | null) => void
  onCanvasFocus?: () => void
}

const PDFTemplateBuilder = forwardRef<PDFTemplateBuilderHandle, PDFTemplateBuilderProps>(
function PDFTemplateBuilder({ templateId, hideRightPanel, onSelectionChange, onCanvasFocus }, ref) {
  const [components, setComponents] = useState<TemplateComponent[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'basic' | 'sections' | 'placeholders'>('basic')
  const [dragOverlayLabel, setDragOverlayLabel] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [rightPanelWidth, setRightPanelWidth] = useState(288)
  const isResizing = useRef(false)
  const resizeStartX = useRef(0)
  const resizeStartWidth = useRef(288)

  const startResize = (e: React.MouseEvent) => {
    isResizing.current = true
    resizeStartX.current = e.clientX
    resizeStartWidth.current = rightPanelWidth
    e.preventDefault()

    const onMove = (ev: MouseEvent) => {
      if (!isResizing.current) return
      const delta = resizeStartX.current - ev.clientX
      const next = Math.min(600, Math.max(240, resizeStartWidth.current + delta))
      setRightPanelWidth(next)
    }
    const onUp = () => {
      isResizing.current = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

  // ── Load existing template for edit mode ──
  useEffect(() => {
    if (!templateId) return
    const load = async () => {
      try {
        const res = await fetch(`${apiUrl}/quote-templates/${templateId}`)
        if (!res.ok) throw new Error('Failed to load template')
        const data = await res.json()
        if (data.componentsJson) {
          setComponents(JSON.parse(data.componentsJson))
        }
      } catch (e: any) {
        setLoadError(e.message)
      }
    }
    load()
  }, [templateId, apiUrl])

  // Notify parent when selection or component content changes
  const onSelectionChangeRef = useRef<typeof onSelectionChange>(onSelectionChange)
  useEffect(() => { onSelectionChangeRef.current = onSelectionChange })
  useEffect(() => {
    onSelectionChangeRef.current?.(components.find(c => c.id === selectedId) ?? null)
  }, [selectedId, components])

  useImperativeHandle(ref, () => ({
    getComponents: () => components,
    getHTML: () => generateHTML(components),
    updateSelectedProps: (props) => {
      if (selectedId) updateComponentProps(selectedId, props)
    },
    clearSelection: () => setSelectedId(null),
    addComponent: (type: ComponentType) => {
      const allItems = PALETTE_ITEMS.flatMap(g => g.items)
      const paletteItem = allItems.find(i => i.type === type)
      if (!paletteItem) return
      const newComp: TemplateComponent = {
        id: `comp-${Date.now()}`,
        type: paletteItem.type,
        props: { ...paletteItem.defaultProps },
      }
      setComponents(prev => [...prev, newComp])
      setSelectedId(newComp.id)
    },
  }), [components, selectedId])

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  )

  const selectedComp = components.find(c => c.id === selectedId) ?? null

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id)
    if (id.startsWith('palette-')) {
      const allItems = PALETTE_ITEMS.flatMap(g => g.items)
      const item = allItems.find(i => i.paletteId === id)
      setDragOverlayLabel(item?.label ?? null)
    } else {
      const comp = components.find(c => c.id === id)
      setDragOverlayLabel(comp ? comp.type.replace('-', ' ') : null)
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setDragOverlayLabel(null)

    const activeId = String(active.id)
    const overId = String(over?.id ?? '')

    // Palette → canvas
    if (activeId.startsWith('palette-') && (overId === 'canvas' || components.find(c => c.id === overId))) {
      const allItems = PALETTE_ITEMS.flatMap(g => g.items)
      const paletteItem = allItems.find(i => i.paletteId === activeId)
      if (!paletteItem) return

      const newComp: TemplateComponent = {
        id: `comp-${Date.now()}`,
        type: paletteItem.type,
        props: { ...paletteItem.defaultProps },
      }

      setComponents(prev => {
        const overIdx = prev.findIndex(c => c.id === overId)
        if (overIdx !== -1) {
          const next = [...prev]
          next.splice(overIdx, 0, newComp)
          return next
        }
        return [...prev, newComp]
      })
      setSelectedId(newComp.id)
      return
    }

    // Canvas item reorder
    if (!activeId.startsWith('palette-') && overId && overId !== activeId) {
      setComponents(prev => {
        const oldIdx = prev.findIndex(c => c.id === activeId)
        const newIdx = prev.findIndex(c => c.id === overId)
        if (oldIdx === -1 || newIdx === -1) return prev
        return arrayMove(prev, oldIdx, newIdx)
      })
    }
  }

  const updateComponentProps = (id: string, props: Partial<TemplateComponent['props']>) => {
    setComponents(prev => prev.map(c => c.id === id ? { ...c, props: { ...c.props, ...props } } : c))
  }

  const deleteComponent = (id: string) => {
    setComponents(prev => prev.filter(c => c.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  if (loadError) {
    return (
      <div className="flex items-center justify-center h-96 text-red-500 text-sm">
        Failed to load template: {loadError}
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex bg-gray-100 min-h-screen">

        {/* ── LEFT: Canvas ── */}
        <div className="flex-1 min-w-0" onClick={onCanvasFocus}>
          {/* Canvas drop area */}
          <CanvasDropZone isEmpty={components.length === 0}>
            <div className="p-8">
              {/* A4-like paper */}
              <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg min-h-[842px] p-12 relative">
                {components.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-96 text-gray-300 select-none">
                    <FileText className="w-16 h-16 mb-4" />
                    <p className="text-lg font-medium">Select components </p>
                    <p className="text-sm mt-1">from the panel on the right →</p>
                  </div>
                ) : (
                  <SortableContext items={components.map(c => c.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-4">
                      {components.map(comp => (
                        <CanvasItem
                          key={comp.id}
                          comp={comp}
                          isSelected={selectedId === comp.id}
                          onSelect={() => setSelectedId(prev => prev === comp.id ? null : comp.id)}
                          onDelete={() => deleteComponent(comp.id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                )}
              </div>
            </div>
          </CanvasDropZone>
        </div>

        {/* ── RIGHT: Palette / Editor ── */}
        {!hideRightPanel && <div
          className="bg-white border-l border-gray-200 flex flex-col shrink-0 shadow-lg relative"
          style={{ width: rightPanelWidth }}
        >
          {/* Resize handle */}
          <div
            onMouseDown={startResize}
            className="absolute left-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-blue-400 active:bg-blue-500 transition-colors z-10 group"
            title="Drag to resize"
          >
            <div className="absolute left-0.5 top-1/2 -translate-y-1/2 w-0.5 h-8 bg-gray-300 rounded-full group-hover:bg-blue-400 transition-colors" />
          </div>
          {selectedComp ? (
            // Properties editor
            <PropertiesPanel
              comp={selectedComp}
              onChange={props => updateComponentProps(selectedComp.id, props)}
              onClose={() => setSelectedId(null)}
            />
          ) : (
            // Component palette
            <>
              <div className="px-4 py-3 border-b border-gray-100 shrink-0">
                <p className="text-sm font-semibold text-gray-700">Components</p>
                <p className="text-xs text-gray-400 mt-0.5">Drag to canvas or click to add</p>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100 shrink-0">
                {(['basic', 'sections'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
                      activeTab === tab
                        ? 'text-white border-blue-500'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="p-3">
                {activeTab === 'basic' && (
                  <div className="space-y-2">
                    {PALETTE_ITEMS[0].items.map(item => (
                      <PaletteItem key={item.paletteId} {...item} />
                    ))}
                  </div>
                )}

                {activeTab === 'sections' && (
                  <div className="space-y-2">
                    {PALETTE_ITEMS[1].items.map(item => (
                      <PaletteItem key={item.paletteId} {...item} />
                    ))}
                  </div>
                )}

                {activeTab === 'placeholders' && (
                  <div className="space-y-4">
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Click a placeholder to copy it, then paste into any text block.
                    </p>
                    {Object.entries(PLACEHOLDERS).map(([group, phs]) => (
                      <div key={group}>
                        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">{group}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {phs.map(ph => (
                            <button
                              key={ph}
                              onClick={() => navigator.clipboard?.writeText(ph)}
                              className="text-[10px] font-mono bg-blue-50 hover:bg-blue-100 text-white px-1.5 py-1 rounded border border-blue-200 transition-colors"
                              title="Click to copy"
                            >
                              {ph}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>}
      </div>

      {/* Drag overlay */}
      <DragOverlay>
        {dragOverlayLabel ? (
          <div className="bg-white border-2 border-blue-400 rounded-xl px-4 py-3 shadow-2xl text-sm font-medium text-white opacity-95">
            + {dragOverlayLabel}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
})

export default PDFTemplateBuilder
export { PropertiesPanel, PLACEHOLDERS, PALETTE_ITEMS }
export type { TemplateComponent, ComponentType }


