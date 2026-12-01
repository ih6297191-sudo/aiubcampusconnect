import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, DemoNotice, PageHeading, SectionCard, SkillTag } from '../components/UI.jsx'
import { demoNote, profileData } from '../data/demoData.js'

export default function ProfilePage() {
  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="STUDENT PROFILE"
        title="A little about you"
        description="Show your campus community what you enjoy sharing and what you hope to learn."
        actions={<Link className="button button--outline" to="/explore"><Icon name="search" size={16} /> Explore helpers</Link>}
      />
      <DemoNotice>{demoNote}</DemoNotice>
      <section className="profile-hero panel">
        <Avatar initials={profileData.initials} tone="blue" size="profile" />
        <div className="profile-hero__identity">
          <span className="profile-kicker"><Icon name="shield" size={14} /> AIUB STUDENT</span>
          <h2>{profileData.name}</h2>
          <p>{profileData.program} <span>·</span> {profileData.year}</p>
          <span className="profile-location"><Icon name="compass" size={14} /> {profileData.campus}</span>
        </div>
        <div className="profile-hero__actions">
          <span className="profile-visibility"><i /> Community visible</span>
          <span className="profile-demo-edit">Sample profile</span>
        </div>
      </section>

      <div className="profile-layout">
        <div className="profile-column">
          <SectionCard title="About me">
            <p className="profile-about">{profileData.about}</p>
            <div className="profile-info-grid">
              <div><span>PROGRAM</span><strong>{profileData.program}</strong></div>
              <div><span>YEAR</span><strong>{profileData.year}</strong></div>
              <div><span>CAMPUS</span><strong>{profileData.campus}</strong></div>
            </div>
          </SectionCard>
          <SectionCard title="Help sessions completed" action={<span className="panel-count">{profileData.sessions.length} recent</span>}>
            <div className="session-list">
              {profileData.sessions.map((session) => (
                <article className="session-item" key={session.title}>
                  <span className="session-item__icon"><Icon name="book" size={17} /></span>
                  <div className="session-item__copy">
                    <strong>{session.title}</strong>
                    <span>{session.subject} <i /> with {session.peer}</span>
                  </div>
                  <time>{session.date}</time>
                </article>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Interests">
            <div className="skill-list">
              {profileData.interests.map((interest) => <SkillTag key={interest} tone="soft">{interest}</SkillTag>)}
            </div>
          </SectionCard>
        </div>
        <aside className="profile-column profile-sidebar">
          <SectionCard title="Skills I can share">
            <p className="panel-helper-text panel-helper-text--top">A few things I’m happy to help with.</p>
            <div className="skill-list">
              {profileData.offered.map((skill) => <SkillTag key={skill} tone="blue">{skill}</SkillTag>)}
            </div>
          </SectionCard>
          <SectionCard title="Skills I want to learn">
            <p className="panel-helper-text panel-helper-text--top">Curiosity goes both ways.</p>
            <div className="skill-list">
              {profileData.wanted.map((skill) => <SkillTag key={skill} tone="violet">{skill}</SkillTag>)}
            </div>
          </SectionCard>
          <SectionCard title="Community reputation">
            <div className="reputation-score">
              <span className="reputation-star"><Icon name="star" size={19} /></span>
              <strong>4.9</strong><span> / 5</span>
              <small>Based on peer feedback · Demo</small>
            </div>
            <div className="feedback-list">
              {profileData.feedback.map((feedback) => (
                <blockquote className="feedback-quote" key={feedback.by}>
                  <p>“{feedback.text}”</p>
                  <cite>{feedback.by} <span>· Peer note</span></cite>
                </blockquote>
              ))}
            </div>
          </SectionCard>
        </aside>
      </div>
    </div>
  )
}
