import { useId, useState } from 'react'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import {
  createHelpRequest,
  validateHelpRequest,
} from '../firebase/helpRequestService.js'

function getErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied this request. Confirm the latest rules are deployed and try again.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while sending your request.'
}

export default function HelpRequestForm({ helperUid, skillId = '', skillTitle, onClose }) {
  const { user } = useFirebaseAuth()
  const formId = useId()
  const [form, setForm] = useState({ title: '', description: '' })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [success, setSuccess] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setErrorMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationErrors = validateHelpRequest(form)
    setErrors(validationErrors)
    setErrorMessage('')
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await createHelpRequest(user, { ...form, helperUid, skillId })
      setSuccess(true)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="inline-form-success" role="status">
        <p>Your help request was sent. You can follow its status from your dashboard.</p>
        <button className="button button--outline button--small" type="button" onClick={onClose}>Close</button>
      </div>
    )
  }

  const titleId = `${formId}-title`
  const descriptionId = `${formId}-description`

  return (
    <form className="inline-form help-request-form" onSubmit={handleSubmit} noValidate>
      <div className="inline-form__heading">
        <div>
          <strong>Request help{skillTitle ? ` with ${skillTitle}` : ''}</strong>
          <p>Describe what you would like to learn or work through together.</p>
        </div>
        <button className="inline-form__close" type="button" onClick={onClose} aria-label="Close help request form">×</button>
      </div>
      <div className="field">
        <label htmlFor={titleId}>Request title</label>
        <input
          id={titleId}
          name="title"
          value={form.title}
          onChange={updateField}
          minLength={3}
          maxLength={100}
          required
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${titleId}-error` : undefined}
          disabled={isSubmitting}
        />
        {errors.title && <span className="field-error" id={`${titleId}-error`}>{errors.title}</span>}
      </div>
      <div className="field">
        <label htmlFor={descriptionId}>What would you like help with?</label>
        <textarea
          id={descriptionId}
          name="description"
          value={form.description}
          onChange={updateField}
          minLength={10}
          maxLength={600}
          rows={4}
          required
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? `${descriptionId}-error` : undefined}
          disabled={isSubmitting}
        />
        <small>{form.description.length}/600 characters</small>
        {errors.description && <span className="field-error" id={`${descriptionId}-error`}>{errors.description}</span>}
      </div>
      {errorMessage && <p className="form-message form-message--error" role="alert">{errorMessage}</p>}
      <div className="inline-form__actions">
        <button className="button button--primary button--small" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending...' : 'Send request'}
        </button>
        <button className="button button--outline button--small" type="button" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}
