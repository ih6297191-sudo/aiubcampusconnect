import { useEffect, useState } from 'react'
import {
  getChatMessages,
  scheduleSession,
  sendChatMessage,
  submitSessionFeedback,
} from '../firebase/collaborationService.js'

export default function RequestCollaboration({ request, user }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [location, setLocation] = useState('')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let current = true
    if (!open || request.status !== 'accepted') return undefined
    getChatMessages(user, request.id)
      .then((items) => {
        if (current) setMessages(items)
      })
      .catch((loadError) => {
        if (current) setError(loadError.message || 'Could not load chat.')
      })
    return () => { current = false }
  }, [open, request.id, request.status, user])

  async function handleSend(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await sendChatMessage(user, request, text)
      setText('')
      const items = await getChatMessages(user, request.id)
      setMessages(items)
    } catch (sendError) {
      setError(sendError.message || 'Could not send message.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSchedule(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await scheduleSession(user, request, { scheduledAt, location })
      setScheduledAt('')
      setLocation('')
      setNotice('Session scheduled.')
    } catch (scheduleError) {
      setError(scheduleError.message || 'Could not schedule session.')
    } finally {
      setBusy(false)
    }
  }

  async function handleFeedback(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await submitSessionFeedback(user, request, rating, comment)
      setComment('')
      setNotice('Thanks for your feedback.')
    } catch (feedbackError) {
      setError(feedbackError.message || 'Could not submit feedback.')
    } finally {
      setBusy(false)
    }
  }

  if (request.status !== 'accepted' && request.status !== 'completed') return null

  return (
    <div className="request-collaboration">
      <button
        className="request-report-button"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {open ? 'Close collaboration' : 'Chat and session'}
      </button>
      {open && (
        <div className="inline-form">
          {request.status === 'accepted' && (
            <>
              <div className="field">
                <strong>Request chat</strong>
                <div className="chat-message-list" role="log" aria-live="polite">
                  {messages.length === 0
                    ? <small>No messages yet.</small>
                    : messages.map((message) => (
                        <p key={message.id}>
                          <strong>{message.senderUid === user.uid ? 'You' : 'Helper/student'}</strong>
                          <span>{message.text}</span>
                        </p>
                      ))}
                </div>
                <form onSubmit={handleSend}>
                  <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={1000} rows={3} />
                  <button className="button button--primary button--small" type="submit" disabled={busy || !text.trim()}>
                    Send
                  </button>
                </form>
              </div>
              <form className="field" onSubmit={handleSchedule}>
                <strong>Schedule a session</strong>
                <label htmlFor={`session-time-${request.id}`}>Date and time</label>
                <input
                  id={`session-time-${request.id}`}
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(event) => setScheduledAt(event.target.value)}
                />
                <label htmlFor={`session-location-${request.id}`}>Meeting place or link</label>
                <input
                  id={`session-location-${request.id}`}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  maxLength={200}
                />
                <button className="button button--outline button--small" type="submit" disabled={busy}>Schedule</button>
              </form>
            </>
          )}
          {request.status === 'completed' && request.requesterUid === user.uid && (
            <form className="field" onSubmit={handleFeedback}>
              <strong>Leave feedback</strong>
              <label htmlFor={`rating-${request.id}`}>Rating</label>
              <select
                id={`rating-${request.id}`}
                value={rating}
                onChange={(event) => setRating(event.target.value)}
              >
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
              </select>
              <label htmlFor={`feedback-${request.id}`}>Comment</label>
              <textarea
                id={`feedback-${request.id}`}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={500}
                rows={3}
              />
              <button className="button button--primary button--small" type="submit" disabled={busy}>Submit feedback</button>
            </form>
          )}
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          {notice && <p className="form-message form-message--success" role="status">{notice}</p>}
        </div>
      )}
    </div>
  )
}
