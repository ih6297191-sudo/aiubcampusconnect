import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { DemoNotice, PageHeading } from '../components/UI.jsx'

const principles = [
  { icon: 'heart', number: '01', title: 'Help is a two-way street', text: 'Every student has something to teach and something to learn. We make room for both.' },
  { icon: 'users', number: '02', title: 'Campus comes first', text: 'Built around the shared classes, experiences, and everyday life of AIUB students.' },
  { icon: 'star', number: '03', title: 'Trust is earned together', text: 'Showing up, sharing generously, and giving thoughtful feedback helps a community grow.' },
]

export default function AboutPage() {
  return (
    <div className="about-page">
      <div className="content-width page-wrap">
        <PageHeading
          eyebrow="ABOUT CAMPUSCONNECT"
          title={<>A campus where knowledge <span>moves both ways.</span></>}
          description="CampusConnect is a student-to-student skill exchange for the things that happen between lectures, in study groups, and across campus."
        />
        <DemoNotice>Firebase-backed profiles are private by default; skill listings are reviewed before they appear publicly.</DemoNotice>

        <section className="about-story panel">
          <div className="about-story__icon"><Icon name="compass" size={24} /></div>
          <div>
            <span className="eyebrow">WHY WE’RE HERE</span>
            <h2>Sometimes the best help is already sitting next to you.</h2>
            <p>University brings together students with different strengths, interests, and ways of thinking. CampusConnect gives those skills a place to meet—so asking for help feels natural and offering it feels worthwhile.</p>
          </div>
          <div className="about-story__aside">
            <span>OUR NORTH STAR</span>
            <strong>Give Help.<br />Get Help.<br /><em>Grow Together.</em></strong>
          </div>
        </section>

        <section className="about-principles">
          <div className="section-intro">
            <span className="eyebrow">A SHARED CAMPUS PHILOSOPHY</span>
            <h2>Learning works better <span>together.</span></h2>
            <p>Skill exchange is more than finding a quick answer. It is a habit of looking out for each other.</p>
          </div>
          <div className="principle-grid">
            {principles.map((principle) => (
              <article className="principle-card" key={principle.number}>
                <div className="principle-card__top"><span><Icon name={principle.icon} size={19} /></span><small>{principle.number}</small></div>
                <h3>{principle.title}</h3>
                <p>{principle.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-exchange">
          <div className="about-exchange__heading">
            <span className="eyebrow eyebrow--light">HOW SKILL EXCHANGE WORKS</span>
            <h2>No price tags.<br />Just give and get.</h2>
            <p>Students connect around a shared interest. One might explain calculus; another might offer feedback on a portfolio. Both leave with something new.</p>
          </div>
          <div className="exchange-flow">
            <div className="exchange-flow__person"><span className="exchange-initial exchange-initial--a">A</span><strong>Share what you know</strong><small>Figma basics</small></div>
            <div className="exchange-flow__center"><Icon name="arrow" size={20} /><span>SKILL SWAP</span><Icon name="arrow" size={20} /></div>
            <div className="exchange-flow__person"><span className="exchange-initial exchange-initial--b">M</span><strong>Learn something new</strong><small>React fundamentals</small></div>
          </div>
        </section>
        <div className="about-cta">
          <div><span className="eyebrow">YOUR NEXT STEP</span><h2>There’s always something worth sharing.</h2></div>
          <Link className="button button--primary" to="/explore">Explore the community <Icon name="arrow" size={16} /></Link>
        </div>
      </div>
    </div>
  )
}
