import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { mediaUrl } from '../../utils/urls'
import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'
import { StarRating } from '../common/StarRating'
import { ServiceCard } from '../services/ServiceCard'

const FALLBACK_DIVISIONS = [
  {
    id: 'laundry',
    slug: 'laundry-services',
    name: 'Laundry Services',
    description:
      'Wash & fold, steam ironing, duvets, curtains, and delicate fabric care delivered crisp and fresh.',
    tag: 'FABRIC & GARMENT CARE',
  },
  {
    id: 'cleaning',
    slug: 'residential-office-cleaning',
    name: 'Residential & Office Cleaning',
    description:
      'Routine home upkeep, deep cleans, post-construction turnover, and spotless commercial workspaces.',
    tag: 'HOMES & WORKPLACES',
  },
  {
    id: 'auto',
    slug: 'car-wash-detailing',
    name: 'Car Wash & Car Detailing',
    description:
      'Exterior gloss wash, interior steam sanitization, upholstery restoration, and full vehicle detailing.',
    tag: 'AUTOMOTIVE CARE',
  },
]

export function Home() {
  const { services, groupedServices, areas, posts, reviews, settings } =
    useApp()

  const divisions =
    groupedServices.length > 0 ? groupedServices : FALLBACK_DIVISIONS

  const activeServices = useMemo(
    () => services.filter((service) => service.is_active !== false),
    [services]
  )

  const visibleReviews = useMemo(
    () => reviews.filter((review) => review.show_to_customers),
    [reviews]
  )

  const averageRating = useMemo(() => {
    if (!visibleReviews.length) return null
    const sum = visibleReviews.reduce(
      (acc, item) => acc + (Number(item.rating) || 5),
      0
    )
    return (sum / visibleReviews.length).toFixed(1)
  }, [visibleReviews])

  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: settings.company_name || 'Kleanfoam Group',
      description:
        'Professional laundry services, residential & office cleaning, and car wash & car detailing.',
      url: window.location.origin,
      telephone: settings.phone || undefined,
      email: settings.email || undefined,
      address: settings.address || undefined,
      serviceType: [
        'Laundry Services',
        'Residential & Office Cleaning',
        'Car Wash & Car Detailing',
      ],
    }),
    [settings]
  )

  return (
    <>
      <SeoHead
        title="Laundry, Residential & Office Cleaning, Car Wash & Detailing"
        description="Kleanfoam Group provides trusted laundry services, residential & office cleaning, and car wash & detailing. Book online or request a custom quote."
        canonicalPath="/"
        structuredData={structuredData}
      />

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <i /> A HIGHER STANDARD OF CARE
          </div>
          <h1>
            Spotless spaces,
            <br />
            fresh fabrics &amp; <em>gleaming drives.</em>
          </h1>
          <p>
            Kleanfoam Group brings together three specialist divisions under one
            dependable team: Laundry Services, Residential &amp; Office
            Cleaning, and Car Wash &amp; Detailing.
          </p>
          <div className="hero-actions">
            <Button to="/book">Book a service</Button>
            <Button to="/request-quote" secondary>
              Request a free quote
            </Button>
          </div>
          <div className="hero-proof">
            <Link to="/services?category=laundry-services">
              <span>01</span>
              <b>Laundry Services</b>
            </Link>
            <Link to="/services?category=residential-office-cleaning">
              <span>02</span>
              <b>Home &amp; Office Cleaning</b>
            </Link>
            <Link to="/services?category=car-wash-detailing">
              <span>03</span>
              <b>Car Wash &amp; Detailing</b>
            </Link>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1300&q=85"
            alt="Bright, thoughtfully maintained modern living room"
          />
          <div className="image-note">
            <span>THE KLEANFOAM STANDARD</span>
            <b>Care in every detail.</b>
          </div>
          <div className="round-stamp">
            TRUSTED
            <br />
            CARE
            <br />
            EVERY
            <br />
            DAY
          </div>
        </div>
      </section>

      <section className="divisions-section">
        <div className="section-heading">
          <div>
            <div className="section-kicker">01 / THREE CORE DIVISIONS</div>
            <h2>
              One trusted partner.
              <br />
              <em>Three ways we care.</em>
            </h2>
          </div>
          <Button to="/services" secondary>
            Browse all services
          </Button>
        </div>

        <div className="category-grid">
          {divisions.map((division, index) => (
            <Link
              className="category-tile"
              to={`/services?category=${division.slug}`}
              key={division.id}
            >
              <span>
                0{index + 1} / {division.tag || 'CORE DIVISION'}
              </span>
              <h3>{division.name}</h3>
              <p>{division.description}</p>
              <div className="category-tile-foot">
                <b>Explore division ↗</b>
                {Array.isArray(division.items) && (
                  <small>{division.items.length} services</small>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="popular-section">
        <div className="section-heading">
          <div>
            <div className="section-kicker">02 / POPULAR SERVICES</div>
            <h2>
              Tailored care for your
              <br />
              <em>home, wardrobe &amp; vehicle.</em>
            </h2>
          </div>
          <Button to="/services" secondary>
            View full catalogue
          </Button>
        </div>
        <div className="service-grid">
          {activeServices.slice(0, 6).map((service) => (
            <ServiceCard service={service} key={service.id} />
          ))}
        </div>
        {activeServices.length === 0 && (
          <div className="empty-state">
            Services are being configured. Contact our team or request a custom
            quote anytime.
          </div>
        )}
      </section>

      <section className="feature-section">
        <div className="feature-photo">
          <img
            src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=85"
            alt="Professional Kleanfoam specialist cleaning a modern interior"
            loading="lazy"
          />
        </div>
        <div className="feature-copy">
          <div className="section-kicker">03 / WHY KLEANFOAM</div>
          <h2>
            More than clean.
            <br />
            <em>Considered care.</em>
          </h2>
          <p>
            Whether we are laundering delicate fabrics, deep-cleaning a family
            residence or office, or detailing your car, we bring trained crews,
            safe products, and transparent communication.
          </p>
          <ul>
            <li>
              <b>01</b>
              <span>
                <strong>Live job tracking</strong>
                <small>
                  Follow your booking from Not Started to Scheduled, In
                  Progress, and Completed.
                </small>
              </span>
            </li>
            <li>
              <b>02</b>
              <span>
                <strong>Transparent quotes when scoping is needed</strong>
                <small>
                  Request a tailored quote for large spaces, recurring office
                  contracts, or full detailing.
                </small>
              </span>
            </li>
            <li>
              <b>03</b>
              <span>
                <strong>Vetted &amp; detail-focused teams</strong>
                <small>
                  Consistent quality checks on every garment, room, and vehicle.
                </small>
              </span>
            </li>
          </ul>
          <Button to="/about" secondary>
            About Kleanfoam Group
          </Button>
        </div>
      </section>

      <section className="process-section">
        <div className="section-kicker">04 / HOW IT WORKS</div>
        <h2>
          Simple from the <em>first step.</em>
        </h2>
        <div className="process-grid">
          <div className="process-card">
            <b>01</b>
            <h3>Book or request a quote</h3>
            <p>
              Pick a service online or request a scoped quotation for custom
              home, office, laundry, or auto care needs.
            </p>
          </div>
          <div className="process-card">
            <b>02</b>
            <h3>We confirm &amp; schedule</h3>
            <p>
              Our team reviews your request, confirms pricing or schedule, and
              assigns a dedicated crew.
            </p>
          </div>
          <div className="process-card">
            <b>03</b>
            <h3>Track progress to completion</h3>
            <p>
              Follow status updates in your customer portal as our team arrives
              on-site and completes the work.
            </p>
          </div>
        </div>
      </section>

      <section className="reviews-section">
        <div className="section-heading">
          <div>
            <div className="section-kicker">05 / CLIENT REVIEWS</div>
            <h2>
              Rated by the clients
              <br />
              <em>we serve every day.</em>
            </h2>
          </div>
          {averageRating && (
            <div className="rating-summary-pill">
              <strong>{averageRating} / 5</strong>
              <span>Based on {visibleReviews.length} verified reviews</span>
            </div>
          )}
        </div>

        {visibleReviews.length > 0 ? (
          <div className="reviews-grid">
            {visibleReviews.slice(0, 6).map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-card-top">
                  <StarRating rating={review.rating} />
                  {review.service_display && (
                    <small>{review.service_display}</small>
                  )}
                </div>
                <p className="review-quote">“{review.comment}”</p>
                <div className="review-author">
                  <b>{review.customer_name}</b>
                  <span>Verified Client</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            Verified client reviews will appear here once published by our team.
            Have you used Kleanfoam? Sign in to leave a 5-star review from your
            dashboard.
          </div>
        )}
      </section>

      <section className="areas-strip">
        <div>
          <div className="section-kicker">06 / WHERE WE WORK</div>
          <h2>
            Care that comes
            <br />
            <em>closer to you.</em>
          </h2>
          <p>
            Explore our current service coverage and ask us about availability
            for home pickups, office contracts, or mobile detailing.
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
            <div className="section-kicker">07 / THE JOURNAL</div>
            <h2>
              Practical guides for <em>everyday care.</em>
            </h2>
          </div>
          <Button to="/blog" secondary>
            Read all articles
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
                    alt={post.title}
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
        {posts.length === 0 && (
          <div className="empty-state">
            Care guides and cleaning insights are coming soon.
          </div>
        )}
      </section>

      <section className="closing-cta">
        <div className="section-kicker">LET’S GET STARTED</div>
        <h2>
          Ready for a fresher space,
          <br />
          <em>wardrobe, or vehicle?</em>
        </h2>
        <p>
          Book your service in minutes or request a custom quotation for
          projects that need on-site scoping.
        </p>
        <div className="closing-cta-actions">
          <Button to="/book">Book a service</Button>
          <Button to="/request-quote" secondary>
            Request a quote
          </Button>
        </div>
      </section>
    </>
  )
}

export function ServiceAreas() {
  const { areas } = useApp()

  return (
    <>
      <SeoHead
        title="Service Areas"
        description="See where Kleanfoam Group operates for laundry pickup, residential & office cleaning, and car wash & detailing."
        canonicalPath="/service-areas"
      />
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
              Service areas are being updated. Contact us to check availability
              in your location.
            </div>
          )}
        </div>
      </ContentPage>
    </>
  )
}

export function NotFound() {
  return (
    <>
      <SeoHead title="Page Not Found" noIndex />
      <ContentPage title="Page not found">
        <p>The page you are looking for is not available.</p>
        <Button to="/" secondary>
          Return home
        </Button>
      </ContentPage>
    </>
  )
}

export default Home
