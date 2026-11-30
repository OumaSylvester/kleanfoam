import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'

export function About() {
  return (
    <ContentPage
      title={
        <>
          Care built around <em>your everyday.</em>
        </>
      }
    >
      <p>
        Kleanfoam Group brings together cleaning, laundry and automotive care
        for people and businesses looking for a considered, dependable service
        partner. Our approach is simple: understand what you need, communicate
        clearly and treat every job with care.
      </p>
      <Button to="/request-quote">Request a quote</Button>
    </ContentPage>
  )
}

export default About
