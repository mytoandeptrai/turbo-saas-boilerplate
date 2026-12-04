import { Button } from '@workspace/ui/components/button'
import Link from 'next/link'

import { BackButton } from '@/components/back-button'
import { appPaths } from '@/config/app-paths'
import { NO_INDEX } from '@/lib/seo/site'

import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Không tìm thấy trang', ...NO_INDEX }

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="max-w-md space-y-8">
        {/* Large decorative background number */}
        <div className="relative select-none">
          <span className="text-[160px] leading-none font-black tracking-tighter text-muted-foreground/10">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="space-y-2">
              <p className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
                Không tìm thấy trang
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-balance text-foreground">
                Trang này không tồn tại
              </h1>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-pretty text-muted-foreground">
          Trang bạn tìm không tồn tại hoặc đã được chuyển đi. Hãy kiểm tra lại đường dẫn, hoặc xem
          danh sách học bổng và lộ trình visa.
        </p>

        {/* Actions */}
        <div className="flex justify-center gap-3">
          <Button render={<Link href={appPaths.home.href} />} nativeButton={false}>
            Về trang chủ
          </Button>
          <Button
            render={<Link href={appPaths.scholarships.href} />}
            nativeButton={false}
            variant="outline"
          >
            Học bổng
          </Button>
          <Button
            render={<Link href={appPaths.visaPathways.href} />}
            nativeButton={false}
            variant="outline"
          >
            Lộ trình visa
          </Button>
          <BackButton />
        </div>
      </div>
    </div>
  )
}
