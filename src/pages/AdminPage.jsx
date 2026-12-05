import { useEffect, useState } from 'react'
import { collection, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import Icon from '../components/Icon.jsx'
import { PageHeading, SectionCard } from '../components/UI.jsx'

async function getDb() {
  const { db } = await import('../firebase/firestore.js')
  return db
}

export default function AdminPage() {
  const [reports, setReports] = useState([])
  const [skills, setSkills] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')

  async function loadQueue() {
    setError('')
    try {
      const db = await getDb()
      const [reportSnapshot, skillSnapshot] = await Promise.all([
        getDocs(query(collection(db, 'reports'), where('status', '==', 'open'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'skills'), where('moderationStatus', '==', 'pending'), orderBy('createdAt', 'desc'))),
      ])
      setReports(reportSnapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
      setSkills(skillSnapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
    } catch (loadError) {
      setError(loadError.message || 'Could not load moderation queues.')
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadQueue()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  async function updateReport(reportId, status) {
    setBusyId(reportId)
    setError('')
    setNotice('')
    try {
      const db = await getDb()
      await updateDoc(doc(db, 'reports', reportId), { status })
      setReports((items) => items.filter((item) => item.id !== reportId))
      setNotice(`Report marked ${status}.`)
    } catch (updateError) {
      setError(updateError.message || 'Could not update report.')
    } finally {
      setBusyId('')
    }
  }

  async function updateSkill(skillId, moderationStatus) {
    setBusyId(skillId)
    setError('')
    setNotice('')
    try {
      const db = await getDb()
      await updateDoc(doc(db, 'skills', skillId), { moderationStatus, updatedAt: serverTimestamp() })
      setSkills((items) => items.filter((item) => item.id !== skillId))
      setNotice(`Skill ${moderationStatus}.`)
    } catch (updateError) {
      setError(updateError.message || 'Could not update skill.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="page-wrap content-width">
      <PageHeading eyebrow="ADMINISTRATION" title="Moderation queue" description="Review reports and skill listings." />
      {error && <p className="profile-form-notice profile-form-notice--error" role="alert">{error}</p>}
      {notice && <p className="profile-form-notice" role="status">{notice}</p>}
      <SectionCard title="Open reports">
        {reports.length === 0
          ? <p>No open reports.</p>
          : reports.map((report) => (
              <article className="panel" key={report.id}>
                <strong>{report.category}</strong>
                <p>{report.details}</p>
                <small>Target: {report.targetType}/{report.targetId}</small>
                <div className="profile-edit-actions">
                  <button className="button button--primary button--small" type="button" disabled={busyId === report.id} onClick={() => updateReport(report.id, 'resolved')}>Resolve</button>
                  <button className="button button--outline button--small" type="button" disabled={busyId === report.id} onClick={() => updateReport(report.id, 'dismissed')}>Dismiss</button>
                </div>
              </article>
            ))}
      </SectionCard>
      <SectionCard title="Pending skills">
        {skills.length === 0
          ? <p>No pending skill listings.</p>
          : skills.map((skill) => (
              <article className="panel" key={skill.id}>
                <strong>{skill.title}</strong>
                <p>{skill.description}</p>
                <small>{skill.category}</small>
                <div className="profile-edit-actions">
                  <button className="button button--primary button--small" type="button" disabled={busyId === skill.id} onClick={() => updateSkill(skill.id, 'approved')}><Icon name="check" size={15} />Approve</button>
                  <button className="button button--outline button--small" type="button" disabled={busyId === skill.id} onClick={() => updateSkill(skill.id, 'rejected')}>Reject</button>
                </div>
              </article>
            ))}
      </SectionCard>
    </div>
  )
}
