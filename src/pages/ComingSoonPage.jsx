import Icon from '../components/Icon.jsx'
import { PageHeading, SectionCard } from '../components/UI.jsx'

const SECTION_ICONS = {
  Messages: 'message',
  Notifications: 'bell',
}

export default function ComingSoonPage({ section }) {
  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="CAMPUSCONNECT"
        title={section}
        description={`Your ${section.toLowerCase()} space will be available here.`}
      />
      <SectionCard title={`${section} are coming soon`}>
        <div className="coming-soon-state">
          <span className="coming-soon-state__icon">
            <Icon name={SECTION_ICONS[section] || 'sparkles'} size={24} />
          </span>
          <p>There is nothing to show here yet. Check back later.</p>
        </div>
      </SectionCard>
    </div>
  )
}
