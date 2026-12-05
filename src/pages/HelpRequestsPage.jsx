import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, DemoNotice, PageHeading, SkillTag } from '../components/UI.jsx'
import {
  addDemoHelpOffer,
  createDemoHelpRequest,
  DEMO_STUDENT,
  filterHelpRequests,
  getDemoHelpRequests,
  HELP_REQUEST_CATEGORIES,
  HELP_REQUEST_STATUSES,
} from '../data/demoHelpRequests.js'

const REQUEST_VIEWS = [
  { id: 'all', label: 'All Requests' },
  { id: 'mine', label: 'My Requests' },
  { id: 'offered', label: 'Requests I’ve Offered to Help With' },
]

const EMPTY_REQUEST_FORM = {
  title: '',
  category: '',
  description: '',
  preferredMethod: 'Either',
  availability: '',
}

function RequestStatus({ status }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1)
  return <span className={`help-request-status help-request-status--${status}`}>{label}</span>
}

function RequesterProfile({ request, compact = false }) {
  return (
    <div className={`help-request-requester${compact ? ' help-request-requester--compact' : ''}`}>
      <Avatar initials={request.requesterInitials} tone="blue" />
      <div>
        <strong>{request.requesterName}</strong>
        <span>{request.requesterProgram} · {request.requesterSemester}</span>
      </div>
    </div>
  )
}

function HelpRequestCard({ request, isOwnRequest, hasOffered, onViewDetails, onOfferHelp }) {
  return (
    <article className="help-request-card">
      <div className="help-request-card__topline">
        <SkillTag tone="blue">{request.category}</SkillTag>
        <RequestStatus status={request.status} />
      </div>
      <h2>{request.title}</h2>
      <p className="help-request-card__description">{request.description}</p>
      <RequesterProfile request={request} compact />
      <div className="help-request-card__meta">
        <span><Icon name="calendar" size={14} /><time dateTime={request.postedOn}>{request.postedLabel}</time></span>
        <span><Icon name="users" size={14} />{request.preferredMethod}</span>
      </div>
      {request.availability && (
        <p className="help-request-card__availability">
          Preferred time: <span>{request.availability}</span>
        </p>
      )}
      <div className="help-request-card__actions">
        <button className="button button--outline button--small" type="button" onClick={onViewDetails}>
          View Details
        </button>
        {request.status === 'open' && !isOwnRequest && (
          hasOffered
            ? <span className="help-request-card__own-label help-request-card__offer-label">Demo offer added</span>
            : (
              <button className="button button--primary button--small" type="button" onClick={onOfferHelp}>
                <Icon name="heart" size={14} /> I Can Help
              </button>
            )
        )}
        {isOwnRequest && <span className="help-request-card__own-label">My request</span>}
      </div>
    </article>
  )
}

