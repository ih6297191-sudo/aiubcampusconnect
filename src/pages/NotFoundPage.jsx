import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

export default function NotFoundPage() {
  return (
    <section className="not-found content-width">
      <span className="not-found__code">404</span>
      <h1>This page is off campus.</h1>
      <p>That link doesn’t lead to a CampusConnect page. Let’s get you back to the community.</p>
      <Link to="/" className="button button--primary">Back to home <Icon name="arrow" size={16} /></Link>
    </section>
  )
}
