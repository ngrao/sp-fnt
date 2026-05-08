"use client";

import { useEffect, useState } from "react";

interface AddNoteModalProps {
  open: boolean;
  title: string;
  placeholder?: string;
  onClose: () => void;
  onSubmit: (value: string) => void;
}

export default function AddNoteModal({ open, title, placeholder = "Enter note", onClose, onSubmit }: AddNoteModalProps) {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (open) setValue("");
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
      <div className="w-[90%] max-w-sm rounded-lg bg-white shadow-lg">
        <div className="px-4 py-3 border-b border-black/10 text-sm font-semibold">{title}</div>

        <div className="p-4">
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="h-10 w-full rounded-md border border-black/10 px-3 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-black/10">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm text-gray-600">
            Cancel
          </button>
          <button
            onClick={() => {
              if (!value.trim()) return;
              onSubmit(value.trim());
              onClose();
            }}
            className="h-9 px-4 rounded-md bg-[#2563EB] text-sm text-white"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
