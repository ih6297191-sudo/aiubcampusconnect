import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

export default function NotFoundPage({
  title = 'This page is off campus.',
  description = 'That link doesn’t lead to a CampusConnect page. Let’s get you back to the community.',
  backTo = '/',
  linkText = 'Back to home',
}) {
  return (
    <section className="not-found content-width">
      <span className="not-found__code">404</span>
      <h1>{title}</h1>
      <p>{description}</p>
      <Link to={backTo} className="button button--primary">{linkText} <Icon name="arrow" size={16} /></Link>
    </section>
  )
}
