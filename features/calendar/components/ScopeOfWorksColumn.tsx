'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Info, Pencil, X } from 'lucide-react';

export interface NotePhoto {
  id: string;
  path: string;
}

export interface RawNote {
  id?: string;
  noteType?: string;
  text?: string;
  createdBy?: string;
  photos?: NotePhoto[];
}

export interface ScopeTask {
  id: string;
  title: string;
  createdBy: string;
  frequency: string;
  visitId?: string | null;
}

export interface VisitTaskItem {
  id: string;
  name: string;
  quantity: string;
  price: string;
}

export interface VisitTaskPhoto {
  id: string;
  path: string;
  url?: string;
}

export interface VisitTask {
  id: string;
  title: string;
  text?: string | null;
  tags?: string | null;
  status: string;
  priority?: string;
  items: VisitTaskItem[];
  photos: VisitTaskPhoto[];
}

export interface ScopeOfWorksColumnProps {
  title: string;
  chevron: 'left' | 'right' | 'none';
  onAdd: () => void;
  rawNotes?: RawNote[];
  noteTypeFilter?: string;
  onEditNote?: (note: RawNote) => void;
  tasks?: VisitTask[];
  onEditTask?: (task: VisitTask) => void;
  apiUrl?: string;
}

function noteFreqLabel(noteType?: string) {
  if (noteType === 'everyVisit') return 'Do Every Visit';
  if (noteType === 'thisVisit') return 'Do This Visit';
  return noteType ?? '';
}

function imgSrc(path: string, apiUrl: string) {
  return path.startsWith('http') ? path : `${apiUrl}${path}`;
}

function PhotoLightbox({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white hover:text-gray-300"
      >
        <X size={24} />
      </button>
      <img
        src={src}
        alt="Note photo"
        className="max-h-[90vh] max-w-[90vw] rounded shadow-xl object-contain"
        onClick={e => e.stopPropagation()}
      />
    </div>
  );
}

function NoteCard({
  note,
  onEdit,
  apiUrl = '',
}: {
  note: RawNote;
  onEdit?: (n: RawNote) => void;
  apiUrl?: string;
}) {
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const photos = note.photos ?? [];

  return (
    <div className="bg-white border border-gray-200 rounded shadow-sm p-2 space-y-1">
      <p className="text-sm font-medium text-gray-800 truncate" title={note.text}>{note.text}</p>
      {note.createdBy && (
        <p className="text-xs text-gray-400">Created by: {note.createdBy}</p>
      )}
      <p className="text-xs text-gray-700 font-medium">{noteFreqLabel(note.noteType)}</p>

      {photos.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {photos.map(photo => (
            <button
              key={photo.id}
              onClick={() => setLightboxSrc(imgSrc(photo.path, apiUrl))}
              className="rounded overflow-hidden border border-gray-200 hover:opacity-80 transition-opacity"
            >
              <img
                src={imgSrc(photo.path, apiUrl)}
                alt="note photo"
                className="w-14 h-14 object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {onEdit && (
        <button
          onClick={() => onEdit(note)}
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-blue-600 transition-colors mt-0.5"
        >
          <Pencil size={11} />
          Edit
        </button>
      )}

      {lightboxSrc && (
        <PhotoLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
      )}
    </div>
  );
}

function statusColor(status: string) {
  if (status === 'completed') return 'bg-green-100 text-green-700';
  if (status === 'cancelled') return 'bg-red-100 text-red-700';
  return 'bg-blue-100 text-blue-700';
}

function TaskCard({ task, onEdit, apiUrl = '' }: { task: VisitTask; onEdit?: (t: VisitTask) => void; apiUrl?: string }) {
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  return (
    <div className="bg-white border border-indigo-100 rounded shadow-sm p-2 space-y-1">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-800 truncate" title={task.title}>{task.title}</p>
        <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${statusColor(task.status)}`}>
          {task.status}
        </span>
      </div>
      {task.text && <p className="text-xs text-gray-500">{task.text}</p>}
      {task.tags && <p className="text-[10px] text-gray-400">{task.tags}</p>}
      {task.items.length > 0 && (
        <div className="border-t border-gray-100 pt-1 space-y-0.5">
          {task.items.map(item => (
            <div key={item.id} className="flex justify-between text-[11px] text-gray-600">
              <span>{item.name}</span>
              <span className="text-gray-400">×{item.quantity} · ${parseFloat(item.price).toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
      {task.photos.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1">
          {task.photos.map(photo => {
            const src = photo.url || (photo.path.startsWith('http') ? photo.path : `${apiUrl}${photo.path}`);
            return (
              <button
                key={photo.id}
                onClick={() => setLightboxSrc(src)}
                className="rounded overflow-hidden border border-gray-200 hover:opacity-80 transition-opacity"
              >
                <img src={src} alt="" className="w-14 h-14 object-cover" />
              </button>
            );
          })}
        </div>
      )}
      {onEdit && (
        <button
          onClick={() => onEdit(task)}
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-blue-600 transition-colors mt-0.5"
        >
          <Pencil size={11} />
          Edit
        </button>
      )}
      {lightboxSrc && <PhotoLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />}
    </div>
  );
}

export default function ScopeOfWorksColumn({
  title,
  chevron,
  onAdd,
  rawNotes = [],
  noteTypeFilter,
  onEditNote,
  tasks = [],
  onEditTask,
  apiUrl = '',
}: ScopeOfWorksColumnProps) {
  const filteredNotes = noteTypeFilter
    ? rawNotes.filter(n => n.noteType === noteTypeFilter)
    : rawNotes;

  const isEmpty = filteredNotes.length === 0 && tasks.length === 0;

  return (
    <div className="flex flex-col w-80 shrink-0 border-r border-gray-300 h-full">
      {/* Column header */}
      <div className="flex items-center justify-between px-3 py-2 bg-blue-600 text-white shrink-0">
        <span className="text-sm font-semibold truncate flex-1 mr-2">{title}</span>
        {chevron === 'left'  && <ChevronLeft  size={16} className="shrink-0" />}
        {chevron === 'right' && <ChevronRight size={16} className="shrink-0" />}
      </div>

      {/* Action row */}
      <div className="flex items-center justify-end gap-1.5 px-2 py-1.5 bg-white border-b border-gray-200 shrink-0">
        <button
          onClick={onAdd}
          className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors"
          title="Add task"
        >
          <Plus size={13} />
        </button>
        <button
          className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors"
          title="Info"
        >
          <Info size={13} />
        </button>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-gray-50">
        {filteredNotes.map((note, i) => (
          <NoteCard
            key={note.id ?? `note-${i}`}
            note={note}
            onEdit={onEditNote}
            apiUrl={apiUrl}
          />
        ))}
        {tasks.length > 0 && (
          <>
            {filteredNotes.length > 0 && (
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 pt-1">Tasks</p>
            )}
            {tasks.map(task => (
              <TaskCard key={task.id} task={task} onEdit={onEditTask} apiUrl={apiUrl} />
            ))}
          </>
        )}
        {isEmpty && (
          <p className="text-xs text-gray-400 text-center py-6">No items</p>
        )}
      </div>
    </div>
  );
}
