import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { PAGES } from '../config/seo'
import SectionHeader from '../components/SectionHeader'
import { blogPosts, formatDate, postPath } from '../data/blog'
import { reserveTableWhatsAppUrl } from '../utils/whatsapp'

const sectionVariants = {
  hidden: { opacity: 0, y: 48 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] } },
}

const Blog = () => {
  usePageMeta({
    ...PAGES.blog,
    // Until the first post is published the page is empty: keep it out of search results.
    noindex: blogPosts.length === 0,
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog/' },
    ],
  })

  return (
    <main className="blog-page">
      <motion.section
        className="section section--black blog-page__intro"
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        <div className="container">
          <span className="section-header__label page-eyebrow">Stories Journal</span>
          <h1>Stories from the Rooftop</h1>
          <span className="section-header__divider" aria-hidden="true" />
          <p className="blog-page__intro-text">
            Food, drinks, music nights and Dubai Creek views from Stories Lounge in Al Fahidi,
            Bur Dubai.
          </p>
        </div>
      </motion.section>

      <section className="section section--charcoal">
        <div className="container">
          <SectionHeader label="Latest" title="From the Blog" as="h2" />
          {blogPosts.length === 0 ? (
            <div className="blog-page__empty">
              <p>New stories from our rooftop are on their way.</p>
              {/* WHY: with no posts yet, give the visitor the one thing they can do here. */}
              <a
                href={reserveTableWhatsAppUrl}
                className="btn btn--primary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Reserve a Table
              </a>
            </div>
          ) : (
            <ul className="blog-list">
              {blogPosts.map((post) => (
                <li key={post.slug}>
                  <Link to={postPath(post)} className="blog-card">
                    <figure className="blog-card__media">
                      <img src={post.image} alt={post.imageAlt} loading="lazy" decoding="async" />
                    </figure>
                    <div className="blog-card__body">
                      <time className="blog-card__date" dateTime={post.datePublished}>
                        {formatDate(post.datePublished)}
                      </time>
                      <h2 className="blog-card__title">{post.title}</h2>
                      <p className="blog-card__description">{post.description}</p>
                      <span className="text-link blog-card__more">
                        Read the story <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}

export default Blog
