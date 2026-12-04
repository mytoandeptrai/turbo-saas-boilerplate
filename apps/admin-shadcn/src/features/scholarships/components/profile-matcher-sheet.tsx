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

import { FacetFilter } from '@/features/scholarships/components/facet-filter'
import { MatchCategoryBadge } from '@/features/scholarships/components/scholarship-badges'
import {
  COUNTRY_OPTIONS,
  DEGREE_OPTIONS,
  FIELD_OPTIONS,
} from '@/features/scholarships/facet-options'
import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'

import type { StudentProfile } from '@/features/scholarships/hooks/use-student-profile'

function toNumber(value: string, max: number): number | undefined {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max ? parsed : undefined
}

function toAge(value: string): number | undefined {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed >= 15 && parsed <= 80 ? parsed : undefined
}

function ProfileForm({ initial, onDone }: { initial: StudentProfile; onDone: () => void }) {
  const { setProfile } = useStudentProfile()
  const [gpa, setGpa] = useState(initial.gpa?.toString() ?? '')
  const [gpaScale, setGpaScale] = useState<4 | 10>(initial.gpaScale)
  const [ielts, setIelts] = useState(initial.ielts?.toString() ?? '')
  const [toefl, setToefl] = useState(initial.toefl?.toString() ?? '')
  const [workExpYears, setWorkExpYears] = useState(initial.workExpYears?.toString() ?? '')
  const [age, setAge] = useState(initial.age?.toString() ?? '')
  const [countryCodes, setCountryCodes] = useState(initial.countryCodes)
  const [degreeLevels, setDegreeLevels] = useState(initial.degreeLevels)
  const [fieldsOfStudy, setFieldsOfStudy] = useState(initial.fieldsOfStudy)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setProfile({
      gpa: toNumber(gpa, gpaScale),
      gpaScale,
      ielts: toNumber(ielts, 9),
      toefl: toNumber(toefl, 120),
      workExpYears: toNumber(workExpYears, 50),
      age: toAge(age),
      countryCodes,
      degreeLevels,
      fieldsOfStudy,
    })
    onDone()
  }

  function handleClear() {
    setProfile(null)
    onDone()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4"
    >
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
            placeholder={gpaScale === 4 ? 'vd. 3.4' : 'vd. 8.2'}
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
                Thang {scale}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="profile-ielts">Điểm IELTS tổng</Label>
          <Input
            id="profile-ielts"
            type="number"
            inputMode="decimal"
            min={0}
            max={9}
            step="0.5"
            placeholder="vd. 6.5"
            value={ielts}
            onChange={(event) => setIelts(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-toefl">Điểm TOEFL iBT</Label>
          <Input
            id="profile-toefl"
            type="number"
            inputMode="numeric"
            min={0}
            max={120}
            step="1"
            placeholder="vd. 90"
            value={toefl}
            onChange={(event) => setToefl(event.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-work-exp">Số năm kinh nghiệm làm việc</Label>
        <Input
          id="profile-work-exp"
          type="number"
          inputMode="decimal"
          min={0}
          max={50}
          step="any"
          placeholder="vd. 3"
          value={workExpYears}
          onChange={(event) => setWorkExpYears(event.target.value)}
        />
        <p className="text-xs text-slate-500">
          Tính thời gian đi làm toàn thời gian sau khi tốt nghiệp. Học bổng yêu cầu kinh nghiệm tối
          thiểu sẽ được so với số này; học bổng coi trọng kinh nghiệm sẽ ghi nhận đây là điểm cộng.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-age">Tuổi</Label>
        <Input
          id="profile-age"
          type="number"
          inputMode="numeric"
          min={15}
          max={80}
          step="1"
          placeholder="vd. 27"
          value={age}
          onChange={(event) => setAge(event.target.value)}
        />
        <p className="text-xs text-slate-500">
          Dùng cho học bổng có giới hạn tuổi. Mỗi học bổng tính tuổi tại một mốc riêng, hãy xem
          trang chính thức nếu bạn sát giới hạn.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Bạn muốn học gì, ở đâu?</p>
        <div className="flex flex-wrap gap-2">
          <FacetFilter
            label="Quốc gia"
            options={COUNTRY_OPTIONS}
            selected={countryCodes}
            onChange={setCountryCodes}
          />
          <FacetFilter
            label="Bậc học"
            options={DEGREE_OPTIONS}
            selected={degreeLevels}
            onChange={setDegreeLevels}
          />
          <FacetFilter
            label="Ngành học"
            options={FIELD_OPTIONS}
            selected={fieldsOfStudy}
            onChange={setFieldsOfStudy}
          />
        </div>
        <p className="text-xs text-slate-500">
          Không ảnh hưởng tới mức phù hợp. Bấm "Lọc theo hồ sơ" ở danh sách để chỉ xem học bổng và
          chương trình đúng lựa chọn này.
        </p>
      </div>

      <dl className="space-y-3 rounded-lg border border-stone-200 bg-[#FAF9F6] p-4 text-sm text-slate-700">
        <div className="flex items-start gap-3">
          <dt className="w-20 shrink-0">
            <MatchCategoryBadge category="SAFETY" />
          </dt>
          <dd>Bạn đạt hoặc vượt mọi yêu cầu về điểm, ngoại ngữ và kinh nghiệm được nêu.</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="w-20 shrink-0">
            <MatchCategoryBadge category="TARGET" />
          </dt>
          <dd>Bạn chỉ thiếu một chút so với ngưỡng; hồ sơ mạnh có thể bù lại.</dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="w-20 shrink-0">
            <MatchCategoryBadge category="REACH" />
          </dt>
          <dd>Còn cách xa một yêu cầu, hoặc chưa đủ số năm kinh nghiệm bắt buộc.</dd>
        </div>
      </dl>

      <SheetFooter className="mt-auto px-0">
        <Button type="submit">So khớp hồ sơ</Button>
        <Button type="button" variant="outline" onClick={handleClear}>
          Xoá hồ sơ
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
    profile.toefl !== undefined && `TOEFL ${profile.toefl}`,
    profile.workExpYears !== undefined && `${profile.workExpYears} năm KN`,
    profile.age !== undefined && `${profile.age} tuổi`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant={hasProfile ? 'outline' : 'default'} size="sm">
            <UserRoundSearchIcon className="size-4" />
            {hasProfile ? summary : 'So khớp hồ sơ của tôi'}
          </Button>
        }
      />
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Hồ sơ học sinh</SheetTitle>
          <SheetDescription>
            Nhập GPA, điểm ngoại ngữ và số năm kinh nghiệm để xếp mỗi kết quả vào nhóm An toàn, Vừa
            sức hoặc Thử thách.
          </SheetDescription>
        </SheetHeader>
        {open && <ProfileForm initial={profile} onDone={() => setOpen(false)} />}
      </SheetContent>
    </Sheet>
  )
}
