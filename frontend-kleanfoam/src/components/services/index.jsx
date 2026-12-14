import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { formatKES } from '../../utils/api'
import { mediaUrl } from '../../utils/urls'
import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'
import { StarRating } from '../common/StarRating'
import { ServiceCard } from './ServiceCard'

export function Services() {
  const { groupedServices, services } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const selectedCategory = searchParams.get('category') || 'all'

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return groupedServices
      .filter(
        (group) =>
          selectedCategory === 'all' || group.slug === selectedCategory
      )
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (!q) return true
          return (
            item.name.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q) ||
            (item.description || '').toLowerCase().includes(q)
          )
        }),
      }))
      .filter((group) => group.items.length > 0)
  }, [groupedServices, selectedCategory, query])

  return (
    <>
      <SeoHead
        title="Services"
        description="Explore Kleanfoam Group services across Laundry Services, Residential & Office Cleaning, and Car Wash & Car Detailing."
        canonicalPath="/services"
      />
      <main className="page-main">
        <div className="page-hero">
          <div className="section-kicker">OUR SERVICES / CATALOGUE</div>
          <h1>
            Thoughtful care,
            <br />
            <em>across every detail.</em>
          </h1>
          <p>
            Explore laundry, residential &amp; office cleaning, and car wash
            &amp; detailing services designed for homes, businesses, and vehicle
            owners.
          </p>

          <div className="catalog-controls">
            <div className="filter-pills" role="group" aria-label="Filter by division">
              <button
                type="button"
                className={
                  selectedCategory === 'all'
                    ? 'filter-pill active'
                    : 'filter-pill'
                }
                onClick={() => setSearchParams({})}
              >
                All divisions
              </button>
              {groupedServices.map((group) => (
                <button
                  type="button"
                  key={group.id}
                  className={
                    selectedCategory === group.slug
                      ? 'filter-pill active'
                      : 'filter-pill'
                  }
                  onClick={() => setSearchParams({ category: group.slug })}
                >
                  {group.name}
                </button>
              ))}
            </div>

            <search>
              <input
                type="search"
                aria-label="Search services"
                placeholder="Search services (e.g. duvet, deep cleaning, detailing)…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </search>
          </div>
        </div>

        {filteredGroups.map((group) => (
          <section className="service-group" key={group.id}>
            <div className="section-heading">
              <div>
                <div className="section-kicker">SERVICE DIVISION</div>
                <h2>{group.name}</h2>
                <p>{group.description}</p>
              </div>
            </div>
            <div className="service-grid">
              {group.items.map((service) => (
                <ServiceCard service={service} key={service.id} />
              ))}
            </div>
          </section>
        ))}

        {(services.length === 0 || filteredGroups.length === 0) && (
          <div className="empty-state">
            {services.length === 0
              ? 'Our service catalogue is being configured. Contact us to discuss what you need.'
              : 'No services matched your search or selected category.'}
          </div>
        )}
      </main>
    </>
  )
}

export function ServiceDetail() {
  const { slug } = useParams()
  const { services, reviews } = useApp()
  const service = services.find((item) => item.slug === slug)

  const serviceReviews = useMemo(() => {
    if (!service) return []
    return reviews.filter(
      (review) =>
        review.show_to_customers &&
        (review.service === service.id ||
          review.service_name?.toLowerCase() === service.name.toLowerCase())
    )
  }, [reviews, service])

  if (!service) {
    return (
      <>
        <SeoHead title="Service Details" noIndex />
        <ContentPage title="Service details">
          <p>This service may have moved or is not currently available.</p>
          <Button to="/services" secondary>
            Browse services
          </Button>
        </ContentPage>
      </>
    )
  }

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description || service.summary,
    provider: {
      '@type': 'LocalBusiness',
      name: 'Kleanfoam Group',
    },
    areaServed: 'Kenya',
  }

  return (
    <>
      <SeoHead
        title={service.name}
        description={service.summary}
        canonicalPath={`/services/${service.slug}`}
        image={service.image ? mediaUrl(service.image) : '/kleanfoam-logo.jpg'}
        structuredData={serviceSchema}
      />
      <ContentPage
        title={
          <>
            {service.name} <em>by Kleanfoam.</em>
          </>
        }
        kicker={service.category_name || 'KLEANFOAM SERVICE'}
      >
        <div className="service-detail-layout">
          <div>
            <p>{service.description || service.summary}</p>
            <p className="service-price-detail">
              {service.price_mode === 'starting' && service.starting_price
                ? `Starting from ${formatKES(service.starting_price)}`
                : 'Pricing scoped on inspection — request a free quote'}
            </p>
            {service.benefits?.length > 0 && (
              <ul className="benefit-list">
                {service.benefits.map((benefit, index) => (
                  <li key={index}>{benefit}</li>
                ))}
              </ul>
            )}
            <div className="detail-actions">
              <Button to={`/book?service=${service.slug}`}>
                Book this service
              </Button>
              <Button to="/request-quote" secondary>
                Request a quote
              </Button>
            </div>
          </div>

          {service.image && (
            <div className="service-detail-image">
              <img src={mediaUrl(service.image)} alt={service.name} />
            </div>
          )}
        </div>

        {serviceReviews.length > 0 && (
          <section className="service-detail-reviews">
            <div className="section-kicker">CLIENT FEEDBACK</div>
            <h2>Reviews for {service.name}</h2>
            <div className="reviews-grid">
              {serviceReviews.map((review) => (
                <article className="review-card" key={review.id}>
                  <div className="review-card-top">
                    <StarRating rating={review.rating} />
                  </div>
                  <p className="review-quote">“{review.comment}”</p>
                  <div className="review-author">
                    <b>{review.customer_name}</b>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </ContentPage>
    </>
  )
}

export default Services
