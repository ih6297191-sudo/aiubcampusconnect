import { useState, useEffect, useMemo } from 'react'
import Icon from './Icon.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { createRatingRepository } from '../firebase/ratingService.js'

export default function StudentRatingSection({ studentUid, db }) {
  const { user, isVerifiedStudent } = useFirebaseAuth()
  const [summary, setSummary] = useState({ averageRating: 0, ratingCount: 0 })
  const [userRating, setUserRating] = useState(null)
  const [selectedRating, setSelectedRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const isOwnProfile = user?.uid === studentUid
  const ratingRepository = useMemo(() => createRatingRepository(db), [db])

  useEffect(() => {
    let isCurrent = true

    async function loadRatings() {
      setIsLoading(true)
      setError('')
      try {
        const ratingSummary = await ratingRepository.getStudentRatingSummary(studentUid)
        let activeUserRating = null
        if (user && isVerifiedStudent && !isOwnProfile) {
          activeUserRating = await ratingRepository.getUserRatingForStudent(user, studentUid)
        }

        if (!isCurrent) return
        setSummary(ratingSummary)
        setUserRating(activeUserRating)
        if (activeUserRating?.ratingValue) {
          setSelectedRating(activeUserRating.ratingValue)
        }
      } catch (err) {
        if (isCurrent) setError(err.message || 'Could not load ratings.')
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    void loadRatings()
    return () => {
      isCurrent = false
    }
  }, [studentUid, user, isVerifiedStudent, isOwnProfile, ratingRepository])

  async function handleSubmitRating(e) {
    e.preventDefault()
    if (!selectedRating || selectedRating < 1 || selectedRating > 5) return
    if (!user || !isVerifiedStudent) {
      setError('You must be signed in with a verified student account to rate.')
      return
    }
    if (isOwnProfile) {
      setError('You cannot rate your own profile.')
      return
    }

    setIsSubmitting(true)
    setError('')
    setSuccessMessage('')

    try {
      const nextSummary = await ratingRepository.submitStudentRating(user, studentUid, selectedRating)
      const nextUserRating = await ratingRepository.getUserRatingForStudent(user, studentUid)
      setSummary(nextSummary)
      setUserRating(nextUserRating)
      setSuccessMessage(userRating ? 'Rating updated successfully!' : 'Rating submitted successfully!')
    } catch (err) {
      setError(err.message || 'Could not submit rating.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeDisplayRating = hoverRating || selectedRating

  return (
    <div className="student-rating-section panel">
      <div className="panel__header">
        <h2>Community rating</h2>
        <div className="rating-summary-badge">
          {summary.ratingCount > 0 ? (
            <>
              <span className="rating-summary-badge__stars" aria-hidden="true"><Icon name="star" size={15} /></span>
              <strong>{summary.averageRating.toFixed(1)}</strong>
              <span>({summary.ratingCount} {summary.ratingCount === 1 ? 'rating' : 'ratings'})</span>
            </>
          ) : (
            <span className="rating-summary-badge__empty">No ratings yet</span>
          )}
        </div>
      </div>

      {isLoading ? (
        <p className="rating-loading" role="status">Loading ratings...</p>
      ) : (
        <div className="rating-content">
          {!user ? (
            <div className="rating-notice rating-notice--auth">
              <p>Sign in with a verified AIUB student account to rate this student's profile and share community feedback.</p>
            </div>
          ) : !isVerifiedStudent ? (
            <div className="rating-notice rating-notice--warning">
              <p>Email verification is required to submit ratings.</p>
            </div>
          ) : isOwnProfile ? (
            <div className="rating-notice rating-notice--info">
              <p>This is your profile. Students cannot rate their own profiles.</p>
            </div>
          ) : (
            <form className="rating-form" onSubmit={handleSubmitRating}>
              <div className="rating-form__prompt">
                <span>{userRating ? 'Update your rating:' : 'Rate this student:'}</span>
              </div>
              <div
                className="rating-stars-input"
                role="radiogroup"
                aria-label="Student rating score (1 to 5 stars)"
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isActive = starValue <= activeDisplayRating
                  return (
                    <button
                      key={starValue}
                      type="button"
                      className={`rating-star-btn${isActive ? ' rating-star-btn--active' : ''}`}
                      onClick={() => setSelectedRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`${starValue} star${starValue > 1 ? 's' : ''}`}
                      aria-checked={selectedRating === starValue}
                      role="radio"
                      disabled={isSubmitting}
                    >
                      <Icon name="star" size={24} />
                    </button>
                  )
                })}
                <span className="rating-stars-label">
                  {activeDisplayRating > 0 ? `${activeDisplayRating} / 5` : 'Select stars'}
                </span>
              </div>

              {error && <p className="rating-message rating-message--error" role="alert"><Icon name="close" size={15} /> {error}</p>}
              {successMessage && <p className="rating-message rating-message--success" role="status"><Icon name="check" size={15} /> {successMessage}</p>}

              <div className="rating-form__actions">
                <button
                  type="submit"
                  className="button button--primary button--small"
                  disabled={!selectedRating || isSubmitting}
                >
                  {isSubmitting ? 'Submitting...' : userRating ? 'Update rating' : 'Submit rating'}
                </button>
                {userRating && (
                  <span className="rating-existing-badge">
                    You rated {userRating.ratingValue} ★
                  </span>
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
