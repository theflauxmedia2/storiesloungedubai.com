import { motion } from 'framer-motion'
import { Link, useParams } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { BlogButtons, Linked } from '../components/BlogBits'
import { FeaturedImage } from '../components/MediaImage'
import { formatDate, getBlogPost, postPath } from '../data/blog'
import { reserveTableWhatsAppUrl } from '../utils/whatsapp'

const sectionVariants = {
  hidden: { opacity: 0, y: 48 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] } },
}

// Post text is publisher content: it is only ever rendered as React text, never as HTML.
const PostView = ({ post }) => {
  const path = postPath(post)
  usePageMeta({
    title: post.title,
    description: post.description,
    path,
    keywords: post.keywords.join(', '),
    ogImage: post.image,
    ogType: 'article',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog/' },
      { name: post.title, path },
    ],
  })

  return (
    <main className="blog-post">
      <motion.section
        className="section section--black blog-post__intro"
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        <div className="container blog-post__container">
          <Link to="/blog/" className="section-header__label page-eyebrow blog-post__eyebrow">
            Stories Journal
          </Link>
          <p className="blog-post__hero-title">{post.heroTitle}</p>
          <h1 className="blog-post__title">{post.title}</h1>
          <time className="blog-post__date" dateTime={post.datePublished}>
            {formatDate(post.datePublished)}
          </time>
          <span className="section-header__divider" aria-hidden="true" />
        </div>
        <div className="container blog-post__media">
          <FeaturedImage item={{ src: post.image, alt: post.imageAlt }} aspectRatio="3/2" priority />
        </div>
      </motion.section>

      <article className="section section--charcoal blog-post__body">
        <div className="container blog-post__container">
          {post.sections.map((section, i) => (
            <section key={i} className="blog-post__section">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((text, j) => (
                <p key={j}><Linked text={text} /></p>
              ))}
              {section.list?.length > 0 && (
                <ul>
                  {section.list.map((item, j) => (
                    <li key={j}><Linked text={item} /></li>
                  ))}
                </ul>
              )}
              <BlogButtons buttons={section.buttons} />
            </section>
          ))}
          <div className="blog-post__actions">
            <a
              href={reserveTableWhatsAppUrl}
              className="btn btn--primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Reserve a Table
            </a>
            <Link to="/blog/" className="text-link">
              <span aria-hidden="true">←</span> All stories
            </Link>
          </div>
        </div>
      </article>
    </main>
  )
}

// Unknown slug: render nothing, the same as any unknown path on this site (App.jsx has no 404 route).
const BlogPost = () => {
  const post = getBlogPost(useParams().slug)
  return post ? <PostView post={post} /> : null
}

export default BlogPost
