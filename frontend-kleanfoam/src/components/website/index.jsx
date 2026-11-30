import { Link } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { mediaUrl } from '../../utils/urls'
import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'
import { ServiceCard } from '../services/ServiceCard'

export function Home() {
  const { services, categories, groupedServices, areas, posts } = useApp()

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <i /> CARE FOR EVERY CORNER OF LIFE
          </div>
          <h1>
            Your space deserves
            <br />
            <em>a fresh start.</em>
          </h1>
          <p>
            From beautifully cared-for homes and fresh laundry to professionally
            detailed vehicles, discover reliable cleaning and care solutions
            designed around your needs.
          </p>
          <div className="hero-actions">
            <Button to="/request-quote">Request a free quote</Button>
            <Button to="/services" secondary>
              Explore our services
            </Button>
          </div>
          <div className="hero-proof">
            <span>
              01 <b>Cleaning</b>
            </span>
            <span>
              02 <b>Laundry</b>
            </span>
            <span>
              03 <b>Auto care</b>
            </span>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1300&q=85"
            alt="Bright, carefully maintained modern living space"
          />
          <div className="image-note">
            <span>THE KLEANFOAM APPROACH</span>
            <b>Care in every detail.</b>
          </div>
          <div className="round-stamp">
            CLEAN
            <br />
            LIVING
            <br />
            STARTS
            <br />
            HERE
          </div>
        </div>
      </section>

      <section className="intro-section">
        <div className="section-kicker">01 / WHAT WE DO</div>
        <div>
          <h2>
            One trusted team.
            <br />
            <em>Three ways to care.</em>
          </h2>
          <p>
            Whether it’s your home, your wardrobe or your vehicle, Kleanfoam
            brings practical expertise and thoughtful service to the things you
            rely on every day.
          </p>
        </div>
      </section>

      <section className="category-grid">
        {groupedServices.map((category, index) => (
          <Link className="category-tile" to="/services" key={category.id}>
            <span>0{index + 1} / DIVISION</span>
            <h3>{category.name}</h3>
            <p>{category.description}</p>
            <b>Discover services ↗</b>
          </Link>
        ))}

        {categories.length === 0 && (
          <>
            <div className="category-tile">
              <span>01 / DIVISION</span>
              <h3>Cleaning</h3>
              <p>
                Residential, commercial and specialist cleaning for the spaces
                you live and work in.
              </p>
              <b>Discover services ↗</b>
            </div>
            <div className="category-tile">
              <span>02 / DIVISION</span>
              <h3>Laundry</h3>
              <p>
                Fabric care designed to make everyday routines feel lighter.
              </p>
              <b>Discover services ↗</b>
            </div>
            <div className="category-tile">
              <span>03 / DIVISION</span>
              <h3>Auto care</h3>
              <p>
                Interior and exterior vehicle care with attention to the
                details.
              </p>
              <b>Discover services ↗</b>
            </div>
          </>
        )}
      </section>

      <section className="feature-section">
        <div className="feature-photo">
          <img
            src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=85"
            alt="Professional cleaner carefully working in a home"
            loading="lazy"
          />
        </div>
        <div className="feature-copy">
          <div className="section-kicker">02 / THE DIFFERENCE</div>
          <h2>
            More than clean.
            <br />
            <em>Considered care.</em>
          </h2>
          <p>
            Good service is about more than the final result. It is about
            listening carefully, understanding what matters to you and treating
            your space and belongings with respect.
          </p>
          <ul>
            <li>
              <b>01</b>
              <span>
                <strong>Clear communication</strong>
                <small>Know what to expect at every step.</small>
              </span>
            </li>
            <li>
              <b>02</b>
              <span>
                <strong>Solutions that fit</strong>
                <small>Services shaped around your needs.</small>
              </span>
            </li>
            <li>
              <b>03</b>
              <span>
                <strong>Attention to detail</strong>
                <small>A thoughtful approach from start to finish.</small>
              </span>
            </li>
          </ul>
          <Button to="/about" secondary>
            Get to know us
          </Button>
        </div>
      </section>

      <section className="popular-section">
        <div className="section-heading">
          <div>
            <div className="section-kicker">03 / OUR SERVICES</div>
            <h2>
              Find the right care
              <br />
              <em>for what matters.</em>
            </h2>
          </div>
          <Button to="/services" secondary>
            View all services
          </Button>
        </div>
        <div className="service-grid">
          {services
            .filter((service) => service.is_active !== false)
            .slice(0, 3)
            .map((service) => (
              <ServiceCard service={service} key={service.id} />
            ))}
        </div>
        {services.length === 0 && (
          <p className="muted">
            Services are being added. Please check back soon or contact our
            team.
          </p>
        )}
      </section>

      <section className="process-section">
        <div className="section-kicker">04 / HOW IT WORKS</div>
        <h2>
          Simple from the <em>first step.</em>
        </h2>
        <div className="process-grid">
          <div>
            <b>01</b>
            <h3>Tell us what you need</h3>
            <p>
              Choose a service and share a few details about your space, fabric
              or vehicle.
            </p>
          </div>
          <div>
            <b>02</b>
            <h3>We review your request</h3>
            <p>
              Our team reviews the details and gets in touch to confirm the next
              steps.
            </p>
          </div>
          <div>
            <b>03</b>
            <h3>Enjoy thoughtful care</h3>
            <p>
              Once your booking is approved and scheduled, we take care of the
              rest.
            </p>
          </div>
        </div>
        <p className="process-note">
          Submitting a booking request does not confirm an appointment. Our team
          will contact you after reviewing it.
        </p>
      </section>

      <section className="areas-strip">
        <div>
          <div className="section-kicker">05 / WHERE WE WORK</div>
          <h2>
            Care that comes
            <br />
            <em>closer to you.</em>
          </h2>
          <p>
            Explore our current service coverage and ask us about availability
            in your area.
          </p>
          <Button to="/service-areas" secondary>
            Explore service areas
          </Button>
        </div>
        <div className="areas-list">
          {areas.length ? (
            areas.slice(0, 6).map((area) => (
              <span key={area.id}>
                {area.name} <b>↗</b>
              </span>
            ))
          ) : (
            <span>Coverage areas will be published here.</span>
          )}
        </div>
      </section>

      <section className="journal-section">
        <div className="section-heading">
          <div>
            <div className="section-kicker">06 / THE JOURNAL</div>
            <h2>
              Ideas for better <em>everyday care.</em>
            </h2>
          </div>
          <Button to="/blog" secondary>
            Visit the journal
          </Button>
        </div>
        <div className="blog-grid">
          {posts.slice(0, 3).map((post) => (
            <Link
              className="blog-card"
              to={`/blog/${post.slug}`}
              key={post.id}
            >
              <div className="blog-image">
                {post.featured_image && (
                  <img
                    src={mediaUrl(post.featured_image)}
                    alt=""
                    loading="lazy"
                  />
                )}
              </div>
              <small>{post.category_name || 'KLEANFOAM JOURNAL'}</small>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
              <b>Read article ↗</b>
            </Link>
          ))}
        </div>
      </section>

      <section className="closing-cta">
        <div className="section-kicker">LET’S GET STARTED</div>
        <h2>
          A fresher feeling
          <br />
          <em>starts with a conversation.</em>
        </h2>
        <p>
          Tell us what you have in mind. We’ll help you find the right service.
        </p>
        <Button to="/request-quote">Request a free quote</Button>
      </section>
    </>
  )
}

export function ServiceAreas() {
  const { areas } = useApp()

  return (
    <ContentPage
      title={
        <>
          Service areas, <em>made clear.</em>
        </>
      }
    >
      <p>
        Our active service coverage is listed below. If your location is not
        shown, contact us to ask about availability.
      </p>
      <div className="area-cards">
        {areas.map((area) => (
          <article key={area.id}>
            <h3>{area.name}</h3>
            <p>{area.description}</p>
          </article>
        ))}
        {areas.length === 0 && (
          <div className="empty-state">
            Service areas are being updated. Contact us to check availability in
            your location.
          </div>
        )}
      </div>
    </ContentPage>
  )
}

export function NotFound() {
  return (
    <ContentPage title="Page not found">
      <p>The page you are looking for is not available.</p>
      <Button to="/" secondary>
        Return home
      </Button>
    </ContentPage>
  )
}

export default Home
