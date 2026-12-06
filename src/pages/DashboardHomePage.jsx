import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, DemoNotice, PageHeading, SkillTag } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { DEMO_HELPERS } from '../data/demoHelpers.js'
import { DEMO_UNREAD_COUNTS, formatUnreadCount } from '../data/demoUnreadCounts.js'
import {
  DEMO_DASHBOARD_METRICS,
  DEMO_HELP_GIVEN,
  DEMO_HELP_REQUESTS,
  DEMO_RECENT_ACTIVITY,
  DEMO_STUDENT,
} from '../data/demoDashboard.js'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function RequestStatus({ status }) {
  return (
    <span className={`dashboard-request-status dashboard-request-status--${status.toLowerCase()}`}>
      {status}
    </span>
  )
}

function RequestRow({ request }) {
  return (
    <li className="dashboard-request-row">
      <div className="dashboard-request-row__main">
        <strong>{request.title}</strong>
        <span>{request.category} <span aria-hidden="true">·</span> {request.date}</span>
      </div>
      <RequestStatus status={request.status} />
    </li>
  )
}

function HelperCard({ helper }) {
  const [showNotice, setShowNotice] = useState(false)

  return (
    <article className="dashboard-helper-card">
      <div className="dashboard-helper-card__person">
        <Avatar initials={helper.initials} tone="blue" />
        <div>
          <strong>{helper.name}</strong>
          <span>{helper.program}</span>
        </div>
      </div>
      <div className="dashboard-helper-card__skills">
        {helper.skills.slice(0, 2).map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}
      </div>
      <div className="dashboard-helper-card__footer">
        <span className="dashboard-helper-card__rating"><Icon name="star" size={14} /> {helper.rating.toFixed(1)}</span>
        <button
          className="dashboard-text-button"
          type="button"
          aria-expanded={showNotice}
          onClick={() => setShowNotice((visible) => !visible)}
        >
          View Profile
        </button>
      </div>
      {showNotice && (
        <p className="dashboard-inline-note" role="status">
          This is a demo profile. Visit Explore Helpers to browse sample profiles.
        </p>
      )}
    </article>
  )
}

