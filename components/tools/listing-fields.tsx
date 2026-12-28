"use client";

import { TOOL_CATEGORIES, type ToolCategory } from "@/lib/categories";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export type ListingFormValues = {
  name: string;
  category: ToolCategory;
  condition: string;
  description: string;
  available: boolean;
};

export function ListingFields({
  values,
  onChange,
  showAvailability = false,
}: {
  values: ListingFormValues;
  onChange: (values: ListingFormValues) => void;
  showAvailability?: boolean;
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="tool-name">Name</Label>
        <Input
          id="tool-name"
          value={values.name}
          maxLength={80}
          onChange={(event) => onChange({ ...values, name: event.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label>Category</Label>
        <Select
          value={values.category}
          onValueChange={(category) =>
            onChange({ ...values, category: category as ToolCategory })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TOOL_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category} className="capitalize">
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="tool-condition">Condition</Label>
        <Input
          id="tool-condition"
          value={values.condition}
          maxLength={40}
          onChange={(event) =>
            onChange({ ...values, condition: event.target.value })
          }
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="tool-description">Description</Label>
        <Textarea
          id="tool-description"
          value={values.description}
          maxLength={500}
          onChange={(event) =>
            onChange({ ...values, description: event.target.value })
          }
        />
      </div>
      {showAvailability ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={values.available}
            onChange={(event) =>
              onChange({ ...values, available: event.target.checked })
            }
          />
          Listed on the board
        </label>
      ) : null}
    </div>
  );
}
