import Icon from './Icon.jsx'
import { Avatar, SectionCard, SkillTag } from './UI.jsx'
import { getProfileInitials } from '../firebase/profileSchema.js'

export default function ProfileView({
  profile,
  visibility = 'private',
  isSaved = true,
}) {
  const displayName = profile.displayName || profile.name || 'AIUB Student'
  const department = profile.department || profile.program || 'Department not added'
  const academicYear = profile.academicYear || profile.year || 'Academic year not added'
  const offeredSkills = profile.offeredSkills || profile.skills || []
  const learningGoals = profile.learningGoals || []
  const isPublic = visibility === 'public'

  return (
    <>
      <section className="profile-hero panel">
        <Avatar
          initials={profile.initials || getProfileInitials(displayName)}
          tone={profile.tone || 'blue'}
          size="profile"
        />
        <div className="profile-hero__identity">
          <span className="profile-kicker">
            <Icon name="shield" size={14} /> {isPublic ? 'AIUB STUDENT' : 'PRIVATE STUDENT PROFILE'}
          </span>
          <h2>{displayName}</h2>
          <p>{department} <span>·</span> {academicYear}</p>
          {!isPublic && profile.email && (
            <span className="profile-location"><Icon name="mail" size={14} /> {profile.email}</span>
          )}
        </div>
        <div className="profile-hero__actions">
          <span className="profile-visibility">
            <i /> {isPublic || profile.published ? 'Visible in Explore' : 'Only visible to you'}
          </span>
          <span className="profile-view__note">
            {isPublic ? 'Student profile' : isSaved ? 'Saved privately' : 'Profile setup'}
          </span>
        </div>
      </section>

      <div className="profile-layout">
        <div className="profile-column">
          {profile.bio && (
            <SectionCard title="About">
              <p className="profile-about">{profile.bio}</p>
            </SectionCard>
          )}
          {learningGoals.length > 0 && (
            <SectionCard title="Learning goals">
              <div className="skill-list">
                {learningGoals.map((goal) => <SkillTag key={goal} tone="blue">{goal}</SkillTag>)}
              </div>
            </SectionCard>
          )}
          <SectionCard title="Skills I can share">
            {offeredSkills.length > 0 ? (
              <div className="skill-list">
                {offeredSkills.map((skill) => <SkillTag key={skill} tone="blue">{skill}</SkillTag>)}
              </div>
            ) : (
              <p className="profile-about">No skills added yet.</p>
            )}
          </SectionCard>
        </div>
        {(profile.rating || profile.sessions !== undefined) && (
          <aside className="profile-column profile-sidebar">
            {profile.rating && (
              <SectionCard title="Community rating">
                <div className="reputation-score">
                  <span className="reputation-star"><Icon name="star" size={19} /></span>
                  <strong>{profile.rating}</strong><span> / 5</span>
                  <small>Community rating</small>
                </div>
              </SectionCard>
            )}
            {profile.sessions !== undefined && (
              <SectionCard title="Help sessions completed">
                <div className="reputation-score">
                  <span className="reputation-star"><Icon name="book" size={19} /></span>
                  <strong>{profile.sessions}</strong>
                  <small>Sessions shared</small>
                </div>
              </SectionCard>
            )}
          </aside>
        )}
      </div>
    </>
  )
}
