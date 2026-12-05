import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, PageHeading, SkillTag } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { getProfileInitials } from '../firebase/profileSchema.js'
import { getPublishedProfilesPage } from '../firebase/profileService.js'
import { getApprovedSkillsForOwners } from '../firebase/skillService.js'
import { ALL_SKILLS_CATEGORY, SKILL_CATEGORIES } from '../data/skillCategories.js'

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
          <span><Icon name="shield" size={14} /> Published student profile</span>
          <Icon className="helper-profile-card__arrow" name="arrowUpRight" size={17} />
        </div>
      </article>
    </Link>
  )
}

function DirectorySkeleton() {
  return (
    <div className="directory-skeleton-grid" role="status" aria-label="Loading published profiles">
      {[0, 1, 2].map((item) => (
        <div className="directory-skeleton" key={item}>
          <span />
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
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
  const [activeCategory, setActiveCategory] = useState(ALL_SKILLS_CATEGORY)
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
  const requestKey = `${user.uid}:${retryCount}`
  const isLoading = directory.key !== requestKey
  const currentDirectory = isLoading
    ? { uid: user.uid, profiles: [], skills: [], cursor: null, hasMore: false, error: '' }
    : directory
  const loadError = currentDirectory.error

  useEffect(() => {
    let isCurrent = true

    async function loadFirstPage() {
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
    if (isLoading || !directory.cursor || isLoadingMore) return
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

  const publishedHelpers = currentDirectory.uid === user.uid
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
        return {
          id: profile.id,
          name: profile.displayName,
          initials: getProfileInitials(profile.displayName),
          tone: 'blue',
          program: profile.department || 'AIUB Student',
          year: profile.academicYear || 'Semester not added',
          headline: skills.length
            ? `Ready to share ${skills[0]} with a fellow student.`
            : 'Open to connecting with fellow AIUB students.',
          skills,
          categories: [...new Set(
            approvedSkills
              .map((skill) => skill.category)
              .filter((category) => SKILL_CATEGORIES.includes(category)),
          )],
          availability: 'Published profile',
          status: 'available',
        }
      })
    : []
  const searchTerm = queryText.trim().toLowerCase()
  const filteredHelpers = publishedHelpers.filter((helper) => {
    const matchesSearch = !searchTerm
      || helper.name.toLowerCase().includes(searchTerm)
      || helper.skills.some((skill) => skill.toLowerCase().includes(searchTerm))
      || helper.program.toLowerCase().includes(searchTerm)
    const matchesCategory = activeCategory === ALL_SKILLS_CATEGORY
      || helper.categories.includes(activeCategory)
    return matchesSearch && matchesCategory
  })
  const filterCategories = [ALL_SKILLS_CATEGORY, ...SKILL_CATEGORIES]

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="LEARN FROM EACH OTHER"
        title="Find a helper"
        description="Explore student profiles, discover a skill to learn, and reach out when you find a good fit."
        actions={<Link className="button button--primary" to="/skills/new"><Icon name="plus" size={17} /> Offer a skill</Link>}
      />
      <div className="directory-toolbar">
        <label className="search-field">
          <Icon name="search" size={19} />
          <span className="sr-only">Search by student name, skill, or program</span>
          <input
            type="search"
            value={queryText}
            onChange={(event) => setQueryText(event.target.value)}
            placeholder="Search by name, skill, or program..."
          />
          <span className="search-field__hint"><Icon name="filter" size={14} /> Search</span>
        </label>
      </div>
      <div className="filter-row" aria-label="Filter by skill category">
        {filterCategories.map((category) => (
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
      {isLoading ? (
        <DirectorySkeleton />
      ) : loadError ? (
        <div className="profile-directory-error" role="alert">
          <span>{loadError}</span>
          <button className="button button--outline button--small" type="button" onClick={retryDirectory}>
            Try again
          </button>
        </div>
      ) : filteredHelpers.length > 0 ? (
        <div className="helper-grid">
          {filteredHelpers.map((helper) => <HelperCard key={helper.id} helper={helper} />)}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state__icon"><Icon name="search" size={25} /></span>
          <h2>{currentDirectory.profiles.length === 0 ? 'No helpers yet' : 'No matches just yet'}</h2>
          <p>
            {currentDirectory.profiles.length === 0
              ? 'No students have published a profile yet. Check back soon or share your own skills.'
              : 'Try a different name, skill, or category to explore more student profiles.'}
          </p>
          {currentDirectory.profiles.length > 0 ? (
            <button className="button button--outline button--small" type="button" onClick={() => { setQueryText(''); setActiveCategory(ALL_SKILLS_CATEGORY) }}>
              Clear filters
            </button>
          ) : (
            <Link className="button button--outline button--small" to="/profile">Publish your profile</Link>
          )}
        </div>
      )}
      {!isLoading && !loadError && loadMoreError && (
        <div className="profile-directory-error" role="alert">
          <span>{loadMoreError}</span>
          <button className="button button--outline button--small" type="button" onClick={loadMoreProfiles}>
            Try again
          </button>
        </div>
      )}
      {!isLoading && !loadError && currentDirectory.hasMore && !loadMoreError && (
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
      <p className="directory-footnote"><Icon name="shield" size={15} /> Published profiles belong to verified students; skill listings are reviewed before appearing here.</p>
    </div>
  )
}
