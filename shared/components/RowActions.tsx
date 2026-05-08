  'use client';

  import React from 'react';
  import { Eye, Edit2, Trash2 } from 'lucide-react';

  type ExtraAction = {
    label: string;
    title?: string;
    icon?: React.ReactNode;
    onClick: () => void | Promise<void>;
    className?: string;
    disabled?: boolean;
    };

  type RowActionsProps = {
    onView?: () => void;
    onEdit?: () => void;
    onDelete?: () => void | Promise<void>;
    disableDelete?: boolean; 
    extraActions?: ExtraAction[];
  };

  export default function RowActions({
    onView,
    onEdit,
    onDelete,
    disableDelete = false, // ✅ default value
    extraActions = [],
  }: RowActionsProps) {
    return (
      <div className="inline-flex items-center gap-2">
        <button title="View" onClick={onView} className="p-2 rounded-full border">
          <Eye size={16} />
        </button>

        <button title="Edit" onClick={onEdit} className="p-2 rounded-full border">
          <Edit2 size={16} />
        </button>

        <button
          title="Delete"
          onClick={onDelete}
          disabled={disableDelete} // ✅ disable Delete button
          className={`p-2 rounded-full border text-rose-600 ${
            disableDelete ? 'opacity-40 cursor-not-allowed' : ''
          }`}
        >
          <Trash2 size={16} />
        </button>
        {extraActions.map((action, idx) => (
            <button
            key={idx}
            title={action.title ?? action.label}
            onClick={action.onClick}
            disabled={action.disabled}
            className={`p-2 rounded-full border text-orange-600 ${
                action.disabled ? 'opacity-40 cursor-not-allowed' : ''
            } ${action.className ?? ''}`}
            >
            {action.icon ?? action.label}
            </button>
        ))}
      </div>
    );
  }
