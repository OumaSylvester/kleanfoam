import { Link } from 'react-router-dom'

export function Button({
  to = '/book',
  children = 'Book a service',
  secondary = false,
  className = '',
}) {
  const variantClass = secondary ? 'button button-outline' : 'button'
  return (
    <Link className={`${variantClass} ${className}`.trim()} to={to}>
      {children} <span>↗</span>
    </Link>
  )
}

export default Button
