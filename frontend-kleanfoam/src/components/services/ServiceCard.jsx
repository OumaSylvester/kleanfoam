import { Link } from 'react-router-dom'

import { formatKES } from '../../utils/api'
import { mediaUrl } from '../../utils/urls'

export function ServiceCard({ service }) {
  return (
    <article className="service-card">
      {service.image ? (
        <img
          src={mediaUrl(service.image)}
          alt={service.name}
          loading="lazy"
        />
      ) : (
        <div className="service-placeholder">
          <span>✳</span>
        </div>
      )}
      <div className="service-card-body">
        <small>{service.category_name || 'KLEANFOAM SERVICE'}</small>
        <h3>{service.name}</h3>
        <p>{service.summary}</p>
        {service.price_mode === 'starting' && service.starting_price ? (
          <p className="service-price">
            From {formatKES(service.starting_price)}
          </p>
        ) : (
          <p className="service-price">Request a quote</p>
        )}
        <div className="service-card-foot">
          <Link to={`/services/${service.slug}`}>Explore service ↗</Link>
          <Link to={`/book?service=${service.slug}`}>Book</Link>
        </div>
      </div>
    </article>
  )
}

export default ServiceCard
