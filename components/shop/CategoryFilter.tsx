import Link from "next/link";
import type { CategoryNode } from "@/lib/api";
import { buildShopHref, type ShopParams } from "@/lib/shop-href";
import { getT } from "@/lib/i18n/server";

function hasProducts(node: CategoryNode): boolean {
  return node.product_count > 0 || node.children.some(hasProducts);
}

// Ids from a root down to the node with `id`, or [] if not found
function findPath(nodes: CategoryNode[], id: string): string[] {
  for (const node of nodes) {
    if (node.id === id) return [node.id];
    const sub = findPath(node.children, id);
    if (sub.length) return [node.id, ...sub];
  }
  return [];
}

// Vertical category tree; subcategories open along the selected path
export default async function CategoryFilter({
  tree,
  params,
  base,
}: {
  tree: CategoryNode[];
  params: ShopParams;
  base: string;
}) {
  const roots = tree.filter(hasProducts);
  if (roots.length === 0) return null;
  const t = await getT();

  const openPath = new Set(params.category_id ? findPath(roots, params.category_id) : []);

  function renderNodes(nodes: CategoryNode[]) {
    return (
      <ul className="filter-list">
        {nodes.map((node) => {
          const active = node.id === params.category_id;
          const children = node.children.filter(hasProducts);
          const open = openPath.has(node.id) && children.length > 0;

          return (
            <li key={node.id}>
              <Link
                href={buildShopHref(params, { category_id: node.id }, base)}
                className={`filter-link${active ? " filter-link--active" : ""}`}
                aria-current={active ? "true" : undefined}
                aria-expanded={children.length > 0 ? open : undefined}
              >
                <span className="filter-link__name">
                  {node.name}
                  {children.length > 0 && (
                    <span className="filter-link__caret" aria-hidden>
                      {open ? "▾" : "‹"}
                    </span>
                  )}
                </span>
                <span className="filter-link__count">{node.product_count}</span>
              </Link>
              {open && <div className="filter-list__sub">{renderNodes(children)}</div>}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <nav aria-label={t("shop.categories")}>
      <ul className="filter-list">
        <li>
          <Link
            href={buildShopHref(params, { category_id: undefined }, base)}
            className={`filter-link${!params.category_id ? " filter-link--active" : ""}`}
          >
            <span className="filter-link__name">{t("shop.allCategories")}</span>
          </Link>
        </li>
      </ul>
      {renderNodes(roots)}
    </nav>
  );
}
