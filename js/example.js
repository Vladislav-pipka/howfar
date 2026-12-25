// A real answer of the GradBuddy Plan API, saved on 26 December 2026. It is shown only when the API cannot be reached,
// and the page says so. Request: University of Minnesota, Economics, family income $48,000, help $200 a month,
// 8 hours of work a week at $12.
export const EXAMPLE = {
  person: {
    major: 'Economics', tuition: 18975, room_and_board: 15273, other_expenses: 3693, graduation_time: 4, tuition_increase_rate: 0.033,
    scholarships: [{ name: 'Estimated Financial Aid & Scholarships', amount: 26279, is_recurring: true }],
  },
  context: { college_name: 'University of Minnesota-Twin Cities' },
  explanation: {
    title: 'Borrow $21,036. Repay $22,934 after you graduate. Debt-free by 2033.',
    lead: 'We suggest you pay ~$1,240 a month, which is more than the ~$250 minimum, and raise it as your pay grows. That saves $6,747.',
  },
};
