export const documents = [
  ['returns.md','Returns are accepted within thirty days of delivery. Keep the receipt and original packaging.'],
  ['delivery.md','Standard delivery takes five days. Express shipping takes two days.'],
  ['refunds.md','Refunds reach your bank within seven days after approval.']
]
export const trips = [[2,0],[4,0],[7,1],[9,1],[3,0],[8,1]]

export const fraudFixture = {
  transaction: { id: 'TX-DEMO-1042', account: 'CARD-DEMO-17', amount: 480, currency: 'USD', attemptsLastHour: 4 },
  history: { usualAmount: 85, usualAttemptsPerHour: 1 },
  policy: {
    id: 'DEMO-POL-04',
    title: 'Card activity review',
    excerpt: 'Unusual spend together with repeated attempts warrants analyst review. These signals alone do not establish fraud.',
  },
} as const
