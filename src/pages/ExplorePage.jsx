import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, PageHeading, SkillTag } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { getProfileInitials } from '../firebase/profileSchema.js'
import { getPublishedProfilesPage } from '../firebase/profileService.js'
import { getApprovedSkillsForOwners } from '../firebase/skillService.js'
import { DEMO_HELPERS } from '../data/demoHelpers.js'
import { EXPLORE_CATEGORIES, filterHelpers } from '../data/filterHelpers.js'
const SKILL_CATEGORY_MAP = {
  Programming: 'Programming',
  Mathematics: 'Mathematics',
  Design: 'Design',
  Languages: 'English',
  Science: 'Other',
}

function HelperCard({ helper }) {
  const [notice, setNotice] = useState('')
  return (
    <article className={`helper-profile-card${helper.isDemo ? ' helper-profile-card--demo' : ''}`}>
      <div className="helper-profile-card__top">
        <Avatar initials={helper.initials} tone="blue" size="large" />
        <div className="helper-profile-card__badges">
          <span className={`availability availability--${helper.status || 'unknown'}`}>
            <i />{helper.availability}
          </span>
          {helper.isDemo && <span className="demo-profile-badge">DEMO PROFILE</span>}
        </div>
      </div>
      <div className="helper-profile-card__identity">
        <h2>{helper.name}</h2>
        <span>{helper.program} · {helper.year}</span>
      </div>
      <p className="helper-profile-card__bio">{helper.bio}</p>
      <div className="helper-profile-card__skills" aria-label="Skills and subjects offered">
        {helper.skills.map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}
      </div>
      <div className="helper-profile-card__stats">
        <span><Icon name="star" size={15} />{typeof helper.rating === 'number' ? helper.rating.toFixed(1) : 'Not rated'} <small>Rating</small></span>
        <span><Icon name="users" size={15} />{typeof helper.completedSessions === 'number' ? helper.completedSessions : '—'} <small>Sessions</small></span>
      </div>
      {helper.isDemo ? (
        <p className="demo-profile-note">
          Sample data only — this is not a real registered AIUB student.
        </p>
      ) : (
        <p className="live-profile-note"><Icon name="shield" size={14} /> Verified student profile</p>
      )}
      <div className="helper-profile-card__actions">
        {helper.isDemo ? (
          <>
            <button
              className="button button--outline button--small"
              type="button"
              onClick={() => setNotice('Demo profiles do not have a public profile page yet.')}
            >
              View Profile
            </button>
            <button
              className="button button--primary button--small"
              type="button"
              onClick={() => setNotice('Request Help is coming soon for demo profiles. This sample is not a real student.')}
            >
              Request Help
            </button>
          </>
        ) : (
          <>
            <Link className="button button--outline button--small" to={`/students/${helper.id}`}>
              View Profile
            </Link>
            <Link
              className="button button--primary button--small"
              to={`/students/${helper.id}`}
              state={{ openHelpRequest: true }}
            >
              Request Help
            </Link>
          </>
        )}
      </div>
      {notice && <p className="demo-action-notice" role="status">{notice}</p>}
    </article>
  )
}

function getDirectoryErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access to published profiles or approved skills. Confirm the latest rules are deployed.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while loading published profiles.'
}

