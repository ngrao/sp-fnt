'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Info, Pencil } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import type { VisitTask } from './ScopeOfWorksColumn';

export type { VisitTask };

export interface GoalListEntry {
  id: string;
  text: string;
  tags: string;
}

interface GoalsExpandedPanelProps {
  onCollapse: () => void;
  onAddGoal: () => void;
  onAddTask: () => void;
  ideaEntries: GoalListEntry[];
  longTermEntries: GoalListEntry[];
  shortTermEntries: GoalListEntry[];
  jobTasks?: VisitTask[];
  onEditJobTask?: (task: VisitTask) => void;
}

function statusColor(status: string) {
  if (status === 'completed') return 'bg-green-100 text-green-700';
  if (status === 'cancelled') return 'bg-red-100 text-red-700';
  return 'bg-blue-100 text-blue-700';
}

function JobTaskCard({ task, onEdit }: { task: VisitTask; onEdit?: (t: VisitTask) => void }) {
  return (
    <li className="rounded border border-gray-100 bg-gray-50/80 px-2 py-1.5 text-xs text-gray-800">
      <div className="flex items-start justify-between gap-1.5">
        <p className="font-medium leading-snug flex-1 truncate" title={task.title}>{task.title}</p>
        <span className={`shrink-0 text-[9px] px-1.5 py-0.5 rounded-full font-medium ${statusColor(task.status)}`}>
          {task.status}
        </span>
      </div>
      {task.tags && <p className="text-[10px] text-gray-500 mt-0.5">{task.tags}</p>}
      {task.items.length > 0 && (
        <div className="mt-1 border-t border-gray-100 pt-1 space-y-0.5">
          {task.items.map(item => (
            <div key={item.id} className="flex justify-between text-[10px] text-gray-600">
              <span>{item.name}</span>
              <span className="text-gray-400">×{item.quantity} · ${parseFloat(item.price).toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
      {onEdit && (
        <button
          onClick={() => onEdit(task)}
          className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-blue-600 transition-colors mt-1"
        >
          <Pencil size={10} /> Edit
        </button>
      )}
    </li>
  );
}

function EntryList({ entries }: { entries: GoalListEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <ul className="mt-2 space-y-2">
      {entries.map((e) => (
        <li key={e.id} className="rounded border border-gray-100 bg-gray-50/80 px-2 py-1.5 text-xs text-gray-800">
          <p className="font-medium leading-snug">{e.text}</p>
          {e.tags.trim() ? <p className="text-[10px] text-gray-500 mt-0.5">{e.tags}</p> : null}
        </li>
      ))}
    </ul>
  );
}

export function GoalsExpandedPanel({
  onCollapse,
  onAddGoal,
  onAddTask,
  ideaEntries,
  longTermEntries,
  shortTermEntries,
  jobTasks = [],
  onEditJobTask,
}: GoalsExpandedPanelProps) {
  const [plusOpen, setPlusOpen] = useState(false);

  return (
    <div className="flex flex-col w-[min(100%,22rem)] sm:w-80 shrink-0 border-r border-gray-300 h-full bg-gray-50">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-800 text-white shrink-0">
        <span className="text-sm font-semibold">Goals</span>
        <button
          type="button"
          onClick={onCollapse}
          className="p-1 rounded hover:bg-white/10 transition-colors"
          title="Collapse goals"
        >
          <ChevronLeft size={18} />
        </button>
      </div>
      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-white border-b border-gray-200 shrink-0">
        <select className="flex-1 text-xs border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400">
          <option>Current</option>
        </select>
        <Popover open={plusOpen} onOpenChange={setPlusOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
              title="Add"
            >
              <Plus size={13} />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-44 p-1" align="end" sideOffset={6}>
            <button
              type="button"
              className="w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-muted"
              onClick={() => { setPlusOpen(false); onAddGoal(); }}
            >
              Add Goal
            </button>
            <button
              type="button"
              className="w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-muted"
              onClick={() => { setPlusOpen(false); onAddTask(); }}
            >
              Add Task
            </button>
          </PopoverContent>
        </Popover>
        <button
          type="button"
          className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors shrink-0"
          title="Info"
        >
          <Info size={13} />
        </button>
      </div>
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 min-h-[45%] bg-white border-b border-gray-200 p-2 overflow-y-auto">
          <p className="text-[11px] font-medium text-gray-400 tracking-wide">IDEAS</p>
          <EntryList entries={ideaEntries} />
          {jobTasks.length > 0 && (
            <ul className="mt-2 space-y-2">
              {jobTasks.map(task => (
                <JobTaskCard key={task.id} task={task} onEdit={onEditJobTask} />
              ))}
            </ul>
          )}
          {ideaEntries.length === 0 && jobTasks.length === 0 && (
            <p className="text-[10px] text-gray-400 mt-2 text-center">No job tasks yet</p>
          )}
        </div>
        <div className="flex flex-1 min-h-0 divide-x divide-gray-200">
          <div className="flex-1 min-w-0 bg-white p-2 overflow-y-auto">
            <p className="text-[11px] font-medium text-gray-400 tracking-wide">LONG TERM GOALS</p>
            <EntryList entries={longTermEntries} />
          </div>
          <div className="flex-1 min-w-0 bg-white p-2 overflow-y-auto">
            <p className="text-[11px] font-medium text-gray-400 tracking-wide">SHORT TERM GOALS</p>
            <EntryList entries={shortTermEntries} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function GoalsCollapsedStrip({ onExpand }: { onExpand: () => void }) {
  return (
    <button
      type="button"
      onClick={onExpand}
      className="flex flex-col w-8 bg-blue-600 hover:bg-blue-700 shrink-0 text-white transition-colors border-r border-blue-700/50 mx-1"
      title="Expand goals"
    >
      <div className="flex-1 flex items-center justify-center py-3">
        <span
          className="text-xs font-bold tracking-[0.2em] uppercase"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Goals
        </span>
      </div>
      <span className="flex items-center justify-center py-2 border-t border-blue-500/50">
        <ChevronRight size={14} />
      </span>
    </button>
  );
}