export default function DashboardHomePage() {
  const { user } = useFirebaseAuth()
  const [showSkillsPlaceholder, setShowSkillsPlaceholder] = useState(false)
  const [expandedRequest, setExpandedRequest] = useState('')
  const unreadNotifications = DEMO_UNREAD_COUNTS.notifications
  const greeting = getGreeting()
  const studentName = user?.displayName?.trim() || user?.email?.split('@')[0] || 'Welcome'
  const initials = user ? studentName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || DEMO_STUDENT.initials : 'CC'
  const titleText = user ? `${greeting}, ${studentName}` : 'Welcome to CampusConnect'

  return (
    <div className="page-wrap content-width dashboard-home">
      <PageHeading
        eyebrow="YOUR CAMPUSCONNECT DASHBOARD"
        title={titleText}
        description="Ready to learn something new today?"
        actions={(
          <div className="dashboard-welcome-actions">
            <Avatar initials={initials} tone="blue" size="large" />
            <Link
              className="dashboard-notification-link"
              to="/notifications"
              aria-label={`Notifications, ${unreadNotifications} unread demo notifications`}
            >
              <Icon name="bell" size={20} />
              {unreadNotifications > 0 && (
                <span className="dashboard-notification-link__badge" aria-hidden="true">
                  {formatUnreadCount(unreadNotifications)}
                </span>
              )}
            </Link>
          </div>
        )}
      />

      <DemoNotice>
        Dashboard preview · Activity, requests, and counts below are sample data only.
      </DemoNotice>

      <section className="dashboard-home__quick-section" aria-labelledby="dashboard-quick-title">
        <div className="dashboard-home__section-heading">
          <div>
            <span className="eyebrow">TAKE YOUR NEXT STEP</span>
            <h2 id="dashboard-quick-title">Quick actions</h2>
          </div>
        </div>
        <div className="dashboard-quick-actions">
          <Link className="dashboard-action-card dashboard-action-card--blue" to="/explore">
            <span className="dashboard-action-card__icon"><Icon name="search" size={20} /></span>
            <span className="dashboard-action-card__copy">
              <strong>Find a Helper</strong>
              <small>Explore students and skills</small>
            </span>
            <Icon className="dashboard-action-card__arrow" name="arrow" size={17} />
          </Link>
          <button
            className="dashboard-action-card dashboard-action-card--green"
            type="button"
            aria-expanded={showSkillsPlaceholder}
            onClick={() => setShowSkillsPlaceholder((visible) => !visible)}
          >
            <span className="dashboard-action-card__icon"><Icon name="sparkles" size={20} /></span>
            <span className="dashboard-action-card__copy">
              <strong>Offer Your Skills</strong>
              <small>Share what you can teach</small>
            </span>
            <Icon className="dashboard-action-card__arrow" name="arrow" size={17} />
          </button>
          <Link className="dashboard-action-card dashboard-action-card--violet" to="/help-requests">
            <span className="dashboard-action-card__icon"><Icon name="plus" size={20} /></span>
            <span className="dashboard-action-card__copy">
              <strong>Create Help Request</strong>
              <small>Ask your campus community</small>
            </span>
            <Icon className="dashboard-action-card__arrow" name="arrow" size={17} />
          </Link>
        </div>
        {showSkillsPlaceholder && (
          <div className="dashboard-placeholder" role="status">
            <span className="dashboard-placeholder__icon"><Icon name="sparkles" size={18} /></span>
            <div>
              <strong>Offer Your Skills — coming soon</strong>
              <p>This prototype does not save skill listings yet. Your real skills will not be changed.</p>
            </div>
            <button type="button" aria-label="Close skill placeholder" onClick={() => setShowSkillsPlaceholder(false)}>
              <Icon name="close" size={17} />
            </button>
          </div>
        )}
      </section>

      <section className="dashboard-home__metrics-section" aria-labelledby="dashboard-metrics-title">
        <div className="dashboard-home__section-heading">
          <div>
            <span className="eyebrow">YOUR PROGRESS</span>
            <h2 id="dashboard-metrics-title">Activity overview</h2>
          </div>
          <span className="dashboard-sample-label">DEMO DATA</span>
        </div>
        <div className="dashboard-metrics">
          {DEMO_DASHBOARD_METRICS.map((metric) => (
            <article className="dashboard-metric-card" key={metric.id}>
              <span className={`dashboard-metric-card__icon dashboard-metric-card__icon--${metric.tone}`}>
                <Icon name={metric.icon} size={19} />
              </span>
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </article>
          ))}
        </div>
      </section>

      <div className="dashboard-home__content-grid">
        <div className="dashboard-home__main">
          <section className="dashboard-home__panel" id="my-help-requests" aria-labelledby="my-help-requests-title">
            <div className="dashboard-home__panel-heading">
              <div>
                <span className="eyebrow">LEARN SOMETHING NEW</span>
                <h2 id="my-help-requests-title">My Help Requests</h2>
              </div>
              <Link className="dashboard-text-link" to="/help-requests">View All <Icon name="arrow" size={14} /></Link>
            </div>
            <ul className="dashboard-request-list">
              {DEMO_HELP_REQUESTS.map((request) => <RequestRow key={request.id} request={request} />)}
            </ul>
          </section>

          <section className="dashboard-home__panel" aria-labelledby="help-giving-title">
            <div className="dashboard-home__panel-heading">
              <div>
                <span className="eyebrow">SHARE WHAT YOU KNOW</span>
                <h2 id="help-giving-title">Help I’m Giving</h2>
              </div>
            </div>
            <ul className="dashboard-giving-list">
              {DEMO_HELP_GIVEN.map((request) => {
                const isExpanded = expandedRequest === request.id
                return (
                  <li className="dashboard-giving-row" key={request.id}>
                    <div className="dashboard-giving-row__main">
                      <strong>{request.title}</strong>
                      <span>Helping {request.requester}</span>
                    </div>
                    <RequestStatus status={request.status} />
                    <button
                      className="dashboard-text-button dashboard-giving-row__details"
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedRequest(isExpanded ? '' : request.id)}
                    >
                      {isExpanded ? 'Hide details' : 'View Details'}
                    </button>
                    {isExpanded && <p className="dashboard-giving-row__description">{request.details}</p>}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <aside className="dashboard-home__sidebar">
          <section className="dashboard-home__panel dashboard-recommendations" aria-labelledby="recommended-title">
            <div className="dashboard-home__panel-heading">
              <div>
                <span className="eyebrow">PEER LEARNING</span>
                <h2 id="recommended-title">Recommended Helpers</h2>
              </div>
              <Link className="dashboard-icon-link" to="/explore" aria-label="Explore all helpers">
                <Icon name="arrowUpRight" size={17} />
              </Link>
            </div>
            <div className="dashboard-helper-strip" aria-label="Demo recommended helpers">
              {DEMO_HELPERS.slice(0, 3).map((helper) => <HelperCard key={helper.id} helper={helper} />)}
            </div>
            <Link className="dashboard-panel-footer-link" to="/explore">Explore all helpers <Icon name="arrow" size={14} /></Link>
          </section>

          <section className="dashboard-home__panel" aria-labelledby="recent-activity-title">
            <div className="dashboard-home__panel-heading">
              <div>
                <span className="eyebrow">WHAT’S HAPPENING</span>
                <h2 id="recent-activity-title">Recent Activity</h2>
              </div>
              <span className="dashboard-sample-label">SAMPLE</span>
            </div>
            <ol className="dashboard-activity-list">
              {DEMO_RECENT_ACTIVITY.map((activity) => (
                <li className="dashboard-activity-item" key={activity.id}>
                  <span className="dashboard-activity-item__icon"><Icon name={activity.icon} size={16} /></span>
                  <div>
                    <p>{activity.text}</p>
                    <time>{activity.time}</time>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}
