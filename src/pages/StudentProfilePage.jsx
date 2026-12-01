import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, DemoNotice, PageHeading, SectionCard, SkillTag } from '../components/UI.jsx'
import { demoNote, helpers } from '../data/demoData.js'
import NotFoundPage from './NotFoundPage.jsx'

export default function StudentProfilePage() {
  const { studentId } = useParams()
  const student = helpers.find((helper) => helper.id === studentId)

  if (!student) {
    return (
      <NotFoundPage
        title="Student profile not found."
        description="This student ID doesn’t match a demo helper. Browse the directory to find another student."
        backTo="/explore"
        linkText="Explore helpers"
      />
    )
  }

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="STUDENT HELPER PROFILE"
        title={student.name}
        description={student.headline}
        actions={<Link className="button button--outline" to="/explore"><Icon name="search" size={16} /> Explore helpers</Link>}
      />
      <DemoNotice>{demoNote}</DemoNotice>
      <section className="profile-hero panel">
        <Avatar initials={student.initials} tone={student.tone} size="profile" />
        <div className="profile-hero__identity">
          <span className="profile-kicker"><Icon name="shield" size={14} /> AIUB STUDENT</span>
          <h2>{student.name}</h2>
          <p>{student.program} <span>·</span> {student.year}</p>
          <span className={`availability availability--${student.status}`}>
            <i />{student.availability}
          </span>
        </div>
        <div className="profile-hero__actions">
          <span className="profile-visibility"><i /> Demo profile</span>
          <span className="profile-demo-edit">Sample data</span>
        </div>
      </section>

      <div className="profile-layout">
        <div className="profile-column">
          <SectionCard title="About">
            <p className="profile-about">{student.bio}</p>
          </SectionCard>
          <SectionCard title="Skills I can share">
            <div className="skill-list">
              {student.skills.map((skill) => <SkillTag key={skill} tone="blue">{skill}</SkillTag>)}
            </div>
          </SectionCard>
        </div>
        <aside className="profile-column profile-sidebar">
          <SectionCard title="Community rating">
            <div className="reputation-score">
              <span className="reputation-star"><Icon name="star" size={19} /></span>
              <strong>{student.rating}</strong><span> / 5</span>
              <small>Demo peer rating</small>
            </div>
          </SectionCard>
          <SectionCard title="Help sessions completed">
            <div className="reputation-score">
              <span className="reputation-star"><Icon name="book" size={19} /></span>
              <strong>{student.sessions}</strong>
              <small>Sessions shared · Demo</small>
            </div>
          </SectionCard>
        </aside>
      </div>
    </div>
  )
}
