import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS, mediaUrl } from '../../utils/urls'
import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'

export function BlogDetail() {
  const { slug } = useParams()
  const { posts } = useApp()
  const cachedPost = posts.find((item) => item.slug === slug)
  const [fetchedPost, setFetchedPost] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (cachedPost || !slug) return
    let active = true
    apiRequest(URLS.blogPostDetail(slug))
      .then((data) => {
        if (active) setFetchedPost(data)
      })
      .catch(() => {
        if (active) setNotFound(true)
      })
    return () => {
      active = false
    }
  }, [cachedPost, slug])

  const post = cachedPost || fetchedPost

  if (!post && notFound) {
    return (
      <>
        <SeoHead title="Article Not Found" noIndex />
        <ContentPage title="Article not found">
          <p>This article may have moved or is not currently published.</p>
          <Button to="/blog" secondary>
            Back to journal
          </Button>
        </ContentPage>
      </>
    )
  }

  if (!post) {
    return (
      <main className="page-main">
        <p className="muted">Loading article…</p>
      </main>
    )
  }

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.meta_title || post.title,
    description: post.meta_description || post.excerpt,
    author: {
      '@type': 'Organization',
      name: post.author_name || 'Kleanfoam Group',
    },
    datePublished: post.published_at || post.created_at,
    image: post.featured_image ? mediaUrl(post.featured_image) : undefined,
  }

  return (
    <>
      <SeoHead
        title={post.meta_title || post.title}
        description={post.meta_description || post.excerpt}
        canonicalPath={`/blog/${post.slug}`}
        ogType="article"
        image={
          post.featured_image ? mediaUrl(post.featured_image) : '/kleanfoam-logo.jpg'
        }
        structuredData={blogSchema}
      />
      <ContentPage
        title={post.title}
        kicker={post.category_name || 'KLEANFOAM JOURNAL'}
      >
        <p className="article-meta">
          By {post.author_name || 'Kleanfoam Group'}
          {post.published_at &&
            ` · ${new Date(post.published_at).toLocaleDateString()}`}
        </p>
        <p>{post.excerpt}</p>
        {post.featured_image && (
          <img
            className="article-hero-image"
            src={mediaUrl(post.featured_image)}
            alt={post.title}
          />
        )}
        <article className="article-content">
          {String(post.content || '')
            .split('\n')
            .filter((line) => line.trim())
            .map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
        </article>
        <div className="detail-actions">
          <Button to="/book">Book a service</Button>
          <Button to="/blog" secondary>
            Back to journal
          </Button>
        </div>
      </ContentPage>
    </>
  )
}

export default BlogDetail
