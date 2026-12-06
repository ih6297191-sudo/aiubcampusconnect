import Icon from '../components/Icon.jsx'
import { Link } from 'react-router-dom'
import { PageHeading } from '../components/UI.jsx'

const SECTION_CONTENT = {
  Messages: {
    icon: 'message',
    description: 'A dedicated space for student conversations is planned for a future release.',
    heading: 'Your conversations will appear here',
    detail: 'Messaging is not enabled yet. You can still browse helper profiles and explore the community.',
    note: 'The unread count shown beside Messages is demo data. No real messages are stored or sent.',
    action: 'Explore helpers',
    to: '/explore',
  },
  Notifications: {
    icon: 'bell',
    description: 'CampusConnect updates will have a dedicated home here.',
    heading: 'Notifications are in preview',
    detail: 'Notification delivery is not enabled yet, so this page does not display real account activity.',
    note: 'The unread count shown beside Notifications is demo data and does not represent real alerts.',
    action: 'Back to dashboard',
    to: '/',
  },
}

export default function ComingSoonPage({ section }) {
  const content = SECTION_CONTENT[section] || {
    icon: 'sparkles',
    description: `Your ${section.toLowerCase()} space is being prepared.`,
    heading: `${section} are coming soon`,
    detail: 'This section is not available yet.',
    note: '',
    action: 'Back to dashboard',
    to: '/',
  }

  return (
    <div className="page-wrap content-width coming-soon-page">
      <PageHeading
        eyebrow="CAMPUSCONNECT"
        title={section}
        description={content.description}
      />
      <section className="panel coming-soon-panel" aria-labelledby="coming-soon-title">
        <div className="coming-soon-state">
          <span className="coming-soon-state__icon">
            <Icon name={content.icon} size={24} />
          </span>
          <span className="coming-soon-state__label">EARLY PREVIEW</span>
          <h2 id="coming-soon-title">{content.heading}</h2>
          <p>{content.detail}</p>
          {content.note && <p className="coming-soon-state__note">{content.note}</p>}
          <Link className="button button--primary" to={content.to}>{content.action}</Link>
        </div>
      </section>
    </div>
  )
}
