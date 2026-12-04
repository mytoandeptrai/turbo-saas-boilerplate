import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { useStudentProfile } from '@/features/scholarships/hooks/use-student-profile'
import { renderWithProviders } from '@/testing/render'

import { ProfileMatcherSheet } from './profile-matcher-sheet'

function ProfileQuery() {
  const { query } = useStudentProfile()
  return <output>{JSON.stringify(query)}</output>
}

describe('profileMatcherSheet', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('stores GPA on the chosen scale and IELTS for matching', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <>
        <ProfileMatcherSheet />
        <ProfileQuery />
      </>,
    )

    await user.click(screen.getByRole('button', { name: /so khớp hồ sơ của tôi/i }))
    await user.click(await screen.findByRole('button', { name: 'Thang 10' }))
    await user.type(screen.getByLabelText('GPA'), '8.2')
    await user.type(screen.getByLabelText(/ielts/i), '6.5')
    await user.click(screen.getByRole('button', { name: /^so khớp hồ sơ$/i }))

    expect(await screen.findByRole('button', { name: /GPA 8.2\/10 · IELTS 6.5/ })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(
      JSON.stringify({ gpa: 8.2, gpaScale: 10, ielts: 6.5 }),
    )
  })

  it('stores TOEFL and work experience for matching', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <>
        <ProfileMatcherSheet />
        <ProfileQuery />
      </>,
    )

    await user.click(screen.getByRole('button', { name: /so khớp hồ sơ của tôi/i }))
    await user.type(await screen.findByLabelText(/toefl/i), '95')
    await user.type(screen.getByLabelText(/kinh nghiệm/i), '3')
    await user.click(screen.getByRole('button', { name: /^so khớp hồ sơ$/i }))

    expect(await screen.findByRole('button', { name: /TOEFL 95 · 3 năm KN/ })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(
      JSON.stringify({ toefl: 95, workExpYears: 3 }),
    )
  })

  it('does not save a GPA above the chosen scale', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ProfileMatcherSheet />)

    await user.click(screen.getByRole('button', { name: /so khớp hồ sơ của tôi/i }))
    await user.type(await screen.findByLabelText('GPA'), '8.2')
    await user.click(screen.getByRole('button', { name: /^so khớp hồ sơ$/i }))

    expect(screen.getByLabelText('GPA')).toBeInvalid()
    expect(localStorage.length).toBe(0)
  })

  it('stores what the student wants to study without changing the match query', async () => {
    const user = userEvent.setup()
    function Preferences() {
      const { profile, hasPreferences, query } = useStudentProfile()
      return (
        <output>{JSON.stringify({ fields: profile.fieldsOfStudy, hasPreferences, query })}</output>
      )
    }
    renderWithProviders(
      <>
        <ProfileMatcherSheet />
        <Preferences />
      </>,
    )

    await user.click(screen.getByRole('button', { name: /so khớp hồ sơ của tôi/i }))
    await user.click(await screen.findByRole('button', { name: /ngành học/i }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /công nghệ thông tin/i }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: /^so khớp hồ sơ$/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      JSON.stringify({ fields: ['IT'], hasPreferences: true, query: {} }),
    )
  })
})
