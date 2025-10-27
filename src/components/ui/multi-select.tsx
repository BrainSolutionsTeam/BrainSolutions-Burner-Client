import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface MultiSelectProps {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  formatLabel?: (value: string) => string;
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "Select...",
  formatLabel = (value) => value,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);

  const handleSelectAll = () => {
    if (selected.length === options.length) {
      onChange([]);
    } else {
      onChange([...options]);
    }
  };

  const handleToggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const getDisplayText = () => {
    if (selected.length === 0) return placeholder;
    if (selected.length === 1) return formatLabel(selected[0]);
    return `${selected.length} selected`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {getDisplayText()}
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-popover z-[9999]" align="start">
        <div className="max-h-[300px] overflow-y-auto p-2 bg-popover">
          <div className="flex items-center space-x-2 px-2 py-2 border-b mb-1">
            <Checkbox
              id="select-all"
              checked={selected.length === options.length && options.length > 0}
              onCheckedChange={handleSelectAll}
            />
            <label
              htmlFor="select-all"
              className="text-sm font-medium cursor-pointer flex-1"
            >
              Select all
            </label>
          </div>
          {options.map((option) => (
            <div
              key={option}
              className="flex items-center space-x-2 px-2 py-2 hover:bg-accent rounded-sm cursor-pointer"
              onClick={() => handleToggle(option)}
            >
              <Checkbox
                id={option}
                checked={selected.includes(option)}
                onCheckedChange={() => handleToggle(option)}
              />
              <label
                htmlFor={option}
                className="text-sm cursor-pointer flex-1"
              >
                {formatLabel(option)}
              </label>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
