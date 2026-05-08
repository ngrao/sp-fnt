import { create } from 'zustand';

export interface ActivityEntry {
  id: string;
  type: 'job' | 'quote' | 'roster' | 'invoice' | 'user';
  action: string;
  changeType: string;
  entityId: string;
  entityName: string;
  changedBy: string;
  changedAt: string;
  diffJson: any;
}

interface ActivityState {
  liveEntries: ActivityEntry[];
  addEntry: (entry: ActivityEntry) => void;
  clear: () => void;
}

export const useActivityStore = create<ActivityState>((set) => ({
  liveEntries: [],
  addEntry: (entry) =>
    set((state) => ({
      liveEntries: [entry, ...state.liveEntries].slice(0, 50),
    })),
  clear: () => set({ liveEntries: [] }),
}));
