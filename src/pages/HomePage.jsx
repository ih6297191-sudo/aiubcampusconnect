import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, SkillTag } from '../components/UI.jsx'

const benefits = [
  { icon: 'users', title: 'Made for your campus', text: 'Meet fellow AIUB students who understand your courses and campus life.' },
  { icon: 'heart', title: 'Exchange, not expense', text: 'Get help through a generous community—no money changes hands.' },
  { icon: 'shield', title: 'Trust grows together', text: 'Build your reputation by showing up, sharing skills, and giving helpful feedback.' },
]

const howItWorks = [
  { number: '01', title: 'Share what you know', text: 'Add a few skills you can offer and the things you are curious to learn.' },
  { number: '02', title: 'Find your people', text: 'Browse student profiles and find someone who is a good fit.' },
  { number: '03', title: 'Learn side by side', text: 'Meet, swap knowledge, and leave the next person a little more confident.' },
]

const rotatingWords = ['learn', 'build', 'grow']
const previewItems = [
  {
    id: 'share',
    mark: '+',
    title: 'Share what you know',
    detail: 'Create a skill listing for classmates.',
    tags: ['Offer a skill', 'Peer learning'],
  },
  {
    id: 'discover',
    mark: 'E',
    title: 'Find a campus helper',
    detail: 'Browse verified student profiles.',
    tags: ['Student profiles', 'Skill exchange'],
  },
]
const communityMarks = ['L', 'S', 'G', 'C']

export default function HomePage() {
  const [activeWord, setActiveWord] = useState(0)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return undefined

    const intervalId = window.setInterval(() => {
      setActiveWord((word) => (word + 1) % rotatingWords.length)
    }, 2800)

    return () => window.clearInterval(intervalId)
  }, [])

  return (
    <>
      <section className="home-hero">
        <div className="home-hero__inner content-width">
          <div className="home-hero__copy">
            <span className="eyebrow"><span className="eyebrow__dot" /> AIUB STUDENTS, LEARNING TOGETHER</span>
            <h1>
              Your campus is full of people who can help you{' '}
              <span className="hero-rotating-word" key={rotatingWords[activeWord]} aria-live="polite">
                {rotatingWords[activeWord]}.
              </span>
            </h1>
            <p>Find a study partner, share a skill, and make campus learning feel a little more human.</p>
            <div className="home-hero__actions">
              <Link
                className="button button--primary"
                to="/explore"
                title="Choose a helper to create a request"
              >
                Create Help Request <Icon name="arrow" size={17} />
              </Link>
              <Link className="button button--outline" to="/help-requests">Help Requests</Link>
              <Link className="button button--outline" to="/skills/new">Offer your skills</Link>
            </div>
            <div className="home-hero__reassurance">
              <Icon name="shield" size={16} />
              <span>Student-to-student. No money exchanged.</span>
            </div>
          </div>
          <div className="home-preview">
            <div className="preview-topline">
              <div><span className="preview-overline">YOUR CAMPUS, CLOSER</span><strong>Knowledge is all around you.</strong></div>
              <span className="preview-live"><i /> PEER LEARNING</span>
            </div>
            <div className="preview-search"><Icon name="search" size={16} /> Find a skill to learn <span>⌕</span></div>
            <div className="preview-label">WAYS TO TAKE PART</div>
            {previewItems.map((item, index) => (
              <Link
                className="preview-helper"
                key={item.id}
                to={index === 0 ? '/skills/new' : '/explore'}
                aria-label={item.title}
              >
                <Avatar initials={item.mark} tone={index === 0 ? 'teal' : 'blue'} />
                <div className="preview-helper__info">
                  <strong>{item.title}</strong>
                  <span>{item.detail}</span>
                  <div>{item.tags.map((tag) => <SkillTag key={tag}>{tag}</SkillTag>)}</div>
                </div>
                <Icon name="chevron" size={17} />
              </Link>
            ))}
            <Link className="preview-link" to="/explore">Explore the student directory <Icon name="arrowUpRight" size={15} /></Link>
            <div className="preview-note"><Icon name="sparkles" size={16} /><span><strong>Small swaps, real growth.</strong><br />A little help goes a long way.</span></div>
          </div>
        </div>
      </section>

      <section className="home-benefits content-width">
        <div className="section-intro">
          <span className="eyebrow">A BETTER WAY TO LEARN</span>
          <h2>Campus is better <span>when we share.</span></h2>
          <p>There is a future tutor, teammate, or study partner in the room. CampusConnect helps you find them.</p>
        </div>
        <div className="benefit-grid">
          {benefits.map((benefit) => (
            <article className="benefit-card" key={benefit.title}>
              <span className="benefit-card__icon"><Icon name={benefit.icon} size={20} /></span>
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-how">
        <div className="content-width">
          <div className="section-intro section-intro--center">
            <span className="eyebrow">SIMPLE BY DESIGN</span>
            <h2>From “I’m stuck” to <span>“I’ve got this.”</span></h2>
            <p>Three small steps bring campus knowledge a little closer.</p>
          </div>
          <div className="home-steps">
            {howItWorks.map((step) => (
              <article className="home-step" key={step.number}>
                <span className="home-step__number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
          <div className="home-how__action"><Link className="button button--outline" to="/about">How CampusConnect works <Icon name="arrow" size={16} /></Link></div>
        </div>
      </section>

      <section className="home-community content-width">
        <div className="home-community__panel">
          <div className="home-community__copy">
            <span className="eyebrow eyebrow--light">THE CAMPUSCONNECT WAY</span>
            <h2>Give Help.<br />Get Help.<br /><span>Grow Together.</span></h2>
            <p>Everyone starts as a learner. Everyone has something worth sharing. Make your next class connection count.</p>
            <Link className="button button--white" to="/auth">Join your community <Icon name="arrow" size={16} /></Link>
          </div>
          <div className="home-community__art" aria-hidden="true">
            <div className="home-community__orbit home-community__orbit--outer" />
            <div className="home-community__orbit home-community__orbit--inner" />
            <div className="home-community__core"><Icon name="users" size={34} /></div>
            {communityMarks.map((mark, index) => (
              <span className={`home-community__avatar home-community__avatar--${index + 1}`} key={mark}>{mark}</span>
            ))}
            <span className="home-community__tag home-community__tag--learn">Learn</span>
            <span className="home-community__tag home-community__tag--share">Share</span>
            <span className="home-community__tag home-community__tag--grow">Grow</span>
          </div>
        </div>
      </section>
    </>
  )
}
