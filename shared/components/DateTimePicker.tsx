"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, Clock } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";

type Props = {
  value?: Date;
  onChange: (date: Date | undefined) => void;
};

export function DateTimePicker({ value, onChange }: Props) {
  const updateDate = (date: Date | undefined) => {
    if (!date) return;
    if (!value) return onChange(date);

    const updated = new Date(value);
    updated.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    onChange(updated);
  };

  const updateTime = (time: string) => {
    if (!value) return;

    const [h, m] = time.split(":").map(Number);
    const updated = new Date(value);
    updated.setHours(h);
    updated.setMinutes(m);
    onChange(updated);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {value ? format(value, "dd MMM yyyy, hh:mm a") : "Pick date & time"}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-4">
        <div className="flex gap-4 sp-datepicker">
          {/* Calendar */}
          <Calendar
            mode="single"
            selected={value}
            onSelect={updateDate}
            initialFocus
            // className="rounded-md border shadow-sm"
            captionLayout="dropdown"
          />
          {/* Time */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Time</label>

            <div className="relative">
              {/* <Clock className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" /> */}
              <input
                type="time"
                className="pl-4 pr-2 py-2 border rounded-md w-[140px]"
                value={value ? format(value, "HH:mm") : ""}
                onChange={(e) => updateTime(e.target.value)}
              />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
