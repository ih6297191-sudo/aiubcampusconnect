export const PROFILE_FIELD_LIMITS = Object.freeze({
  displayName: 80,
  department: 120,
  academicYear: 40,
  listItems: 20,
  listItemLength: 120,
})

export function createInitialUserProfile(user) {
  const displayName = typeof user.displayName === 'string' ? user.displayName.trim() : ''
  const emailName = typeof user.email === 'string' ? user.email.split('@')[0].trim() : ''
  const preferredName = (displayName.length >= 2 ? displayName : emailName).slice(
    0,
    PROFILE_FIELD_LIMITS.displayName,
  )

  return {
    displayName: preferredName.length >= 2 ? preferredName : 'AIUB Student',
    department: '',
    academicYear: '',
    learningGoals: [],
    offeredSkills: [],
    published: false,
  }
}

function listToText(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === 'string').join('\n')
    : ''
}

export function getProfileFormValues(profile) {
  return {
    displayName: typeof profile.displayName === 'string' ? profile.displayName : '',
    department: typeof profile.department === 'string' ? profile.department : '',
    academicYear: typeof profile.academicYear === 'string' ? profile.academicYear : '',
    learningGoals: listToText(profile.learningGoals),
    offeredSkills: listToText(profile.offeredSkills),
    published: profile.published === true,
  }
}

function textToList(value) {
  if (typeof value !== 'string' || value.length === 0) return []
  return value.split(/\r?\n/).map((item) => item.trim())
}

export function profileFormToData(form) {
  return {
    displayName: typeof form.displayName === 'string' ? form.displayName.trim() : '',
    department: typeof form.department === 'string' ? form.department.trim() : '',
    academicYear: typeof form.academicYear === 'string' ? form.academicYear.trim() : '',
    learningGoals: textToList(form.learningGoals),
    offeredSkills: textToList(form.offeredSkills),
    published: form.published === true,
  }
}

export function validateProfileData(profile) {
  const errors = {}
  const rawDisplayName = typeof profile.displayName === 'string' ? profile.displayName : ''
  const displayName = rawDisplayName.trim()

  if (rawDisplayName !== displayName
    || displayName.length < 2
    || displayName.length > PROFILE_FIELD_LIMITS.displayName) {
    errors.displayName = `Enter a name between 2 and ${PROFILE_FIELD_LIMITS.displayName} characters.`
  }
  if (typeof profile.department !== 'string'
    || profile.department.length > PROFILE_FIELD_LIMITS.department
    || (profile.department.length > 0 && !profile.department.trim())) {
    errors.department = `Department must be ${PROFILE_FIELD_LIMITS.department} characters or fewer.`
  }
  if (typeof profile.academicYear !== 'string'
    || profile.academicYear.length > PROFILE_FIELD_LIMITS.academicYear
    || (profile.academicYear.length > 0 && !profile.academicYear.trim())) {
    errors.academicYear = `Academic year must be ${PROFILE_FIELD_LIMITS.academicYear} characters or fewer.`
  }

  for (const field of ['learningGoals', 'offeredSkills']) {
    const values = profile[field]
    if (!Array.isArray(values) || values.length > PROFILE_FIELD_LIMITS.listItems) {
      errors[field] = `Add no more than ${PROFILE_FIELD_LIMITS.listItems} items.`
    } else if (values.some((value) => typeof value !== 'string'
      || value !== value.trim()
      || value.length === 0
      || value.length > PROFILE_FIELD_LIMITS.listItemLength)) {
      errors[field] = `Each item must contain text and be no more than ${PROFILE_FIELD_LIMITS.listItemLength} characters.`
    }
  }

  if (profile.published !== undefined && typeof profile.published !== 'boolean') {
    errors.published = 'Choose whether your profile is visible in Explore.'
  }

  return errors
}

export function normalizeProfileData(profile) {
  const errors = validateProfileData(profile)
  if (Object.keys(errors).length > 0) {
    throw new Error('Profile details are invalid. Review the highlighted fields.')
  }

  return {
    displayName: profile.displayName.trim(),
    department: profile.department.trim(),
    academicYear: profile.academicYear.trim(),
    learningGoals: profile.learningGoals.map((item) => item.trim()),
    offeredSkills: profile.offeredSkills.map((item) => item.trim()),
    published: profile.published === true,
  }
}

export function getProfileInitials(displayName) {
  const initials = typeof displayName === 'string'
    ? displayName.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('')
    : ''
  return initials.toUpperCase() || 'AI'
}
