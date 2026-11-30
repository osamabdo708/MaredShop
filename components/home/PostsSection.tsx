import Link from "next/link";
import type { Post } from "@/lib/api";
import { resolveMedia, type StoreMedia } from "@/lib/media";
import { productPath } from "@/lib/paths";
import MediaView from "@/components/MediaView";
import SectionHeader from "./SectionHeader";
import ProductRail from "./ProductRail";
import { getT } from "@/lib/i18n/server";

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

export default async function PostsSection({ posts, storeSlug }: { posts: Post[]; storeSlug: string }) {
  const visible = posts
    .map((post) => ({ post, media: resolveMedia(post) }))
    .filter((item): item is { post: Post; media: StoreMedia } => Boolean(item.media));
  if (visible.length === 0) return null;
  const t = await getT();

  return (
    <section className="home-section">
      <div className="container">
        <SectionHeader title={t("home.posts")} />
        <ProductRail>
          {visible.map(({ post, media }) => {
            const product = post.product ?? post.products[0] ?? null;
            const caption = firstLines(post.caption_preview || post.caption);
            const content = (
              <>
                <MediaView
                  media={media}
                  alt={post.caption_preview ?? post.product_name ?? ""}
                  sizes="(max-width: 760px) 46vw, 200px"
                  className="post-card__media"
                />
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
                  <Link href={productPath(storeSlug, product.slug)} className="post-card" aria-label={caption ?? product.name}>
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
