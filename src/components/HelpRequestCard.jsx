import { useState } from 'react'
import ReportForm from './ReportForm.jsx'
import RequestCollaboration from './RequestCollaboration.jsx'
import { transitionHelpRequest } from '../firebase/helpRequestService.js'

function getErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied this update. Confirm the latest rules are deployed and try again.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while updating this request.'
}

const STATUS_LABELS = {
  open: 'Open',
  accepted: 'Accepted',
  declined: 'Declined',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export default function HelpRequestCard({ request, direction, user, onRequestUpdated }) {
  const [acceptOpen, setAcceptOpen] = useState(false)
  const [contactNote, setContactNote] = useState('')
  const [showReportForm, setShowReportForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const isReceived = direction === 'received'
  const isOpen = request.status === 'open'
  const isAccepted = request.status === 'accepted'

  async function updateStatus(status, note = '') {
    setIsSaving(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      await transitionHelpRequest(user, request, status, note)
      const updates = {
        status,
        ...(status === 'accepted' && note.trim() ? { helperContactNote: note.trim() } : {}),
      }
      onRequestUpdated(request.id, updates)
      setAcceptOpen(false)
      setSuccessMessage(`Request marked ${STATUS_LABELS[status].toLowerCase()}.`)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <article className="help-request-card">
      <div className="help-request-card__top">
        <div>
          <span className="help-request-card__counterpart">
            {isReceived ? 'From' : 'To'} <strong>{request.otherName || 'CampusConnect student'}</strong>
          </span>
          <h3>{request.title}</h3>
        </div>
        <span className={`request-status request-status--${request.status}`}>
          {STATUS_LABELS[request.status] || 'Unknown'}
        </span>
      </div>
      <p className="help-request-card__description">{request.description}</p>
      <div className="help-request-card__meta">
        <span>{request.skillId ? 'Skill-specific request' : 'General help request'}</span>
        {request.createdAt?.toDate && <time dateTime={request.createdAt.toDate().toISOString()}>{request.createdAt.toDate().toLocaleDateString()}</time>}
      </div>
      {request.helperContactNote && (
        <div className="help-request-contact-note">
          <strong>Helper's contact note</strong>
          <p>{request.helperContactNote}</p>
        </div>
      )}
      <div className="help-request-card__actions">
        {isReceived && isOpen && (
          <>
            <button
              className="button button--primary button--small"
              type="button"
              onClick={() => setAcceptOpen((open) => !open)}
              aria-expanded={acceptOpen}
              aria-controls={`accept-request-${request.id}`}
              disabled={isSaving}
            >
              Accept
            </button>
            <button className="button button--outline button--small" type="button" onClick={() => updateStatus('declined')} disabled={isSaving}>
              Decline
            </button>
          </>
        )}
        {isReceived && isAccepted && (
          <button className="button button--primary button--small" type="button" onClick={() => updateStatus('completed')} disabled={isSaving}>
            {isSaving ? 'Updating...' : 'Mark completed'}
          </button>
        )}
        {!isReceived && isOpen && (
          <button className="button button--outline button--small" type="button" onClick={() => updateStatus('cancelled')} disabled={isSaving}>
            {isSaving ? 'Updating...' : 'Cancel request'}
          </button>
        )}
        {isReceived && !showReportForm && (
          <button className="request-report-button" type="button" onClick={() => setShowReportForm(true)}>
            Report
          </button>
        )}
      </div>
      {acceptOpen && isReceived && isOpen && (
        <form
          className="inline-form accept-request-form"
          id={`accept-request-${request.id}`}
          onSubmit={(event) => {
            event.preventDefault()
            updateStatus('accepted', contactNote)
          }}
        >
          <div className="field">
            <label htmlFor={`contact-note-${request.id}`}>Optional contact note</label>
            <textarea
              id={`contact-note-${request.id}`}
              value={contactNote}
              onChange={(event) => setContactNote(event.target.value)}
              maxLength={200}
              rows={3}
              aria-describedby={`contact-note-hint-${request.id}`}
              disabled={isSaving}
            />
            <small id={`contact-note-hint-${request.id}`}>Share a contact handle or a suggested meeting place. {contactNote.length}/200</small>
          </div>
          <div className="inline-form__actions">
            <button className="button button--primary button--small" type="submit" disabled={isSaving}>
              {isSaving ? 'Accepting...' : 'Confirm acceptance'}
            </button>
            <button className="button button--outline button--small" type="button" onClick={() => setAcceptOpen(false)} disabled={isSaving}>
              Back
            </button>
          </div>
        </form>
      )}
      {showReportForm && (
        <ReportForm
          targetType="helpRequest"
          targetId={request.id}
          onClose={() => setShowReportForm(false)}
        />
      )}
      <RequestCollaboration request={request} user={user} />
      {errorMessage && <p className="form-message form-message--error" role="alert">{errorMessage}</p>}
      {successMessage && <p className="form-message form-message--success" role="status">{successMessage}</p>}
    </article>
  )
}
