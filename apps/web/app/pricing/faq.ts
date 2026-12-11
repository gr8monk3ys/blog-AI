// The pricing page's FAQ. It lives outside the client component so the server
// page can describe the same questions to search engines (FAQPage JSON-LD).
export const PRICING_FAQ = [
  {
    q: 'Can I upgrade or downgrade anytime?',
    a: 'Yes, you can change your plan at any time. When upgrading, you will get immediate access to the new features. When downgrading, the change will take effect at the end of your current billing period.',
  },
  {
    q: 'How should I choose between Starter and Pro?',
    a: 'Choose Starter if one person is running the content workflow and mostly needs more volume and exports. Choose Pro if you need brand voice controls, bulk generation, and enough capacity for a recurring team workflow.',
  },
  {
    q: 'What happens when I reach my limit?',
    a: 'When you hit your daily or monthly limit, new generations stop until the limit resets or you upgrade. That makes plan limits a real workflow boundary, not just a billing detail.',
  },
  {
    q: 'Do unused generations roll over?',
    a: 'No. Limits reset on the normal schedule for your plan, so the right way to buy is based on your steady publishing volume, not occasional spikes.',
  },
  {
    q: 'Why is Business not listed here?',
    a: 'Business stays off the public pricing page until the team and admin surface is strong enough to support it. The current public plans are the ones we are ready to sell confidently.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept major credit cards through Stripe checkout.',
  },
] as const
