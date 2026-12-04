import { Link } from 'react-router-dom'
import { PageHeading } from '../components/UI.jsx'

// Review and replace this placeholder legal copy before any real launch.
const LEGAL_CONTENT = {
  privacy: {
    eyebrow: 'YOUR PRIVACY',
    title: 'Privacy',
    introduction: 'CampusConnect is a student project for AIUB students to learn from one another. This page is a plain-language placeholder, not legal advice.',
    sections: [
      {
        title: 'Information we collect',
        paragraphs: [
          'When you create an account or profile, we collect your name, AIUB student email address, department, academic year, learning goals, and skills you offer. Help requests and reports you submit are also stored so the peer-learning service can work and administrators can respond to safety concerns.',
        ],
      },
      {
        title: 'How information is used',
        paragraphs: [
          'Your account details are used to verify eligibility and provide your account. If you choose to publish your profile, your name, department, academic year, and offered skills can appear in Explore to other verified students. Private profile details are available to you and authorized administrators.',
          'Help-request details are visible to the students involved in that request and authorized administrators. Reports are available to administrators for review.',
        ],
      },
      {
        title: 'Your choices and data',
        paragraphs: [
          'You can edit your profile and turn off its visibility in Explore. Contact the project administrators if you need help with account deletion or a privacy concern. Data is stored using Firebase services configured for this project.',
        ],
      },
      {
        title: 'Questions',
        paragraphs: [
          'This project does not yet have a formal privacy contact or retention schedule. Ask the project team before sharing information you do not want other students involved in a request to see.',
        ],
      },
    ],
  },
  terms: {
    eyebrow: 'COMMUNITY GUIDELINES',
    title: 'Terms',
    introduction: 'CampusConnect is a student peer-learning project. By using it, you agree to participate respectfully and use it only for legitimate learning and skill exchange.',
    sections: [
      {
        title: 'Eligibility and accounts',
        paragraphs: [
          'The service is intended for students using a verified AIUB student email address. Keep your account information accurate and do not impersonate another person.',
        ],
      },
      {
        title: 'Respectful use',
        paragraphs: [
          'Use profiles, skills, and help requests for learning. Do not post unlawful, abusive, discriminatory, harassing, misleading, or unsafe content. Do not publish private contact information in a public profile. Share contact details only when you are comfortable doing so.',
        ],
      },
      {
        title: 'Safety and moderation',
        paragraphs: [
          'You can report a profile or request that concerns you. Administrators may review reports and moderate skill listings. CampusConnect is a student project and does not guarantee a response, a particular learning outcome, or the conduct of another student.',
        ],
      },
      {
        title: 'Project status',
        paragraphs: [
          'The service may change while it is being developed. Do not use it as an emergency service or share sensitive personal information in a request.',
        ],
      },
    ],
  },
}

export default function LegalPage({ type }) {
  const content = LEGAL_CONTENT[type]
  if (!content) return null

  return (
    <div className="page-wrap content-width legal-page">
      <PageHeading eyebrow={content.eyebrow} title={content.title} description={content.introduction} />
      <div className="legal-content">
        {content.sections.map((section) => (
          <section className="legal-section" key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
        <p className="legal-page__notice">
          This placeholder must be reviewed and updated by the project owner before a real launch.
        </p>
        <Link className="subtle-link" to="/">Back to CampusConnect</Link>
      </div>
    </div>
  )
}
