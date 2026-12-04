'use client'

import { Button } from '@workspace/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu'
import { ChevronDownIcon } from 'lucide-react'

interface FacetFilterProps<TValue extends string> {
  label: string
  options: { value: TValue; label: string }[]
  selected: TValue[]
  onChange: (selected: TValue[]) => void
}

/** Multi-select dropdown for one directory facet (country, degree, funding). */
export function FacetFilter<TValue extends string>({
  label,
  options,
  selected,
  onChange,
}: FacetFilterProps<TValue>) {
  function toggle(value: TValue, checked: boolean) {
    onChange(checked ? [...selected, value] : selected.filter((item) => item !== value))
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="sm" className="border-stone-200 bg-white text-slate-700">
            {label}
            {selected.length > 0 && (
              <span className="rounded bg-slate-900 px-1.5 text-xs text-white">
                {selected.length}
              </span>
            )}
            <ChevronDownIcon className="size-3.5 opacity-60" />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="max-h-80 w-52">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={selected.includes(option.value)}
            closeOnClick={false}
            onCheckedChange={(checked) => toggle(option.value, checked)}
          >
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
