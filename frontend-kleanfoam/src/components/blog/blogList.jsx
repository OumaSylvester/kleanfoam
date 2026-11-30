import { Link } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { mediaUrl } from '../../utils/urls'
import { ContentPage } from '../common/RouteGuards'

export function BlogList() {
  const { posts } = useApp()

  return (
    <ContentPage
      title={
        <>
          The Kleanfoam <em>journal.</em>
        </>
      }
    >
      <p>
        Practical ideas and useful perspectives on cleaning, fabric care,
        laundry and looking after your vehicle.
      </p>
      <div className="blog-grid">
        {posts.map((post) => (
          <Link className="blog-card" key={post.id} to={`/blog/${post.slug}`}>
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
      {posts.length === 0 && (
        <div className="empty-state">
          Articles are being prepared. Check back soon.
        </div>
      )}
    </ContentPage>
  )
}

export default BlogList
