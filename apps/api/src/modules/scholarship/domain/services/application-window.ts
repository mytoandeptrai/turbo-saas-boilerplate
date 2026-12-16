import { ApplicationStatus } from '@/modules/scholarship/domain/enums/application-status.enum'

const DAY_MS = 24 * 60 * 60 * 1000
/** A deadline this close flips an open window to "approaching deadline". */
export const APPROACHING_DEADLINE_DAYS = 30

interface ApplicationWindow {
  applicationStart: Date | null
  deadline: Date | null
}

/**
 * Status of an application window at `now`.
 *
 * The deadline day itself is still open. A window that has not started yet
 * is closed; one without a deadline is open once it has started.
 */
export function applicationStatusAt(window: ApplicationWindow, now: Date): ApplicationStatus {
  if (window.applicationStart && now.getTime() < window.applicationStart.getTime()) {
    return ApplicationStatus.CLOSED
  }
  if (!window.deadline) return ApplicationStatus.OPEN

  const deadlineEnd = window.deadline.getTime() + DAY_MS
  if (now.getTime() >= deadlineEnd) return ApplicationStatus.CLOSED

  const daysLeft = (deadlineEnd - now.getTime()) / DAY_MS
  return daysLeft <= APPROACHING_DEADLINE_DAYS
    ? ApplicationStatus.APPROACHING_DEADLINE
    : ApplicationStatus.OPEN
}
