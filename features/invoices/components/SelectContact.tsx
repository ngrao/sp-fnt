import { useEffect, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import { Button } from "@/shared/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/shared/ui/command"
import { Contact } from "../types";

type ContactSelectProps = {
  tenantId: string;
  value: Contact | null;
  onChange: (c: Contact | null) => void;
};
export function ContactSelect({ tenantId, value, onChange }: ContactSelectProps) {
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<Contact[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const q = search.trim();
    const params = new URLSearchParams({ tenantId });
    if (q) params.set('q', q);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    fetch(`${apiUrl}/jobs/contacts?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: Contact[]) => setOptions(data))
      .catch(() => {});

    return () => controller.abort();
  }, [search, tenantId]);

  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">Client</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div
            // variant="outline"
            // className="w-full justify-between"
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"

          >
            {value ? value.name : 'Select contact'}
            {/* <span className="ml-2 text-xs text-muted-foreground">
              (searchable)
            </span> */}
          </div>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-80">
          <Command>
            <CommandInput
              placeholder="Search contacts..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>No contacts found.</CommandEmpty>
              <CommandGroup>
                {options.map((c: any) => (
                  <CommandItem
                    key={c.id}
                    value={c.id}
                    onSelect={() => {
                      onChange(c);
                      setOpen(false);
                    }}
                  >
                    <div className="flex flex-col">
                      <span>{c.name}</span>
                      {(c.email || c.phone) && (
                        <span className="text-xs text-muted-foreground">
                          {c.email ?? c.phone}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}