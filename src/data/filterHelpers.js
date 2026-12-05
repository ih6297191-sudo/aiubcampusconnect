export const EXPLORE_CATEGORIES = Object.freeze([
  'All',
  'Programming',
  'Mathematics',
  'Physics',
  'English',
  'Design',
  'Other',
])

export function filterHelpers(helpers, searchText, category) {
  const searchTerm = searchText.trim().toLowerCase()

  return helpers.filter((helper) => {
    const searchableText = [
      helper.name,
      helper.bio,
      helper.program,
      ...(Array.isArray(helper.skills) ? helper.skills : []),
    ]
      .filter((value) => typeof value === 'string')
      .join(' ')
      .toLowerCase()
    const matchesSearch = !searchTerm || searchableText.includes(searchTerm)
    const matchesCategory = category === 'All' || helper.categories.includes(category)
    return matchesSearch && matchesCategory
  })
}