export default function ExplorePage() {
  const { user } = useFirebaseAuth()
  const [queryText, setQueryText] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [showFilters, setShowFilters] = useState(true)
  const [directory, setDirectory] = useState({
    key: '',
    uid: '',
    profiles: [],
    skills: [],
    cursor: null,
    hasMore: false,
    error: '',
  })
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const requestKey = `${user?.uid || 'demo-preview'}:${retryCount}`
  const isLoading = directory.key !== requestKey
  const currentDirectory = isLoading
    ? { uid: user?.uid || 'demo-preview', profiles: [], skills: [], cursor: null, hasMore: false, error: '' }
    : directory
  const loadError = currentDirectory.error

  useEffect(() => {
    let isCurrent = true

    async function loadFirstPage() {
      if (!user) {
        if (isCurrent) {
          setDirectory({
            key: requestKey,
            uid: 'demo-preview',
            profiles: [],
            skills: [],
            cursor: null,
            hasMore: false,
            error: '',
          })
        }
        return
      }

      try {
        const page = await getPublishedProfilesPage(user)
        const skills = await getApprovedSkillsForOwners(user, page.profiles.map(({ id }) => id))
        if (isCurrent) {
          setDirectory({
            key: requestKey,
            uid: user.uid,
            ...page,
            skills,
            error: '',
          })
        }
      } catch (error) {
        if (isCurrent) {
          setDirectory({
            key: requestKey,
            uid: user.uid,
            profiles: [],
            skills: [],
            cursor: null,
            hasMore: false,
            error: getDirectoryErrorMessage(error),
          })
        }
      }
    }

    void loadFirstPage()
    return () => {
      isCurrent = false
    }
  }, [requestKey, user])

  async function loadMoreProfiles() {
    if (!user || isLoading || !directory.cursor || isLoadingMore) return
    setIsLoadingMore(true)
    setLoadMoreError('')
    try {
      const page = await getPublishedProfilesPage(user, directory.cursor)
      const skills = await getApprovedSkillsForOwners(user, page.profiles.map(({ id }) => id))
      setDirectory((current) => ({
        ...current,
        profiles: [...current.profiles, ...page.profiles],
        skills: [...current.skills, ...skills],
        cursor: page.cursor,
        hasMore: page.hasMore,
      }))
    } catch (error) {
      setLoadMoreError(getDirectoryErrorMessage(error))
    } finally {
      setIsLoadingMore(false)
    }
  }

  function retryDirectory() {
    setLoadMoreError('')
    setRetryCount((count) => count + 1)
  }

  const publishedHelpers = user && currentDirectory.uid === user.uid
    ? currentDirectory.profiles.map((profile) => {
        const approvedSkills = currentDirectory.skills.filter((skill) => skill.ownerUid === profile.id)
        const skills = [...new Set([
          ...(Array.isArray(profile.offeredSkills)
            ? profile.offeredSkills.filter((skill) => typeof skill === 'string')
            : []),
          ...approvedSkills
            .map((skill) => skill.title)
            .filter((title) => typeof title === 'string'),
        ])]
        const categories = [...new Set(
          approvedSkills
            .map((skill) => SKILL_CATEGORY_MAP[skill.category] || 'Other'),
        )]
        return {
          id: profile.id,
          name: profile.displayName,
          initials: getProfileInitials(profile.displayName),
          program: profile.department || 'AIUB Student',
          year: profile.academicYear || 'Semester not added',
          bio: profile.bio || `AIUB ${profile.department || 'student'} open to learning with classmates.`,
          skills,
          categories: categories.length ? categories : ['Other'],
          availability: 'Availability not shared',
          status: 'unknown',
          rating: typeof profile.rating === 'number' ? profile.rating : null,
          completedSessions: typeof profile.sessions === 'number' ? profile.sessions : null,
        }
      })
    : []
  const allHelpers = [...publishedHelpers, ...DEMO_HELPERS]
  const filteredHelpers = filterHelpers(allHelpers, queryText, activeCategory)
  const hasActiveFilters = Boolean(queryText.trim()) || activeCategory !== 'All'
  const activeFilterCount = Number(Boolean(queryText.trim())) + Number(activeCategory !== 'All')

  function clearFilters() {
    setQueryText('')
    setActiveCategory('All')
  }

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="LEARN FROM EACH OTHER"
        title="Explore Helpers"
        description="Find students who can help you learn and grow."
        actions={(
          <>
            <Link className="button button--outline" to="/help-requests">
              <Icon name="message" size={16} /> Help Requests
            </Link>
            <Link className="button button--primary" to="/skills/new">
              <Icon name="plus" size={17} /> Offer a skill
            </Link>
          </>
        )}
      />
      <div className="demo-profiles-notice" role="note">
        <Icon name="sparkles" size={17} />
        <p><strong>Demo profiles are sample data only.</strong> They are not real registered AIUB students. Live verified profiles are marked separately.</p>
      </div>
      <div className="directory-toolbar">
        <label className="search-field">
          <Icon name="search" size={19} />
          <span className="sr-only">Search by skill, subject or student name</span>
          <input
            type="search"
            value={queryText}
            onChange={(event) => setQueryText(event.target.value)}
            placeholder="Search by skill, subject or student name..."
          />
        </label>
        <button
          className="explore-filter-toggle"
          type="button"
          aria-expanded={showFilters}
          aria-controls="explore-category-filters"
          onClick={() => setShowFilters((visible) => !visible)}
        >
          <Icon name="filter" size={17} />
          Filters
          <span>{activeFilterCount || ''}</span>
        </button>
      </div>
      <div
        className="filter-row"
        id="explore-category-filters"
        aria-label="Filter by category"
        hidden={!showFilters}
      >
          {EXPLORE_CATEGORIES.map((category) => (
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
      </div>
      <div className="explore-results-bar">
        <p role="status">{filteredHelpers.length} helper{filteredHelpers.length === 1 ? '' : 's'} found</p>
        {hasActiveFilters && (
          <button className="clear-filters-button" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>
      {isLoading && user && (
        <p className="live-directory-status" role="status">Loading registered student profiles…</p>
      )}
      {loadError && user && (
        <div className="profile-directory-error" role="alert">
          <span>Live profiles could not be loaded: {loadError} Demo profiles are still available below.</span>
          <button className="button button--outline button--small" type="button" onClick={retryDirectory}>
            Try again
          </button>
        </div>
      )}
      {filteredHelpers.length > 0 ? (
        <div className="helper-grid">
          {filteredHelpers.map((helper) => <HelperCard key={helper.id} helper={helper} />)}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state__icon"><Icon name="search" size={25} /></span>
          <h2>No helpers match those filters</h2>
          <p>Try a different search or category to discover more people and skills.</p>
          <button className="button button--outline button--small" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}
      {!isLoading && loadMoreError && (
        <div className="profile-directory-error" role="alert">
          <span>{loadMoreError}</span>
          <button className="button button--outline button--small" type="button" onClick={loadMoreProfiles}>
            Try again
          </button>
        </div>
      )}
      {!isLoading && currentDirectory.hasMore && !loadMoreError && (
        <div className="directory-load-more">
          <button
            className="button button--outline"
            type="button"
            onClick={loadMoreProfiles}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
      <p className="directory-footnote">
        <Icon name="shield" size={15} />
        Live profiles belong to verified students. Every demo profile is clearly labelled and is not a real account.
      </p>
    </div>
  )
}
