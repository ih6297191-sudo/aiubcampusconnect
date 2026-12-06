import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import HelpRequestForm from '../components/HelpRequestForm.jsx'
import ProfileView from '../components/ProfileView.jsx'
import ReportForm from '../components/ReportForm.jsx'
import { PageHeading, SectionCard, SkillTag } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { getPublicProfile } from '../firebase/profileService.js'
import { getApprovedSkillsForStudent } from '../firebase/skillService.js'
import NotFoundPage from './NotFoundPage.jsx'
import { blockStudent, isStudentBlocked, unblockStudent } from '../firebase/blockService.js'
import StudentRatingSection from '../components/StudentRatingSection.jsx'

function getPublicProfileErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access to this profile or its approved skills. Confirm the latest rules are deployed.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while loading this student profile.'
}

export default function StudentProfilePage() {
  const { studentId } = useParams()
  const location = useLocation()
  const { user } = useFirebaseAuth()
  const [requestTarget, setRequestTarget] = useState(() => (
    location.state?.openHelpRequest ? '' : null
  ))
  const [showReportForm, setShowReportForm] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)
  const [blockNotice, setBlockNotice] = useState('')
  const [result, setResult] = useState({
    key: '',
    status: 'loading',
    profile: null,
    skills: [],
    error: '',
  })
  const [retryCount, setRetryCount] = useState(0)
  const requestKey = `${studentId}:${retryCount}`

  useEffect(() => {
    let isCurrent = true

    async function loadProfile() {
      let profile
      try {
        profile = await getPublicProfile(studentId)
      } catch (error) {
        if (!isCurrent) return
        if (error?.code === 'permission-denied') {
          setResult({ key: requestKey, status: 'missing', profile: null, skills: [], error: '' })
        } else {
          setResult({
            key: requestKey,
            status: 'error',
            profile: null,
            skills: [],
            error: getPublicProfileErrorMessage(error),
          })
        }
        return
      }

      if (!profile || profile.published !== true) {
        if (isCurrent) setResult({ key: requestKey, status: 'missing', profile: null, skills: [], error: '' })
        return
      }

      try {
        const skills = await getApprovedSkillsForStudent(studentId)
        if (isCurrent) setResult({ key: requestKey, status: 'ready', profile, skills, error: '' })
      } catch (error) {
        if (isCurrent) {
          setResult({
            key: requestKey,
            status: 'error',
            profile: null,
            skills: [],
            error: getPublicProfileErrorMessage(error),
          })
        }
      }
    }

    void loadProfile()
    return () => {
      isCurrent = false
    }
  }, [requestKey, studentId])

  useEffect(() => {
    let current = true
    if (!user?.uid || user.uid === studentId) return undefined
    isStudentBlocked(user, studentId)
      .then((blocked) => {
        if (current) setIsBlocked(blocked)
      })
      .catch(() => {})
    return () => { current = false }
  }, [studentId, user])

  async function handleBlockToggle() {
    setBlockNotice('')
    try {
      if (isBlocked) {
        await unblockStudent(user, studentId)
        setIsBlocked(false)
        setBlockNotice('Student unblocked.')
      } else {
        await blockStudent(user, studentId)
        setIsBlocked(true)
        setBlockNotice('Student blocked.')
      }
    } catch (error) {
      setBlockNotice(error.message || 'Could not update blocked users.')
    }
  }

  if (result.key !== requestKey) {
    return (
      <div className="page-wrap content-width" role="status" aria-label="Loading student profile">
        <div className="profile-skeleton">
          <span />
          <div><i /><i /><i /></div>
        </div>
        <div className="profile-skeleton profile-skeleton--card"><i /><i /><i /></div>
      </div>
    )
  }

  if (result.status === 'error') {
    return (
      <div className="page-wrap content-width">
        <PageHeading eyebrow="STUDENT HELPER PROFILE" title="Student profile" />
        <section className="panel profile-load-error">
          <h2>We couldn't load this profile</h2>
          <p role="alert">{result.error}</p>
          <button className="button button--outline" type="button" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </button>
        </section>
      </div>
    )
  }

  if (result.status === 'missing' || !result.profile) {
    return (
      <NotFoundPage
        title="Student profile not found."
        description="This student profile is not available. Browse the directory to find another student."
        backTo="/explore"
        linkText="Explore helpers"
      />
    )
  }

  const approvedSkills = result.skills.filter((skill) => (
    typeof skill.title === 'string' && typeof skill.category === 'string'
  ))
  const isOwnProfile = user?.uid === studentId

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="STUDENT HELPER PROFILE"
        title={result.profile.displayName}
        description="A student profile from the CampusConnect community."
        actions={(
          <>
            {!isOwnProfile && (
              <>
                <button
                  className="button button--primary"
                  type="button"
                  onClick={() => setRequestTarget((target) => (target === '' ? null : ''))}
                  aria-expanded={requestTarget === ''}
                  aria-controls="general-help-request"
                >
                  <Icon name="message" size={16} /> Request help
                </button>
                <button
                  className="button button--outline"
                  type="button"
                  onClick={() => setShowReportForm((open) => !open)}
                  aria-expanded={showReportForm}
                  aria-controls="student-report-form"
                >
                  Report
                </button>
                <button
                  className="button button--outline"
                  type="button"
                  onClick={handleBlockToggle}
                >
                  {isBlocked ? 'Unblock' : 'Block'}
                </button>
              </>
            )}
            <Link className="button button--outline" to="/explore"><Icon name="search" size={16} /> Explore helpers</Link>
          </>
        )}
      />
      {blockNotice && <p className="profile-form-notice" role="status">{blockNotice}</p>}
      {requestTarget === '' && (
        <div id="general-help-request">
          <HelpRequestForm helperUid={studentId} onClose={() => setRequestTarget(null)} />
        </div>
      )}
      {showReportForm && !isOwnProfile && (
        <div id="student-report-form">
          <ReportForm targetType="student" targetId={studentId} onClose={() => setShowReportForm(false)} />
        </div>
      )}
      <ProfileView profile={result.profile} visibility="public" />
      <StudentRatingSection studentUid={studentId} />
      <SectionCard title="Approved skills">
        {approvedSkills.length > 0 ? (
          <div className="approved-skills-list">
            {approvedSkills.map((skill) => (
              <div className="approved-skill-item" key={skill.id}>
                <div>
                  <SkillTag>{skill.title}</SkillTag>
                  <span>{skill.category}</span>
                </div>
                {!isOwnProfile && (
                  <button
                    className="button button--outline button--small"
                    type="button"
                    onClick={() => setRequestTarget((target) => (target === skill.id ? null : skill.id))}
                    aria-expanded={requestTarget === skill.id}
                    aria-controls={`skill-help-request-${skill.id}`}
                  >
                    Request help
                  </button>
                )}
                {requestTarget === skill.id && (
                  <div className="approved-skill-item__form" id={`skill-help-request-${skill.id}`}>
                    <HelpRequestForm
                      helperUid={studentId}
                      skillId={skill.id}
                      skillTitle={skill.title}
                      onClose={() => setRequestTarget(null)}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="approved-skills-empty">No approved skill listings yet.</p>
        )}
      </SectionCard>
    </div>
  )
}
