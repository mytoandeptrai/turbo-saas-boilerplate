'use client'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Label } from '@workspace/ui/components/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@workspace/ui/components/sheet'
import { UserRoundSearchIcon } from 'lucide-react'
import { useState } from 'react'

import { MatchCategoryBadge } from '@/features/scholarships/components/scholarship-badges'
import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'

import type { StudentProfile } from '@/features/scholarships/hooks/use-student-profile'

function toNumber(value: string, max: number): number | undefined {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max ? parsed : undefined
}

function ProfileForm({ initial, onDone }: { initial: StudentProfile; onDone: () => void }) {
  const { setProfile } = useStudentProfile()
  const [gpa, setGpa] = useState(initial.gpa?.toString() ?? '')
  const [gpaScale, setGpaScale] = useState<4 | 10>(initial.gpaScale)
  const [ielts, setIelts] = useState(initial.ielts?.toString() ?? '')

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setProfile({ gpa: toNumber(gpa, gpaScale), gpaScale, ielts: toNumber(ielts, 9) })
    onDone()
  }

  function handleClear() {
    setProfile(null)
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6 px-4">
      <div className="space-y-2">
        <Label htmlFor="profile-gpa">GPA</Label>
        <div className="flex gap-2">
          <Input
            id="profile-gpa"
            type="number"
            inputMode="decimal"
            min={0}
            max={gpaScale}
            step="0.01"
            placeholder={gpaScale === 4 ? 'e.g. 3.4' : 'e.g. 8.2'}
            value={gpa}
            onChange={(event) => setGpa(event.target.value)}
          />
          <div className="flex shrink-0 rounded-md border border-stone-200 p-0.5" role="group">
            {([4, 10] as const).map((scale) => (
              <Button
                key={scale}
                type="button"
                size="sm"
                variant={gpaScale === scale ? 'default' : 'ghost'}
                aria-pressed={gpaScale === scale}
                onClick={() => setGpaScale(scale)}
              >
                {scale}-scale
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-ielts">IELTS overall band</Label>
        <Input
          id="profile-ielts"
          type="number"
          inputMode="decimal"
          min={0}
          max={9}
          step="0.5"
          placeholder="e.g. 6.5"
          value={ielts}
          onChange={(event) => setIelts(event.target.value)}
        />
      </div>

      <dl className="space-y-3 rounded-lg border border-stone-200 bg-[#FAF9F6] p-4 text-sm text-slate-700">
        <div className="flex items-start gap-3">
          <dt className="w-16 shrink-0">
            <MatchCategoryBadge category="SAFETY" />
          </dt>
          <dd>You meet or exceed every stated GPA and IELTS requirement.</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="w-16 shrink-0">
            <MatchCategoryBadge category="TARGET" />
          </dt>
          <dd>You are just under a threshold; a strong application can close the gap.</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="w-16 shrink-0">
            <MatchCategoryBadge category="REACH" />
          </dt>
          <dd>Well below a requirement; improve your profile before applying.</dd>
        </div>
      </dl>

      <SheetFooter className="mt-auto px-0">
        <Button type="submit">Match my profile</Button>
        <Button type="button" variant="outline" onClick={handleClear}>
          Clear profile
        </Button>
      </SheetFooter>
    </form>
  )
}

export function ProfileMatcherSheet() {
  const [open, setOpen] = useState(false)
  const { profile, hasProfile } = useStudentProfile()

  const summary = [
    profile.gpa !== undefined && `GPA ${profile.gpa}/${profile.gpaScale}`,
    profile.ielts !== undefined && `IELTS ${profile.ielts}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant={hasProfile ? 'outline' : 'default'} size="sm">
            <UserRoundSearchIcon className="size-4" />
            {hasProfile ? summary : 'Match my profile'}
          </Button>
        }
      />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Student profile</SheetTitle>
          <SheetDescription>
            Enter your GPA and IELTS score to sort every result into Safety, Target or Reach.
          </SheetDescription>
        </SheetHeader>
        {open && <ProfileForm initial={profile} onDone={() => setOpen(false)} />}
      </SheetContent>
    </Sheet>
  )
}
