import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'

export function About() {
  return (
    <>
      <SeoHead
        title="About Us"
        description="Learn about Kleanfoam Group's three divisions: laundry services, residential & office cleaning, and car wash & car detailing."
        canonicalPath="/about"
      />
      <ContentPage
        title={
          <>
            Care built around <em>your everyday.</em>
          </>
        }
      >
        <p>
          Kleanfoam Group brings together laundry services, residential &amp;
          office cleaning, and car wash &amp; car detailing for individuals and
          businesses looking for a dependable, detail-oriented partner.
        </p>

        <div className="about-pillars">
          <article className="about-card">
            <span className="section-kicker">01 / LAUNDRY SERVICES</span>
            <h3>Garment &amp; fabric care</h3>
            <p>
              Wash &amp; fold, steam pressing, duvets, curtains, and delicate
              textiles handled with gentle, effective detergents.
            </p>
          </article>
          <article className="about-card">
            <span className="section-kicker">02 / HOME &amp; OFFICE</span>
            <h3>Residential &amp; commercial cleaning</h3>
            <p>
              Deep house cleans, routine maintenance, post-construction cleanup,
              and hygienic workplace care tailored to your schedule.
            </p>
          </article>
          <article className="about-card">
            <span className="section-kicker">03 / AUTO CARE</span>
            <h3>Car wash &amp; car detailing</h3>
            <p>
              Interior sanitization, seat &amp; carpet extraction, and exterior
              wash and gloss protection for everyday and executive vehicles.
            </p>
          </article>
        </div>

        <div className="detail-actions">
          <Button to="/book">Book a service</Button>
          <Button to="/request-quote" secondary>
            Request a quote
          </Button>
        </div>
      </ContentPage>
    </>
  )
}

export default About
