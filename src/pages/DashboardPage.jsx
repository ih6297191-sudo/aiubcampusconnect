import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, DemoNotice, MetricCard, PageHeading, SectionCard, SkillTag } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { dashboardData, demoNote, helpers } from '../data/demoData.js'

function ActivityList() {
  return (
    <div className="activity-list">
      {dashboardData.activity.map((item) => (
        <div className="activity-item" key={item.title}>
          <span className="activity-item__icon"><Icon name={item.icon} size={16} /></span>
          <span className="activity-item__copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useFirebaseAuth()
  const studentName = user?.displayName?.trim() || user?.email?.split('@')[0] || 'student'

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="YOUR CAMPUS SPACE"
        title={`Welcome, ${studentName}`}
        description="A quick look at your learning community and what’s happening this week."
        actions={<Link className="button button--primary" to="/explore"><Icon name="search" size={16} /> Find a helper</Link>}
      />
      <DemoNotice>{demoNote}</DemoNotice>
      <div className="dashboard-stats">
        <MetricCard icon="users" label="Connections" value="8" detail="Students you’ve met" tone="blue" />
        <MetricCard icon="book" label="Skills offered" value="2" detail="Ways you can help" tone="mint" />
        <MetricCard icon="check" label="Sessions completed" value="6" detail="Learning together" tone="violet" />
        <MetricCard icon="star" label="Community rating" value="4.9" detail="From 5 peer notes" tone="amber" />
      </div>
      <div className="dashboard-layout">
        <div className="dashboard-column">
          <SectionCard
            title="Profile completion"
            action={<Link className="subtle-link" to="/profile">View profile <Icon name="arrow" size={14} /></Link>}
            className="completion-panel"
          >
            <div className="completion-row">
              <Avatar initials={dashboardData.student.initials} tone="blue" size="large" />
              <div className="completion-row__copy">
                <strong>{dashboardData.profileCompletion}% complete</strong>
                <span>Add the skills you want to learn next.</span>
              </div>
              <span className="completion-percent">{dashboardData.profileCompletion}%</span>
            </div>
            <div className="progress-track" role="progressbar" aria-label="Profile completion" aria-valuenow={dashboardData.profileCompletion} aria-valuemin="0" aria-valuemax="100">
              <span style={{ width: `${dashboardData.profileCompletion}%` }} />
            </div>
            <div className="completion-next"><Icon name="sparkles" size={15} /> Add learning goals to help others find a good match.</div>
          </SectionCard>
          <SectionCard title="Help requests" action={<Link className="subtle-link" to="/explore">Browse helpers <Icon name="arrow" size={14} /></Link>}>
            <div className="request-list">
              {dashboardData.helpRequests.map((request) => (
                <article className="request-item" key={request.title}>
                  <span className="request-item__icon"><Icon name="message" size={17} /></span>
                  <div className="request-item__copy">
                    <strong>{request.title}</strong>
                    <span>{request.category} <i /> {request.date}</span>
                  </div>
                  <span className={`request-status request-status--${request.status.toLowerCase()}`}>{request.status}</span>
                </article>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Recent activity">
            <ActivityList />
          </SectionCard>
        </div>
        <aside className="dashboard-column dashboard-sidebar">
          <SectionCard title="Skills you offer" action={<Link className="icon-link" to="/profile" aria-label="Manage your profile"><Icon name="arrowUpRight" size={16} /></Link>}>
            <div className="skill-list">
              {dashboardData.skillsOffered.map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}
            </div>
            <p className="panel-helper-text">Small skills can make a big difference to a classmate.</p>
          </SectionCard>
          <SectionCard title="Suggested for you" action={<Link className="subtle-link" to="/explore">Explore all <Icon name="arrow" size={14} /></Link>}>
            <div className="suggested-list">
              {helpers.slice(0, 3).map((helper) => (
                <div className="suggested-person" key={helper.id}>
                  <Avatar initials={helper.initials} tone={helper.tone} />
                  <div><strong>{helper.name}</strong><span>{helper.skills[0]}</span></div>
                  <Link to={`/students/${helper.id}`} aria-label={`View ${helper.name}'s profile`}><Icon name="chevron" size={16} /></Link>
                </div>
              ))}
            </div>
          </SectionCard>
          <div className="dashboard-tip">
            <span><Icon name="sparkles" size={19} /></span>
            <h2>Good learning starts with a hello.</h2>
            <p>Send a friendly message when you find a skill you’d like to explore.</p>
            <Link to="/explore">Meet the community <Icon name="arrow" size={15} /></Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
