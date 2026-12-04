import { useState } from 'react'
import { SKILL_CATEGORIES } from '../data/skillCategories.js'
import { SKILL_FIELD_LIMITS, validateSkillForm } from '../firebase/skillService.js'

const EMPTY_SKILL = { title: '', description: '', category: '' }

function getSubmissionErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied this change. Confirm the latest skill rules are deployed and the listing is still pending.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Unable to save this skill. Please try again.'
}

export default function SkillForm({
  initialValues = EMPTY_SKILL,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(() => ({ ...EMPTY_SKILL, ...initialValues }))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationErrors = validateSkillForm(form)
    setErrors(validationErrors)
    setFormError('')
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await onSubmit(form)
    } catch (error) {
      setFormError(getSubmissionErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="skill-form" onSubmit={handleSubmit} noValidate>
      <label className={`skill-form__field${errors.title ? ' skill-form__field--error' : ''}`}>
        <span>Skill title</span>
        <input
          name="title"
          value={form.title}
          onChange={updateField}
          minLength={SKILL_FIELD_LIMITS.titleMin}
          maxLength={SKILL_FIELD_LIMITS.titleMax}
          required
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'skill-title-hint skill-title-error' : 'skill-title-hint'}
        />
        <small id="skill-title-hint">{SKILL_FIELD_LIMITS.titleMin}-{SKILL_FIELD_LIMITS.titleMax} characters</small>
        {errors.title && <span className="skill-form__error" id="skill-title-error">{errors.title}</span>}
      </label>

      <label className={`skill-form__field${errors.description ? ' skill-form__field--error' : ''}`}>
        <span>Description</span>
        <textarea
          name="description"
          value={form.description}
          onChange={updateField}
          minLength={SKILL_FIELD_LIMITS.descriptionMin}
          maxLength={SKILL_FIELD_LIMITS.descriptionMax}
          rows={5}
          required
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'skill-description-hint skill-description-error' : 'skill-description-hint'}
        />
        <small id="skill-description-hint">{SKILL_FIELD_LIMITS.descriptionMin}-{SKILL_FIELD_LIMITS.descriptionMax} characters. Explain what you can help classmates learn.</small>
        {errors.description && <span className="skill-form__error" id="skill-description-error">{errors.description}</span>}
      </label>

      <label className={`skill-form__field${errors.category ? ' skill-form__field--error' : ''}`}>
        <span>Category</span>
        <select
          name="category"
          value={form.category}
          onChange={updateField}
          required
          aria-invalid={Boolean(errors.category)}
          aria-describedby={errors.category ? 'skill-category-error' : undefined}
        >
          <option value="">Choose a category</option>
          {SKILL_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        {errors.category && <span className="skill-form__error" id="skill-category-error">{errors.category}</span>}
      </label>

      {formError && <p className="skill-form__notice skill-form__notice--error" role="alert">{formError}</p>}
      <div className="skill-form__actions">
        {onCancel && (
          <button className="button button--outline" type="button" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </button>
        )}
        <button className="button button--primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
