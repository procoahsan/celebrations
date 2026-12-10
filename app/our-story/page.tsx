import type { Metadata } from "next";
import RevealText from "@/components/motion/RevealText";
import TransitionLink from "@/components/chrome/TransitionLink";
import PageFooter from "@/components/chrome/PageFooter";
import { getSiteContent } from "@/lib/content";
import styles from "./story.module.css";

export const metadata: Metadata = {
  title: "Our Story",
  description: "From a dream to a beautiful reality: how The Celebrations began, and why every detail of your celebration matters to us.",
  openGraph: { images: ["/media/img/founder.webp"] },
};

export default async function OurStoryPage() {
  const content = await getSiteContent();
  return (
    <>
      <article className={`surface-warm ${styles.page}`}>
        <div className={styles.grid}>
          <figure className={styles.portrait}>
            <span className={styles.halo} aria-hidden />
            <span className={styles.outline} aria-hidden />
            <div className={styles.frame}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/img/founder.webp" alt="The founder of The Celebrations" width={1000} height={992} />
            </div>
            <figcaption className={styles.caption}>
              <span className="label text-rouge">Founder</span>
              <span>M.Com · Business, accounting &amp; finance</span>
            </figcaption>
          </figure>

          <div className={styles.copy}>
            <p className="label"><span className="text-rouge">(Our story)</span>&nbsp; The Celebrations</p>
            <RevealText as="h1" trigger="immediate" delay={0.2} className={`display ${styles.title}`}>
              From a Dream to a <em>Beautiful Reality</em>
            </RevealText>

            <p className={styles.lead}>Every great journey begins with a dream, and mine was to build something of my own.</p>
            <p>
              With a Master&apos;s degree in Commerce (M.Com) and an academic background in business, accounting, and finance, I always
              envisioned becoming an entrepreneur — creating something meaningful through my own creativity, dedication, and hard work.
            </p>
            <blockquote className={styles.pull}>
              That vision inspired me to establish <em>The Celebrations</em>.
            </blockquote>
            <p>
              What began as a personal dream has become a passion for transforming ordinary spaces into extraordinary experiences. I believe
              every celebration carries a story, every detail deserves attention, and every special moment should feel unforgettable.
            </p>
            <p>At The Celebrations, we don&apos;t just decorate events; we create beautiful memories, one celebration at a time.</p>

            <p className={styles.motto}><em>Your moments. Our passion. Memories that last forever.</em></p>

            <div className={styles.ctas}>
              <TransitionLink href="/book-a-call" curtainLabel="Consultation" className={`btn-portal on-light ${styles.ctaSolid}`}><span className="dot" />Book a consultation</TransitionLink>
              <TransitionLink href="/portfolio" curtainLabel="Portfolio" className="btn-portal on-light">See our work</TransitionLink>
            </div>
          </div>
        </div>
      </article>
      <PageFooter instagramUrl={content.instagramUrl} heading="Let's create your memory next." />
    </>
  );
}
