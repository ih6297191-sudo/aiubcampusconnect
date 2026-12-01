import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, DemoNotice, PageHeading, SkillTag } from '../components/UI.jsx'
import { helpers } from '../data/demoData.js'

const categories = ['All skills', 'Programming', 'Mathematics', 'Design', 'Languages', 'Science']

function HelperCard({ helper }) {
  return (
    <Link
      className="helper-profile-link"
      to={`/students/${helper.id}`}
      aria-label={`View ${helper.name}'s student profile`}
    >
      <article className="helper-profile-card">
        <div className="helper-profile-card__top">
          <Avatar initials={helper.initials} tone={helper.tone} size="large" />
          <span className={`availability availability--${helper.status}`}><i />{helper.availability}</span>
        </div>
        <div className="helper-profile-card__identity">
          <h2>{helper.name}</h2>
          <span>{helper.program} · {helper.year}</span>
        </div>
        <p className="helper-profile-card__headline">{helper.headline}</p>
        <div className="skill-list">
          {helper.skills.map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}
        </div>
        <div className="helper-profile-card__meta">
          <span><Icon name="star" size={14} /> {helper.rating} <span className="meta-muted">· {helper.sessions} sessions</span></span>
          <Icon className="helper-profile-card__arrow" name="arrowUpRight" size={17} />
        </div>
      </article>
    </Link>
  )
}

export default function ExplorePage() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All skills')
  const searchTerm = query.trim().toLowerCase()
  const filteredHelpers = helpers.filter((helper) => {
    const matchesSearch = !searchTerm
      || helper.name.toLowerCase().includes(searchTerm)
      || helper.skills.some((skill) => skill.toLowerCase().includes(searchTerm))
      || helper.program.toLowerCase().includes(searchTerm)
    const matchesCategory = activeCategory === 'All skills' || helper.categories.includes(activeCategory)
    return matchesSearch && matchesCategory
  })

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="LEARN FROM EACH OTHER"
        title="Find a helper"
        description="Explore student profiles, discover a skill to learn, and reach out when you find a good fit."
        actions={<Link className="button button--primary" to="/profile"><Icon name="plus" size={17} /> Offer your skills</Link>}
      />
      <DemoNotice />
      <div className="directory-toolbar">
        <label className="search-field">
          <Icon name="search" size={19} />
          <span className="sr-only">Search by student name, skill, or program</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, skill, or program..."
          />
          <span className="search-field__hint"><Icon name="filter" size={14} /> Search</span>
        </label>
      </div>
      <div className="filter-row" aria-label="Filter by skill category">
        {categories.map((category) => (
          <button
            className={`filter-chip${activeCategory === category ? ' filter-chip--active' : ''}`}
            key={category}
            type="button"
            aria-pressed={activeCategory === category}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
        <span className="filter-count">{filteredHelpers.length} student{filteredHelpers.length === 1 ? '' : 's'}</span>
      </div>
      {filteredHelpers.length > 0 ? (
        <div className="helper-grid">
          {filteredHelpers.map((helper) => <HelperCard key={helper.id} helper={helper} />)}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state__icon"><Icon name="search" size={25} /></span>
          <h2>No matches just yet</h2>
          <p>Try a different name, skill, or category to explore more student profiles.</p>
          <button className="button button--outline button--small" type="button" onClick={() => { setQuery(''); setActiveCategory('All skills') }}>
            Clear filters
          </button>
        </div>
      )}
      <p className="directory-footnote"><Icon name="shield" size={15} /> Demo profiles are illustrative and are not real AIUB student accounts.</p>
    </div>
  )
}
