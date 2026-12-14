import { useEffect } from 'react'

function setMetaTag(selector, attrName, attrValue, content) {
  let tag = document.head.querySelector(selector)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attrName, attrValue)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setCanonicalLink(url) {
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', url)
}

export function SeoHead({
  title,
  description,
  canonicalPath,
  ogType = 'website',
  image = '/kleanfoam-logo.jpg',
  noIndex = false,
  structuredData = null,
}) {
  const fullTitle = title
    ? `${title} | Kleanfoam Group`
    : 'Kleanfoam Group | A Higher Standard of Care'
  const metaDescription =
    description ||
    'Kleanfoam Group delivers professional laundry services, residential & office cleaning, and car wash & car detailing.'

  useEffect(() => {
    document.title = fullTitle

    const origin = window.location.origin
    const canonicalUrl = `${origin}${canonicalPath || window.location.pathname}`
    const imageUrl = image.startsWith('http') ? image : `${origin}${image}`

    setMetaTag('meta[name="description"]', 'name', 'description', metaDescription)
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      noIndex ? 'noindex, nofollow' : 'index, follow'
    )
    setCanonicalLink(canonicalUrl)

    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle)
    setMetaTag(
      'meta[property="og:description"]',
      'property',
      'og:description',
      metaDescription
    )
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', ogType)
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', imageUrl)

    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle)
    setMetaTag(
      'meta[name="twitter:description"]',
      'name',
      'twitter:description',
      metaDescription
    )
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', imageUrl)

    let ldScript = document.getElementById('kf-jsonld')
    if (structuredData) {
      if (!ldScript) {
        ldScript = document.createElement('script')
        ldScript.id = 'kf-jsonld'
        ldScript.type = 'application/ld+json'
        document.head.appendChild(ldScript)
      }
      ldScript.textContent = JSON.stringify(structuredData)
    } else if (ldScript) {
      ldScript.remove()
    }
  }, [fullTitle, metaDescription, canonicalPath, ogType, image, noIndex, structuredData])

  return null
}

export default SeoHead
