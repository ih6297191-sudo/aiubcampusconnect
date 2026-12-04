import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import SkillForm from '../components/SkillForm.jsx'
import { PageHeading, SectionCard } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { createSkill } from '../firebase/skillService.js'

export default function NewSkillPage() {
  const { user } = useFirebaseAuth()
  const [success, setSuccess] = useState('')

  async function handleCreateSkill(form) {
    await createSkill(user, form)
    setSuccess('Your skill was submitted and is waiting for review.')
  }

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="SHARE WHAT YOU KNOW"
        title="Offer a skill"
        description="Describe something you can help a fellow AIUB student learn. New listings are reviewed before they appear publicly."
        actions={<Link className="button button--outline" to="/skills/mine"><Icon name="book" size={16} /> My skills</Link>}
      />
      <SectionCard title="Skill details">
        {success && <p className="skill-form__notice" role="status">{success}</p>}
        <SkillForm submitLabel="Submit for review" onSubmit={handleCreateSkill} />
      </SectionCard>
    </div>
  )
}
