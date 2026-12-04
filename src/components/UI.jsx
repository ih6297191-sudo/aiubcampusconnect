import Icon from './Icon.jsx'

export function Avatar({ initials, tone = 'blue', size = 'medium' }) {
  return (
    <span className={`avatar avatar--${tone} avatar--${size}`} aria-hidden="true">
      {initials}
    </span>
  )
}

export function SkillTag({ children, tone = 'default' }) {
  return <span className={`skill-tag skill-tag--${tone}`}>{children}</span>
}

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-heading__actions">{actions}</div>}
    </div>
  )
}

export function DemoNotice({ children = 'Frontend preview · Sample data only' }) {
  return (
    <div className="demo-notice">
      <span className="demo-notice__icon"><Icon name="sparkles" size={16} /></span>
      <span>{children}</span>
    </div>
  )
}

export function SectionCard({ id, title, action, children, className = '' }) {
  return (
    <section id={id} className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel__header">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function SectionLabel({ children, action }) {
  return (
    <div className="section-label">
      <h2>{children}</h2>
      {action}
    </div>
  )
}
