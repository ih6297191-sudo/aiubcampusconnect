import { useId, useState } from 'react'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { REPORT_CATEGORIES, submitReport, validateReport } from '../firebase/reportService.js'

function getErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied this report. Confirm the latest rules are deployed and try again.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while submitting your report.'
}

export default function ReportForm({ targetType, targetId, onClose }) {
  const { user } = useFirebaseAuth()
  const formId = useId()
  const [category, setCategory] = useState('')
  const [details, setDetails] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const categoryId = `${formId}-category`
  const detailsId = `${formId}-details`

  async function handleSubmit(event) {
    event.preventDefault()
    const form = { targetType, targetId, category, details }
    const validationErrors = validateReport(form)
    setErrors(validationErrors)
    setErrorMessage('')
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await submitReport(user, form)
      setSubmitted(true)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="inline-form-success" role="status">
        <p>Thanks. Your report has been submitted for review.</p>
        <button className="button button--outline button--small" type="button" onClick={onClose}>Close</button>
      </div>
    )
  }

  return (
    <form className="inline-form report-form" onSubmit={handleSubmit} noValidate>
      <div className="inline-form__heading">
        <div>
          <strong>Report {targetType === 'student' ? 'this student' : 'this request'}</strong>
          <p>Reports are reviewed by the CampusConnect administrators.</p>
        </div>
        <button className="inline-form__close" type="button" onClick={onClose} aria-label="Close report form">×</button>
      </div>
      <div className="field">
        <label htmlFor={categoryId}>Category</label>
        <select
          id={categoryId}
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setErrors((current) => ({ ...current, category: '' }))
          }}
          required
          aria-invalid={Boolean(errors.category)}
          aria-describedby={errors.category ? `${categoryId}-error` : undefined}
          disabled={isSubmitting}
        >
          <option value="">Choose a category</option>
          {REPORT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        {errors.category && <span className="field-error" id={`${categoryId}-error`}>{errors.category}</span>}
      </div>
      <div className="field">
        <label htmlFor={detailsId}>Details <span>(up to 500 characters)</span></label>
        <textarea
          id={detailsId}
          value={details}
          onChange={(event) => {
            setDetails(event.target.value)
            setErrors((current) => ({ ...current, details: '' }))
          }}
          maxLength={500}
          rows={4}
          required
          aria-invalid={Boolean(errors.details)}
          aria-describedby={errors.details ? `${detailsId}-error` : undefined}
          disabled={isSubmitting}
        />
        <small>{details.length}/500 characters</small>
        {errors.details && <span className="field-error" id={`${detailsId}-error`}>{errors.details}</span>}
      </div>
      {errorMessage && <p className="form-message form-message--error" role="alert">{errorMessage}</p>}
      <div className="inline-form__actions">
        <button className="button button--primary button--small" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : 'Submit report'}
        </button>
        <button className="button button--outline button--small" type="button" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}
