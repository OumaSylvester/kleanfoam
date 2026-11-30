import { useParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { mediaUrl } from '../../utils/urls'
import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'

export function BlogDetail() {
  const { slug } = useParams()
  const { posts } = useApp()
  const post = posts.find((item) => item.slug === slug)

  if (!post) {
    return (
      <ContentPage title="Article not found">
        <p>This article may have moved or is not currently published.</p>
        <Button to="/blog" secondary>
          Back to journal
        </Button>
      </ContentPage>
    )
  }

  return (
    <ContentPage
      title={post.title}
      kicker={post.category_name || 'KLEANFOAM JOURNAL'}
    >
      <p>{post.excerpt}</p>
      {post.featured_image && (
        <img
          className="article-hero-image"
          src={mediaUrl(post.featured_image)}
          alt={post.title}
        />
      )}
      <article className="article-content">
        <p>{post.content}</p>
      </article>
      <div className="detail-actions">
        <Button to="/blog" secondary>
          Back to journal
        </Button>
      </div>
    </ContentPage>
  )
}

export default BlogDetail
