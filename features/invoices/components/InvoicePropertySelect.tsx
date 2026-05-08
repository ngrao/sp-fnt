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
import { Contact, Property } from "../types";

type PropertySelectProps = {
  tenantId: string;
  selectedContact: Contact | null;
  value: Property | null;
  onChange: (p: Property | null) => void;
  onAddNew?: () => void;
};

export function InvoicePropertySelect({
  tenantId,
  selectedContact,
  value,
  onChange,
  onAddNew,
}: PropertySelectProps) {
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<Property[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ tenantId });

    if (selectedContact) {
      params.set('contactId', selectedContact.id);
    }
    const q = search.trim();
    if (q) params.set('q', q);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    fetch(`${apiUrl}/properties/searchProperties?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: Property[]) => setOptions(data))
      .catch(() => {});

    return () => controller.abort();
  }, [tenantId, selectedContact?.id, search]);

  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">Property</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div className="mt-1 w-full rounded-md border px-3 py-2 text-sm flex items-center justify-between">
            <span className={value ? '' : 'text-muted-foreground'}>{value ? value.name : 'Select property'}</span>
            {value && (
              <span
                role="button"
                onClick={(e) => { e.stopPropagation(); onChange(null); }}
                className="ml-2 text-gray-400 hover:text-gray-600 cursor-pointer leading-none"
              >×</span>
            )}
          </div>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-[420px]">
          <Command>
            <CommandInput
              placeholder="Search properties..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>No properties found.</CommandEmpty>
              <CommandGroup>
                {options.map((p) => (
                  <CommandItem
                    key={p.id}
                    value={`${p.name ?? ""} ${p.address ?? ""} ${p.contacts?.[0]?.contact?.name ?? ""} ${p.contacts?.[0]?.contact?.email ?? ""}`.trim()}
                    onSelect={() => {
                      onChange(p);
                      setOpen(false);
                    }}
                  >
                    <div className="flex flex-col">
                      <span>{p.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {p.address}
                      </span>
                      {p.contacts[0]?.contact && (
                        <span className="text-[11px] text-muted-foreground">
                          Contact: {p.contacts[0].contact.name}{' '}
                          {p.contacts[0].contact.email &&
                            `· ${p.contacts[0].contact.email}`}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
              {onAddNew && (
                <>
                  <CommandSeparator />
                  <CommandGroup>
                    <CommandItem
                      onSelect={() => {
                        setOpen(false);
                        onAddNew();
                      }}
                      className="text-blue-600 font-medium"
                    >
                      + Add New Property
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}