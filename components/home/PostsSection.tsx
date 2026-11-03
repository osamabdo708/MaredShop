import Link from "next/link";
import type { Post } from "@/lib/api";
import SafeImage from "@/components/SafeImage";
import SectionHeader from "./SectionHeader";
import ProductRail from "./ProductRail";
import { getT } from "@/lib/i18n/server";

// Only the backend's storage is set up for next/image; anything else loads directly
function isOptimizable(url: string) {
  return url.startsWith("https://appback.mared.site/storage/v1/object/public/");
}

// First two non-empty lines of the post text
function firstLines(text: string | null, count = 2) {
  if (!text) return null;
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, count);
  return lines.length ? lines.join("\n") : null;
}

function PostMedia({ post }: { post: Post }) {
  if (!post.image_url) return <span className="safe-img__fallback" aria-hidden />;

  if (post.media_type === "video") {
    return (
      <video
        className="post-card__media"
        src={post.image_url}
        muted
        autoPlay
        loop
        playsInline
        preload="metadata"
      />
    );
  }

  return (
    <SafeImage
      src={post.image_url}
      alt={post.caption_preview ?? post.product_name ?? ""}
      fill
      skeleton
      unoptimized={!isOptimizable(post.image_url)}
      sizes="(max-width: 760px) 46vw, 200px"
      className="post-card__media"
    />
  );
}

export default async function PostsSection({ posts }: { posts: Post[] }) {
  const visible = posts.filter((p) => p.image_url);
  if (visible.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section">
      <div className="container">
        <SectionHeader title={t("home.posts")} />
        <ProductRail>
          {visible.map((post) => {
            const product = post.product ?? post.products[0] ?? null;
            const caption = firstLines(post.caption_preview || post.caption);
            const content = (
              <>
                <PostMedia post={post} />
                {caption && (
                  <p className="post-card__caption" dir="auto">
                    {caption}
                  </p>
                )}
              </>
            );

            return (
              <div key={post.id} className="rail__item rail__item--post">
                {/* A post opens its product when it has one */}
                {product ? (
                  <Link href={`/product/${product.slug}`} className="post-card" aria-label={caption ?? product.name}>
                    {content}
                  </Link>
                ) : (
                  <div className="post-card">{content}</div>
                )}
              </div>
            );
          })}
        </ProductRail>
      </div>
    </section>
  );
}
