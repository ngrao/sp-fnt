import { useEffect, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { Contact, Property, JobVisitOption } from "../types";

type JobSelectProps = {
  tenantId: string;
  selectedContact?: Contact | null;
  selectedProperty?: Property | null;
  value: JobVisitOption | null;
  onChange: (visit: JobVisitOption | null) => void;
  label?: string;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-AU", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function JobSelect({
  tenantId,
  selectedContact,
  selectedProperty,
  value,
  onChange,
  label = "Job Visit",
}: JobSelectProps) {
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<JobVisitOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ tenantId });
    if (selectedContact) params.set("contactId", selectedContact.id);
    if (selectedProperty) params.set("propertyId", selectedProperty.id);
    if (search.trim()) params.set("q", search.trim());

    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    fetch(`${apiUrl}/jobs/visits-for-invoice?${params}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: JobVisitOption[]) => setOptions(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [tenantId, selectedContact?.id, selectedProperty?.id, search]);

  const displayLabel = value
    ? `${formatDate(value.startsAt)} · ${value.property?.address || "—"}`
    : "Select completed visit";

  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div className="mt-1 w-full rounded-md border px-3 py-2 text-sm cursor-pointer">
            {displayLabel}
          </div>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-[500px]">
          <Command>
            <CommandInput
              placeholder="Search by address, service or contact…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              {loading && (
                <div className="py-2 text-xs text-center text-muted-foreground">Loading…</div>
              )}
              <CommandEmpty>No completed visits without invoice found.</CommandEmpty>
              <CommandGroup>
                {options.map((v) => (
                  <CommandItem
                    key={v.id}
                    value={v.id}
                    onSelect={() => {
                      onChange(v);
                      setOpen(false);
                    }}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-sm">
                        {formatDate(v.startsAt)}
                        {v.jobType && <span className="ml-2 text-xs text-muted-foreground">· {v.jobType}</span>}
                      </span>
                      {v.property && (
                        <span className="text-xs text-muted-foreground">
                          {v.property.address}
                        </span>
                      )}
                      {v.contact && (
                        <span className="text-[11px] text-muted-foreground">
                          {v.contact.name}{v.contact.email && ` · ${v.contact.email}`}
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
