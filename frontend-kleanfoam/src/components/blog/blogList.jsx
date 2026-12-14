import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { mediaUrl } from '../../utils/urls'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'

export function BlogList() {
  const { posts, blogCategories } = useApp()
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [query, setQuery] = useState('')

  const publishedPosts = useMemo(
    () => posts.filter((post) => !post.status || post.status === 'published'),
    [posts]
  )

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase()
    return publishedPosts.filter((post) => {
      if (
        selectedCategory !== 'all' &&
        String(post.category) !== selectedCategory
      ) {
        return false
      }
      if (!q) return true
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        (post.content || '').toLowerCase().includes(q)
      )
    })
  }, [publishedPosts, selectedCategory, query])

  return (
    <>
      <SeoHead
        title="Journal & Care Tips"
        description="Practical guides and tips from Kleanfoam Group on fabric laundry, residential & office cleaning, and car detailing."
        canonicalPath="/blog"
      />
      <ContentPage
        title={
          <>
            The Kleanfoam <em>journal.</em>
          </>
        }
      >
        <p>
          Practical ideas and useful perspectives on cleaning, fabric care,
          laundry and looking after your vehicle. Anyone can read our guides — no
          sign-in required.
        </p>

        <div className="catalog-controls">
          <div className="filter-pills" role="group" aria-label="Filter articles">
            <button
              type="button"
              className={
                selectedCategory === 'all'
                  ? 'filter-pill active'
                  : 'filter-pill'
              }
              onClick={() => setSelectedCategory('all')}
            >
              All articles
            </button>
            {blogCategories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                className={
                  selectedCategory === String(cat.id)
                    ? 'filter-pill active'
                    : 'filter-pill'
                }
                onClick={() => setSelectedCategory(String(cat.id))}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <search>
            <input
              type="search"
              aria-label="Search blog articles"
              placeholder="Search articles…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </search>
        </div>

        <div className="blog-grid">
          {filteredPosts.map((post) => (
            <Link
              className="blog-card"
              key={post.id}
              to={`/blog/${post.slug}`}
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
        {filteredPosts.length === 0 && (
          <div className="empty-state">
            {publishedPosts.length === 0
              ? 'Articles are being prepared. Check back soon.'
              : 'No articles matched your filter.'}
          </div>
        )}
      </ContentPage>
    </>
  )
}

export default BlogList
