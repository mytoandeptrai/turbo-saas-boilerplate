'use client'

import { Button } from '@workspace/ui/components/button'
import { Checkbox } from '@workspace/ui/components/checkbox'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'

import { FacetFilter } from '@/features/scholarships/components/facet-filter'
import { countryName } from '@/features/scholarships/format'
import {
  EDUCATION_LABELS,
  IELTS_BANDS,
  MAX_AGE,
  MIN_AGE,
  parseVnd,
  VISA_COUNTRY_CODES,
} from '@/features/visa-pathways/format'

import type { EducationLevel } from '@/features/visa-pathways/format'

export interface VisaFilters {
  /** Null until the applicant moves the slider */
  age: number | null
  ielts: number | null
  educationLevel: EducationLevel | null
  availableFundsVnd: number | undefined
  countries: string[]
  includeOutOfReach: boolean
}

export const EMPTY_FILTERS: VisaFilters = {
  age: null,
  ielts: null,
  educationLevel: null,
  availableFundsVnd: undefined,
  countries: [],
  includeOutOfReach: false,
}

const ANY = 'ANY'
const COUNTRY_OPTIONS = VISA_COUNTRY_CODES.map((code) => ({
  value: code as string,
  label: countryName(code),
}))
const IELTS_ITEMS = [
  { value: ANY, label: 'Chưa chọn' },
  ...IELTS_BANDS.map((band) => ({ value: String(band), label: `IELTS ${band.toFixed(1)}` })),
]
const EDUCATION_ITEMS = [
  { value: ANY, label: 'Chưa chọn' },
  ...(Object.keys(EDUCATION_LABELS) as EducationLevel[]).map((value) => ({
    value: value as string,
    label: EDUCATION_LABELS[value],
  })),
]

interface VisaFiltersPanelProps {
  filters: VisaFilters
  onChange: (filters: VisaFilters) => void
}

export function VisaFiltersPanel({ filters, onChange }: VisaFiltersPanelProps) {
  function patch(values: Partial<VisaFilters>) {
    onChange({ ...filters, ...values })
  }
  const hasProfile =
    filters.age !== null ||
    filters.ielts !== null ||
    filters.educationLevel !== null ||
    filters.availableFundsVnd !== undefined

  return (
    <section
      aria-label="Bộ lọc"
      className="grid gap-4 rounded-lg border border-stone-200 bg-[#FAF9F6] p-4 md:grid-cols-2 xl:grid-cols-4"
    >
      <div className="space-y-2">
        <Label htmlFor="visa-age" className="text-slate-700">
          Tuổi:{' '}
          <span className="font-semibold text-slate-900">
            {filters.age === null ? 'chưa chọn' : filters.age}
          </span>
        </Label>
        <input
          id="visa-age"
          type="range"
          min={MIN_AGE}
          max={MAX_AGE}
          step={1}
          value={filters.age ?? MIN_AGE}
          onChange={(event) => patch({ age: Number(event.target.value) })}
          className="w-full accent-slate-900"
        />
        <div className="flex justify-between text-xs text-slate-500">
          <span>{MIN_AGE}</span>
          <span>{MAX_AGE}</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-slate-700">Trình độ tiếng Anh</Label>
        <Select
          items={IELTS_ITEMS}
          value={filters.ielts === null ? ANY : String(filters.ielts)}
          onValueChange={(value) =>
            patch({ ielts: !value || value === ANY ? null : Number(value) })
          }
        >
          <SelectTrigger aria-label="Trình độ tiếng Anh" className="w-full bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {IELTS_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-slate-700">Học vấn cao nhất</Label>
        <Select
          items={EDUCATION_ITEMS}
          value={filters.educationLevel ?? ANY}
          onValueChange={(value) =>
            patch({ educationLevel: !value || value === ANY ? null : (value as EducationLevel) })
          }
        >
          <SelectTrigger aria-label="Học vấn cao nhất" className="w-full bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EDUCATION_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="visa-funds" className="text-slate-700">
          Số tiền hiện có (VND)
        </Label>
        <Input
          id="visa-funds"
          inputMode="numeric"
          placeholder="vd. 150,000,000"
          value={filters.availableFundsVnd?.toLocaleString('en-US') ?? ''}
          onChange={(event) => patch({ availableFundsVnd: parseVnd(event.target.value) })}
          className="bg-white"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
        <FacetFilter
          label="Quốc gia mong muốn"
          options={COUNTRY_OPTIONS}
          selected={filters.countries}
          onChange={(countries) => patch({ countries })}
        />
        <div className="flex items-center gap-2">
          <Checkbox
            id="visa-out-of-reach"
            checked={hasProfile && filters.includeOutOfReach}
            disabled={!hasProfile}
            onCheckedChange={(checked: boolean) => patch({ includeOutOfReach: checked })}
          />
          <Label htmlFor="visa-out-of-reach" className="text-sm font-normal text-slate-700">
            Hiện cả lộ trình tôi chưa đủ điều kiện, kèm lý do
          </Label>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          Xoá bộ lọc
        </Button>
      </div>
    </section>
  )
}