function DemoDialog({ title, onClose, children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    dialogRef.current?.focus()
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div
      className="help-request-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="help-request-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-request-dialog-title"
        tabIndex="-1"
        ref={dialogRef}
      >
        <div className="help-request-modal__header">
          <h2 id="help-request-dialog-title">{title}</h2>
          <button className="help-request-modal__close" type="button" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

function CreateRequestForm({ onCancel, onSubmit, operationError }) {
  const [form, setForm] = useState(EMPTY_REQUEST_FORM)
  const [errorMessage, setErrorMessage] = useState('')

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function submitForm(event) {
    event.preventDefault()
    if (form.title.trim().length < 5) {
      setErrorMessage('Add a request title with at least 5 characters.')
      return
    }
    if (!form.category) {
      setErrorMessage('Choose a subject or category.')
      return
    }
    if (form.description.trim().length < 15) {
      setErrorMessage('Describe what you need help with (at least 15 characters).')
      return
    }

    onSubmit(form)
  }

  return (
    <form className="help-request-form" onSubmit={submitForm}>
      <p className="help-request-form__intro">Create a sample request. It will only stay in this app session.</p>
      <div className="help-request-form__field">
        <label htmlFor="request-title">Request title <span aria-hidden="true">*</span></label>
        <input
          id="request-title"
          name="title"
          value={form.title}
          onChange={updateField}
          placeholder="e.g. Help me practice Java loops"
          maxLength={90}
          required
        />
      </div>
      <div className="help-request-form__field">
        <label htmlFor="request-category">Subject / category <span aria-hidden="true">*</span></label>
        <select id="request-category" name="category" value={form.category} onChange={updateField} required>
          <option value="">Select a category</option>
          {HELP_REQUEST_CATEGORIES.map((category) => <option value={category} key={category}>{category}</option>)}
        </select>
      </div>
      <div className="help-request-form__field">
        <label htmlFor="request-description">What do you need help with? <span aria-hidden="true">*</span></label>
        <textarea
          id="request-description"
          name="description"
          value={form.description}
          onChange={updateField}
          placeholder="Share a little context so a student can understand how to help."
          rows={4}
          maxLength={1000}
          required
        />
        <small>{form.description.length}/1000 characters · At least 15 non-space characters</small>
      </div>
      <div className="help-request-form__field">
        <label htmlFor="request-method">Preferred help method <span aria-hidden="true">*</span></label>
        <select
          id="request-method"
          name="preferredMethod"
          value={form.preferredMethod}
          onChange={updateField}
          required
        >
          <option>Online</option>
          <option>In-person</option>
          <option>Either</option>
        </select>
      </div>
      <div className="help-request-form__field">
        <label htmlFor="request-availability">Preferred time or availability <span>(optional)</span></label>
        <input
          id="request-availability"
          name="availability"
          value={form.availability}
          onChange={updateField}
          placeholder="e.g. Weekday evenings"
          maxLength={90}
        />
      </div>
      {errorMessage && <p className="help-request-form__error" role="alert">{errorMessage}</p>}
      {operationError && <p className="help-request-form__error" role="alert">{operationError}</p>}
      <div className="help-request-form__actions">
        <button className="button button--outline" type="button" onClick={onCancel}>Cancel</button>
        <button className="button button--primary" type="submit"><Icon name="plus" size={15} /> Submit Request</button>
      </div>
    </form>
  )
}

function HelpOfferForm({ request, onCancel, onSubmit, success, operationError }) {
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  function submitOffer(event) {
    event.preventDefault()
    if (message.trim().length < 5) {
      setErrorMessage('Please write a short introduction with at least 5 characters.')
      return
    }
    onSubmit(message)
  }

  return (
    <form className="help-request-form" onSubmit={submitOffer}>
      <div className="help-offer-context">
        <span>Request from {request.requesterName}</span>
        <strong>{request.title}</strong>
      </div>
      {success ? (
        <div className="help-offer-success" role="status">
          <span><Icon name="check" size={20} /></span>
          <div>
            <strong>Demo offer added</strong>
            <p>Your introduction is visible in this session’s sample data only. No message or notification was sent.</p>
          </div>
        </div>
      ) : (
        <>
          <p className="help-request-form__intro">Introduce yourself and say how you could help. This stays in the local demo.</p>
          <div className="help-request-form__field">
            <label htmlFor="help-offer-message">Short introduction <span aria-hidden="true">*</span></label>
            <textarea
              id="help-offer-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Hi, I can help you work through this topic..."
              rows={4}
              maxLength={240}
              required
            />
            <small>{message.length}/240 characters</small>
          </div>
          {errorMessage && <p className="help-request-form__error" role="alert">{errorMessage}</p>}
          {operationError && <p className="help-request-form__error" role="alert">{operationError}</p>}
          <div className="help-request-form__actions">
            <button className="button button--outline" type="button" onClick={onCancel}>Cancel</button>
            <button className="button button--primary" type="submit"><Icon name="message" size={15} /> Send Demo Offer</button>
          </div>
        </>
      )}
      {success && (
        <div className="help-request-form__actions">
          <button className="button button--primary" type="button" onClick={onCancel}>Done</button>
        </div>
      )}
    </form>
  )
}

function RequestDetails({ request, isOwnRequest, hasOffered, onOfferHelp }) {
  return (
    <div className="help-request-details">
      <div className="help-request-details__summary">
        <RequesterProfile request={request} />
        <div className="help-request-details__facts">
          <span><strong>Category</strong><SkillTag tone="blue">{request.category}</SkillTag></span>
          <span><strong>Help method</strong>{request.preferredMethod}</span>
          <span><strong>Posted</strong><time dateTime={request.postedOn}>{request.postedLabel}</time></span>
          <span><strong>Status</strong><RequestStatus status={request.status} /></span>
          {request.availability && <span><strong>Preferred time</strong>{request.availability}</span>}
        </div>
      </div>
      <section className="help-request-details__description">
        <h3>What they need help with</h3>
        <p>{request.description}</p>
      </section>
      <section className="help-request-details__responses">
        <div className="help-request-details__responses-heading">
          <h3>Offers to help</h3>
          <span>DEMO RESPONSES</span>
        </div>
        {request.responses.length ? (
          <ul>
            {request.responses.map((response) => (
              <li key={response.id}>
                <Avatar initials={response.helperInitials} tone="teal" />
                <div>
                  <strong>{response.helperName}</strong>
                  <p>{response.message}</p>
                  <small>Sample offer · Not sent through CampusConnect</small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="help-request-details__empty">No sample offers yet. You can add a local demo offer while this request is open.</p>
        )}
      </section>
      {request.status === 'open' && !isOwnRequest && (
        hasOffered ? (
          <p className="help-request-details__offer-note" role="status">A demo offer from you is already included above.</p>
        ) : (
          <div className="help-request-details__actions">
            <button className="button button--primary" type="button" onClick={onOfferHelp}>
              <Icon name="heart" size={16} /> I Can Help
            </button>
          </div>
        )
      )}
    </div>
  )
}

export default function HelpRequestsPage() {
  const [requests, setRequests] = useState(getDemoHelpRequests)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('All')
  const [view, setView] = useState('all')
  const [modal, setModal] = useState(null)
  const [offerSent, setOfferSent] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [operationError, setOperationError] = useState('')

  const closeModal = useCallback(() => {
    setModal(null)
    setOfferSent(false)
  }, [])

  const filteredRequests = filterHelpRequests(requests, { query, category, status, view })
  const hasActiveFilters = Boolean(query.trim()) || category !== 'All' || status !== 'All' || view !== 'all'
  const selectedRequest = modal?.requestId
    ? requests.find((request) => request.id === modal.requestId)
    : null
  const selectedRequestIsOwn = selectedRequest?.requesterId === DEMO_STUDENT.id
  const selectedRequestHasOffer = selectedRequest?.responses.some(
    (response) => response.helperId === DEMO_STUDENT.id,
  )

  function resetFilters() {
    setQuery('')
    setCategory('All')
    setStatus('All')
    setView('all')
  }

  function submitRequest(form) {
    try {
      createDemoHelpRequest(form)
      setOperationError('')
      setRequests(getDemoHelpRequests())
      setView('mine')
      setQuery('')
      setCategory('All')
      setStatus('All')
      setSuccessMessage('Request added to your local demo list. It is not saved permanently.')
      closeModal()
    } catch (error) {
      setOperationError(error.message)
    }
  }

  function submitOffer(message) {
    try {
      addDemoHelpOffer(selectedRequest.id, message)
      setOperationError('')
      setRequests(getDemoHelpRequests())
      setView('offered')
      setOfferSent(true)
      setSuccessMessage('')
    } catch (error) {
      setOperationError(error.message)
    }
  }

  function openOffer(request) {
    setOfferSent(false)
    setModal({ type: 'offer', requestId: request.id })
  }

  return (
    <div className="page-wrap content-width help-requests-page">
      <PageHeading
        eyebrow="CAMPUSCONNECT PEER LEARNING"
        title="Help Requests"
        description="Find students who need your skills or ask the community for help."
        actions={(
          <div className="help-requests-page__header-actions">
            <Link className="button button--outline" to="/">Dashboard</Link>
            <Link className="button button--outline" to="/explore">Explore Helpers</Link>
            <button
              className="button button--primary"
              type="button"
              onClick={() => {
                setSuccessMessage('')
                setOperationError('')
                setModal({ type: 'create' })
              }}
            >
              <Icon name="plus" size={16} /> Create Request
            </button>
          </div>
        )}
      />
      <DemoNotice>
        Demo requests only · New requests and offers stay in memory for this app session; nothing is sent or saved permanently.
      </DemoNotice>

      {successMessage && (
        <p className="help-requests-page__feedback" role="status">{successMessage}</p>
      )}

      <section className="help-requests-filters" aria-label="Search and filter help requests">
        <label className="help-requests-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search help requests</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search help requests..."
          />
        </label>

        <div className="help-requests-filter-group">
          <span className="help-requests-filter-label">Category</span>
          <div className="help-requests-chips" role="group" aria-label="Filter by category">
            <button type="button" className={category === 'All' ? 'is-selected' : ''} aria-pressed={category === 'All'} onClick={() => setCategory('All')}>All</button>
            {HELP_REQUEST_CATEGORIES.map((item) => (
              <button
                type="button"
                className={category === item ? 'is-selected' : ''}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                key={item}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="help-requests-filter-group help-requests-filter-group--status">
          <span className="help-requests-filter-label">Status</span>
          <div className="help-requests-chips" role="group" aria-label="Filter by request status">
            <button type="button" className={status === 'All' ? 'is-selected' : ''} aria-pressed={status === 'All'} onClick={() => setStatus('All')}>All Statuses</button>
            {HELP_REQUEST_STATUSES.map((item) => (
              <button
                type="button"
                className={status === item ? 'is-selected' : ''}
                aria-pressed={status === item}
                onClick={() => setStatus(item)}
                key={item}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="help-requests-toolbar">
        <div className="help-requests-tabs" role="tablist" aria-label="Request ownership">
          {REQUEST_VIEWS.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={view === item.id}
              className={view === item.id ? 'is-selected' : ''}
              onClick={() => setView(item.id)}
              key={item.id}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="help-requests-count" role="status">
          {filteredRequests.length} {filteredRequests.length === 1 ? 'request' : 'requests'}
        </span>
      </div>

      {hasActiveFilters && (
        <div className="help-requests-reset-row">
          <button className="help-requests-reset" type="button" onClick={resetFilters}>
            <Icon name="close" size={14} /> Reset filters
          </button>
        </div>
      )}

      {filteredRequests.length ? (
        <div className="help-requests-grid">
          {filteredRequests.map((request) => (
            <HelpRequestCard
              key={request.id}
              request={request}
              isOwnRequest={request.requesterId === DEMO_STUDENT.id}
              hasOffered={request.responses.some((response) => response.helperId === DEMO_STUDENT.id)}
              onViewDetails={() => setModal({ type: 'details', requestId: request.id })}
              onOfferHelp={() => openOffer(request)}
            />
          ))}
        </div>
      ) : (
        <section className="help-requests-empty">
          <span><Icon name="search" size={21} /></span>
          <h2>No requests match those filters</h2>
          <p>Try a different search or reset your filters to see more requests.</p>
          <button className="button button--outline button--small" type="button" onClick={resetFilters}>Reset filters</button>
        </section>
      )}

      {modal?.type === 'create' && (
        <DemoDialog title="Create a Help Request" onClose={closeModal}>
          <CreateRequestForm onCancel={closeModal} onSubmit={submitRequest} operationError={operationError} />
        </DemoDialog>
      )}
      {modal?.type === 'details' && selectedRequest && (
        <DemoDialog title="Request Details" onClose={closeModal}>
          <RequestDetails
            request={selectedRequest}
            isOwnRequest={selectedRequestIsOwn}
            hasOffered={selectedRequestHasOffer}
            onOfferHelp={() => openOffer(selectedRequest)}
          />
        </DemoDialog>
      )}
      {modal?.type === 'offer' && selectedRequest && (
        <DemoDialog title="Offer to Help" onClose={closeModal}>
          <HelpOfferForm
            request={selectedRequest}
            onCancel={closeModal}
            onSubmit={submitOffer}
            success={offerSent}
            operationError={operationError}
          />
        </DemoDialog>
      )}
    </div>
  )
}
