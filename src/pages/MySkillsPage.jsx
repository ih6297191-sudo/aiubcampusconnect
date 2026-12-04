import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import SkillForm from '../components/SkillForm.jsx'
import { PageHeading } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { deletePendingSkill, getMySkills, updatePendingSkill } from '../firebase/skillService.js'

function getSkillsErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access to your skills. Confirm the latest skill rules are deployed.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while loading your skills.'
}

function formatCreatedAt(value) {
  if (!value || typeof value.toDate !== 'function') return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(value.toDate())
}

function getSkillText(value, fallback) {
  return typeof value === 'string' ? value : fallback
}

export default function MySkillsPage() {
  const { user } = useFirebaseAuth()
  const [loadResult, setLoadResult] = useState({ key: '', skills: [], error: '' })
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingId, setEditingId] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const requestKey = `${user.uid}:${retryCount}`
  const isLoading = loadResult.key !== requestKey
  const skills = isLoading ? [] : loadResult.skills
  const loadError = isLoading ? '' : loadResult.error

  useEffect(() => {
    let isCurrent = true
    getMySkills(user)
      .then((loadedSkills) => {
        if (isCurrent) setLoadResult({ key: requestKey, skills: loadedSkills, error: '' })
      })
      .catch((error) => {
        if (isCurrent) setLoadResult({
          key: requestKey,
          skills: [],
          error: getSkillsErrorMessage(error),
        })
      })
    return () => {
      isCurrent = false
    }
  }, [requestKey, user])

  async function handleEdit(skill, form) {
    setActionError('')
    await updatePendingSkill(user, skill.id, form)
    setEditingId('')
    setNotice('Your changes were saved. The skill is still pending review.')
    setRetryCount((count) => count + 1)
  }

  async function handleDelete(skill) {
    if (skill.moderationStatus !== 'pending') return
    if (!window.confirm(`Delete "${skill.title}"? This cannot be undone.`)) return

    setActionError('')
    setNotice('')
    try {
      await deletePendingSkill(user, skill.id)
      setNotice('The pending skill was deleted.')
      setLoadResult((current) => ({
        ...current,
        skills: current.skills.filter((item) => item.id !== skill.id),
      }))
    } catch (error) {
      setActionError(getSkillsErrorMessage(error))
    }
  }

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="YOUR LISTINGS"
        title="My skills"
        description="Track review status and manage skills that have not yet been approved."
        actions={<Link className="button button--primary" to="/skills/new"><Icon name="plus" size={16} /> Offer a skill</Link>}
      />

      {notice && <p className="skill-form__notice" role="status">{notice}</p>}
      {actionError && <p className="skill-form__notice skill-form__notice--error" role="alert">{actionError}</p>}

      {isLoading ? (
        <div className="skill-list-skeleton" role="status" aria-label="Loading your skills">
          <i /><i /><i />
        </div>
      ) : loadError ? (
        <section className="skill-page-state panel">
          <h2>We couldn't load your skills</h2>
          <p role="alert">{loadError}</p>
          <button className="button button--outline" type="button" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </button>
        </section>
      ) : skills.length === 0 ? (
        <section className="skill-page-state panel">
          <span className="skill-page-state__icon"><Icon name="sparkles" size={22} /></span>
          <h2>No skills listed yet</h2>
          <p>Share something you can help classmates learn. Your listing will appear here while it is reviewed.</p>
          <Link className="button button--primary" to="/skills/new"><Icon name="plus" size={16} /> Offer your first skill</Link>
        </section>
      ) : (
        <div className="skill-management-list">
          {skills.map((skill) => (
            <article className="skill-management-card panel" key={skill.id}>
              {editingId === skill.id ? (
                <>
                  <div className="skill-management-card__heading">
                    <h2>Edit skill</h2>
                    <span className="skill-status skill-status--pending">Pending</span>
                  </div>
                  <SkillForm
                    key={skill.id}
                    initialValues={skill}
                    submitLabel="Save changes"
                    onSubmit={(form) => handleEdit(skill, form)}
                    onCancel={() => setEditingId('')}
                  />
                </>
              ) : (
                <>
                  <div className="skill-management-card__heading">
                    <div>
                      <h2>{getSkillText(skill.title, 'Untitled skill')}</h2>
                      <span className="skill-management-card__category">{getSkillText(skill.category, 'Uncategorized')}</span>
                    </div>
                    <span className={`skill-status skill-status--${skill.moderationStatus}`}>
                      {getSkillText(skill.moderationStatus, 'unknown')}
                    </span>
                  </div>
                  <p>{getSkillText(skill.description, 'No description provided.')}</p>
                  {formatCreatedAt(skill.createdAt) && (
                    <small className="skill-management-card__date">Submitted {formatCreatedAt(skill.createdAt)}</small>
                  )}
                  {skill.moderationStatus === 'pending' && (
                    <div className="skill-management-card__actions">
                      <button className="button button--outline button--small" type="button" onClick={() => setEditingId(skill.id)}>
                        Edit
                      </button>
                      <button className="button button--outline button--small" type="button" onClick={() => handleDelete(skill)}>
                        Delete
                      </button>
                    </div>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
