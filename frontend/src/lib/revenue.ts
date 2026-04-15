import type { PrimaryCategory } from '@/lib/api'

export const revenueModel = {
  convenienceFeePercent: 10,
  convenienceFeeCapInr: 2000,
  minimumB2bCommissionPercent: 5,
  b2bCommissionByCategory: {
    Concrete: 5,
    Metal: 5,
    'Bricks-Masonry': 5.5,
    Wood: 6,
    Mixed: 7,
    Other: 8,
  } as const,
} as const

export function calculateConvenienceFee(amountInr: number) {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return 0
  const computed = Math.round((amountInr * revenueModel.convenienceFeePercent) / 100)
  return Math.min(computed, revenueModel.convenienceFeeCapInr)
}

export function getB2bCommissionPercent(primaryCategory?: PrimaryCategory | string) {
  const categoryRate = primaryCategory
    ? revenueModel.b2bCommissionByCategory[
        primaryCategory as keyof typeof revenueModel.b2bCommissionByCategory
      ]
    : undefined
  return Math.max(
    revenueModel.minimumB2bCommissionPercent,
    Number(categoryRate ?? revenueModel.minimumB2bCommissionPercent)
  )
}

export function calculateB2bCommissionFee(amountInr: number, primaryCategory?: PrimaryCategory | string) {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return 0
  const percent = getB2bCommissionPercent(primaryCategory)
  return Math.round((amountInr * percent) / 100)
}

export function calculatePotentialPayout(input: {
  askingPriceInr: number
  primaryCategory?: PrimaryCategory | string
}) {
  const convenienceFee = calculateConvenienceFee(input.askingPriceInr)
  const b2bCommissionPercent = getB2bCommissionPercent(input.primaryCategory)
  const b2bCommissionFee = calculateB2bCommissionFee(input.askingPriceInr, input.primaryCategory)
  const totalFees = convenienceFee + b2bCommissionFee
  const sellerNet = Math.max(0, Math.round(input.askingPriceInr - totalFees))

  return {
    convenienceFee,
    b2bCommissionPercent,
    b2bCommissionFee,
    totalFees,
    sellerNet,
  }
}
