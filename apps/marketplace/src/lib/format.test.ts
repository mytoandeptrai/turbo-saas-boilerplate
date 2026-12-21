import { describe, expect, it } from 'vitest'

import { formatBps, formatTtl, formatUsdc, shorten, toDecimal, toInputAmount } from './format'

describe('format', () => {
  it('formats base units without floating point loss', () => {
    expect(formatUsdc('50000')).toBe('0.05 USDC')
    expect(formatUsdc('5000')).toBe('0.005 USDC')
    expect(formatUsdc('9500000')).toBe('9.50 USDC')
    expect(formatUsdc('1234567890123')).toBe('1,234,567.890123 USDC')
    expect(formatUsdc('-18000')).toBe('-0.018 USDC')
    expect(formatUsdc('0')).toBe('0.00 USDC')
  })

  it('round-trips amounts into form inputs', () => {
    expect(toInputAmount('1250000000')).toBe('1250')
    expect(toInputAmount('20000')).toBe('0.02')
    expect(toDecimal(1n)).toBe('0.000001')
  })

  it('formats rates, durations and addresses', () => {
    expect(formatBps(200)).toBe('2%')
    expect(formatBps(50)).toBe('0.50%')
    expect(formatTtl(30)).toBe('30s')
    expect(formatTtl(3600)).toBe('1h')
    expect(formatTtl(604_800)).toBe('7d')
    expect(shorten('0x04ec00cdffa40acb638383b5bd831f0c87c9a84c')).toBe('0x04ec…a84c')
  })
})
