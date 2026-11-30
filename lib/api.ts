export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://appback.mared.site/functions/v1/storefront";


export type HeroBackground = {
  url: string;
  type: "video" | "image";
};

export type SocialLink = {
  url: string;
  name: string;
};

export type FreeShipping = {
  enabled: boolean;
  min_order: number;
};

export type Store = {
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  hero_background: HeroBackground | null;
  favicon_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  email: string | null;
  /** Not returned by the API yet; the WhatsApp number is used until it is */
  phone?: string | null;
  country: { code: string; name: string } | null;
  address: string | null;
  returns_and_exchange?: string | null;
  privacy_policy?: string | null;
  terms_and_conditions?: string | null;
  free_shipping?: FreeShipping | null;
  electronic_payment_activated?: boolean;
  /** Not returned by the store endpoint yet; /stores only lists stores where it's true */
  show_in_mared_shop?: boolean;
  channels: {
    buy_now?: {
      whatsapp?: string | null;
      telegram?: string | null;
    };
    social?: {
      facebook?: SocialLink;
      instagram?: SocialLink;
      tiktok?: SocialLink;
    } & Record<string, SocialLink | undefined>;
  } | null;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

export class ApiError extends Error {
  constructor(
    public status: number,
    path: string,
  ) {
    super(`API request failed: ${status} ${path}`);
  }
}

const RETRY_DELAY_MS = 400;

// The backend sometimes fails a request with a 5xx that succeeds right after,
// so server errors and network failures get one more try
async function fetchWithRetry(url: string, revalidate: number) {
  try {
    const res = await fetch(url, { next: { revalidate } });
    if (res.status < 500) return res;
  } catch {
    // network error — retry below
  }
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return fetch(url, { next: { revalidate } });
}

async function apiGet<T>(path: string, revalidate = 300): Promise<T> {
  const res = await fetchWithRetry(`${API_BASE_URL}${path}`, revalidate);

  if (!res.ok) {
    throw new ApiError(res.status, path);
  }

  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) {
    throw new Error(`API returned unsuccessful response: ${path}`);
  }

  return json.data;
}

export async function getStore(slug: string) {
  try {
    return await apiGet<Store>(`/${encodeURIComponent(slug)}`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export type ProductSection = "all" | "discounted" | "top-selling" | "top-reviewed";
export type ProductSort = "newest" | "price-asc" | "price-desc";

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  url: string;
  image_url: string | null;
  gallery_images: string[];
  price: number;
  sale_price: number | null;
  price_range: { min: number; max: number } | null;
  discount: {
    type: "percentage" | "fixed";
    percentage: number;
    amount: number;
    name: string | null;
  } | null;
  stock: number;
  in_stock: boolean;
  has_variants: boolean;
  variant_count: number;
  category: { id: string; name: string } | null;
  main_category?: MainCategoryRef | null;
  brand: { id: string; name: string; logo_url: string | null } | null;
  /** Only set on marketplace catalog items */
  store?: StoreRef | null;
  /** Built-in wholesale (quantity prices) set on the product — not an offer */
  has_wholesale?: boolean;
  wholesale?: ProductWholesale | null;
  rating: { average: number; count: number };
  created_at: string;
};

export type MainCategoryRef = { id: string; name: string; slug: string };

/** Quantity break: from `qty` pieces, each costs `unit_price` (₪) */
export type WholesaleTier = { qty: number; unit_price: number };

export type ProductWholesale = {
  enabled: boolean;
  qty_breaks: number[];
  /** Product-level prices (simple products; only a fallback when by_variant is set) */
  tiers: WholesaleTier[];
  by_variant:
    | {
        id: string | null;
        option1: string | null;
        option2: string | null;
        option3: string | null;
        tiers: WholesaleTier[];
      }[]
    | null;
};

/** The source store of a catalog product */
export type StoreRef = {
  id?: string;
  slug: string;
  name: string;
  logo_url: string | null;
  url?: string | null;
};

export type ProductQuery = {
  q?: string;
  category_id?: string;
  brand_id?: string;
  section?: ProductSection;
  sort?: ProductSort;
  page?: number;
  limit?: number;
};

export type ProductList = {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_more: boolean;
  };
  filters: {
    q: string | null;
    section: ProductSection;
    sort: ProductSort;
    category_id: string | null;
    brand_id: string | null;
  };
};

export function getProducts(slug: string, query: ProductQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return apiGet<ProductList>(`/${encodeURIComponent(slug)}/products${qs ? `?${qs}` : ""}`, 60);
}

export type Category = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  parent_id: string | null;
  sort_order: number;
  product_count: number;
};

export type CategoryNode = Category & { children: CategoryNode[] };

export type Brand = {
  id: string;
  name: string;
  logo_url: string | null;
  sort_order: number;
  product_count: number;
};

export function getCategories(slug: string) {
  return apiGet<{ items: Category[]; tree: CategoryNode[] }>(`/${encodeURIComponent(slug)}/categories`);
}

export function getBrands(slug: string) {
  return apiGet<{ items: Brand[] }>(`/${encodeURIComponent(slug)}/brands`);
}

export type OfferType = "product_discount" | "buy_x_get_y" | "bundle" | "wholesale";
export type BxgyMode = "same" | "pool" | "cross";
export type BundleMode = "set" | "pool";

export type OfferItem = {
  product_id: string;
  qty: number;
  name: string | null;
};

export type WholesaleBreak = {
  qty: number;
  unit_price: number;
  total_price: number;
  kind: "unit";
};

export type WholesaleItem = {
  product_id: string;
  name: string | null;
  breaks: WholesaleBreak[];
};

export type ProductDiscountRecipe = {
  type: "product_discount";
  discount_type: "percentage" | "fixed" | null;
  discount_value: number | null;
  product_ids: string[];
};

export type BuyXGetYRecipe = {
  type: "buy_x_get_y";
  mode: BxgyMode;
  buy_qty: number | null;
  get_qty: number | null;
  product_ids: string[];
  buy_items: OfferItem[];
  get_items: OfferItem[];
};

export type BundleRecipe = {
  type: "bundle";
  mode: BundleMode;
  bundle_qty: number | null;
  bundle_price: number | null;
  product_ids: string[];
  bundle_items: OfferItem[];
};

export type WholesaleRecipe = {
  type: "wholesale";
  product_ids: string[];
  items: WholesaleItem[];
};

export type OfferRecipe = ProductDiscountRecipe | BuyXGetYRecipe | BundleRecipe | WholesaleRecipe;

export type Offer = {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  offer_type: OfferType;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  image_url: string | null;
  media_url?: string | null;
  media_type?: "image" | "video" | null;
  media_ratio?: "1:1" | "2:3" | "3:2" | string | null;
  media?: {
    url: string;
    type: "image" | "video";
    ratio: "1:1" | "2:3" | "3:2" | string;
  } | null;
  url: string;
  summary: string | null;
  product_ids: string[];
  category_ids: string[];
  recipe?: OfferRecipe | null;
  discount_type: "percentage" | "fixed" | null;
  discount_value: number | null;
  buy_qty: number | null;
  get_qty: number | null;
  bundle_qty: number | null;
  bundle_price: number | null;
  buy_items: OfferItem[];
  get_items: OfferItem[];
  bundle_items: OfferItem[];
  quantity_price_items?: WholesaleItem[];
  created_at: string;
  updated_at: string;
};

export function getOffers(slug: string) {
  // Short cache so price changes made in the dashboard show up quickly
  return apiGet<{ items: Offer[] }>(`/${encodeURIComponent(slug)}/offers`, 60);
}

// The API has no single-offer endpoint, so pick it from the (cached) list
export async function getOffer(slug: string, id: string) {
  const { items } = await getOffers(slug);
  return items.find((o) => o.id === id) ?? null;
}

export type PostProduct = {
  id: string;
  slug: string;
  name: string;
  image_url: string | null;
  url: string;
};

export type Post = {
  id: string;
  image_url: string | null;
  media_url?: string | null;
  media_type?: "image" | "video" | null;
  media_ratio?: "1:1" | "2:3" | "3:2" | string | null;
  media?: {
    url: string;
    type: "image" | "video";
    ratio: "1:1" | "2:3" | "3:2" | string;
  } | null;
  caption: string | null;
  caption_preview: string | null;
  extra_details: unknown;
  product_ids: string[];
  product: PostProduct | null;
  products: PostProduct[];
  product_name: string | null;
  status: string;
  show_on_storefront: boolean;
  created_at: string;
  updated_at: string;
};

// Marketing posts for the "latest posts" section, newest first
export function getPosts(slug: string, limit = 24) {
  // Short cache so posts newly marked "show on storefront" appear quickly
  return apiGet<{ items: Post[] }>(`/${encodeURIComponent(slug)}/posts?limit=${limit}`, 60);
}

export type BannerPlacement = "hero" | "slider" | "inline" | "bottom" | "popup";

export type BannerLinkType = "none" | "brand" | "category" | "product" | "offer" | "url";

export type BannerLink = {
  type: BannerLinkType | string;
  id: string | null;
  url: string | null;
};

export type Banner = {
  placement: BannerPlacement;
  position: number;
  type: "image" | "video";
  url: string;
  side: "right" | "left" | null;
  appears: string;
  page: string;
  href?: string | null;
  link?: BannerLink | null;
};

// Home page banners. The hero placement is not used here: the hero keeps
// the store's own background.
export function getBanners(slug: string) {
  return apiGet<{ items: Banner[] }>(`/${encodeURIComponent(slug)}/banners`, 60);
}

const MAX_PAGE_SIZE = 100;

// Every product in the store (pages read in parallel, cached)
export async function getAllProducts(slug: string) {
  const first = await getProducts(slug, { limit: MAX_PAGE_SIZE, page: 1 });
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.total_pages - 1) }, (_, i) =>
      getProducts(slug, { limit: MAX_PAGE_SIZE, page: i + 2 }),
    ),
  );
  return [first, ...rest].flatMap((page) => page.items);
}

// The API has no "fetch by ids" filter, so read the whole catalogue
// and pick the requested products.
export async function getProductsByIds(slug: string, ids: string[]) {
  if (ids.length === 0) return [];
  const byId = new Map((await getAllProducts(slug)).map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
}

export type ProductOption = {
  name: string;
  values: { value: string; image_url: string | null }[];
};

export type ProductVariant = {
  id: string;
  option1: string | null;
  option2: string | null;
  option3: string | null;
  sku: string | null;
  price: number;
  sale_price: number | null;
  stock: number;
  in_stock: boolean;
  image_url: string | null;
  /** [] when this variant has no wholesale */
  wholesale_tiers?: WholesaleTier[];
};

export type Review = {
  id: string;
  rating: number;
  comment: string | null;
  display_name: string | null;
  display_avatar: string | null;
  created_at: string;
};

export type ProductDetail = Product & {
  sku: string | null;
  options: ProductOption[];
  variants: ProductVariant[];
  seo: { title: string | null; description: string | null };
  reviews: Review[];
  related: Product[];
};

// Accepts the product slug or id; null when the product doesn't exist
export async function getProduct(slug: string, idOrSlug: string) {
  try {
    return await apiGet<ProductDetail>(
      `/${encodeURIComponent(slug)}/products/${encodeURIComponent(idOrSlug)}`,
      60,
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

const RELATED_LIMIT = 12;

// Same-brand products first, then same-category ones; excludes the product itself
export async function getRelatedProducts(slug: string, product: Product) {
  const [byBrand, byCategory] = await Promise.all([
    product.brand
      ? getProducts(slug, { brand_id: product.brand.id, limit: RELATED_LIMIT + 1 })
      : null,
    product.category
      ? getProducts(slug, { category_id: product.category.id, limit: RELATED_LIMIT + 1 })
      : null,
  ]);

  const seen = new Set([product.id]);
  const related: Product[] = [];
  for (const item of [...(byBrand?.items ?? []), ...(byCategory?.items ?? [])]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    related.push(item);
    if (related.length === RELATED_LIMIT) break;
  }
  return related;
}

export type ShippingMethod = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  estimated_days: number | null;
};

export type CheckoutPaymentMethod = {
  id: string;
  name: string;
  type: "cod" | "electronic" | string;
};

export type CheckoutOtp = {
  required: boolean;
  channel: string;
  connected: boolean;
  dial_codes?: string[];
};

export type CheckoutData = {
  shipping_methods: ShippingMethod[];
  payment_methods: CheckoutPaymentMethod[];
  free_shipping: FreeShipping | null;
  electronic_payment_activated: boolean;
  shipping_mode: string;
  otp?: CheckoutOtp | null;
};

export function getShippingMethods(slug: string) {
  return apiGet<{ items: ShippingMethod[] }>(`/${encodeURIComponent(slug)}/shipping-methods`, 60);
}

export function getCheckout(slug: string) {
  return apiGet<CheckoutData>(`/${encodeURIComponent(slug)}/checkout`, 0);
}

export type CreateOrderItem = {
  product_id: string;
  quantity: number;
  selected_variants?: Record<string, string>;
  unit_price?: number;
};

export type CreateOrderInput = {
  customer_name: string;
  customer_phone: string;
  address: string;
  notes?: string;
  shipping_method_id: string;
  payment_method: string;
  custom_total?: number;
  offer_note?: string;
  checkout_token?: string;
  /** Where the order was placed — always "MaredShop" from this site */
  source?: string;
  items: CreateOrderItem[];
};

export type CreatedOrder = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  shipping_method: {
    id: string;
    name: string;
    price: number;
    estimated_days: number | null;
  } | null;
  payment_method: {
    id: string;
    name: string;
    type: string;
  } | null;
  offer_note: string | null;
  products_subtotal: number;
  shipping_price: number;
  total: number;
  custom_total_applied?: boolean;
  status: string;
  payment_url: string | null;
};

function apiErrorMessage(json: unknown, fallback: string) {
  if (!json || typeof json !== "object") return fallback;
  const rec = json as Record<string, unknown>;
  for (const key of ["error", "message", "detail"]) {
    const value = rec[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return fallback;
}

function apiErrorCode(json: unknown) {
  if (!json || typeof json !== "object") return "";
  const value = (json as Record<string, unknown>).error;
  return typeof value === "string" ? value : "";
}

export class StorefrontError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as
    | (ApiResponse<T> & { error?: string; message?: string; checkout_token?: string })
    | null;
  const code = apiErrorCode(json) || `http_${res.status}`;
  if (!res.ok || !json?.success) {
    throw new StorefrontError(res.status, code, apiErrorMessage(json, `API request failed: ${res.status} ${path}`));
  }
  if (json.data != null) return json.data;
  const { success: _success, error: _error, message: _message, ...rest } = json;
  return rest as T;
}

export async function sendCheckoutOtp(slug: string, phone: string) {
  return apiPost<{ retry_after?: number; expires_in?: number }>(`/${encodeURIComponent(slug)}/otp/send`, { phone });
}

export async function verifyCheckoutOtp(slug: string, phone: string, code: string) {
  const data = await apiPost<{ checkout_token?: string }>(`/${encodeURIComponent(slug)}/otp/verify`, { phone, code });
  if (!data.checkout_token) {
    throw new StorefrontError(400, "checkout_token_invalid", "checkout_token_invalid");
  }
  return data.checkout_token;
}

/** Order source sent with every order placed on this site */
export const ORDER_SOURCE = "MaredShop";

export async function createOrder(slug: string, input: CreateOrderInput) {
  const data = await apiPost<CreatedOrder>(`/${encodeURIComponent(slug)}/orders`, {
    ...input,
    source: ORDER_SOURCE,
  });
  if (!data?.id && !data?.order_number) {
    throw new StorefrontError(500, "order_failed", "order_failed");
  }
  return data;
}

/** Shipping is free when the store enabled it and the product total reaches min_order. */
export function shippingFeeFor(
  method: ShippingMethod | null | undefined,
  productsSubtotal: number,
  free: FreeShipping | null | undefined,
) {
  if (!method) return 0;
  if (free?.enabled && productsSubtotal >= free.min_order) return 0;
  return method.price;
}

// ---------- Marketplace (all stores) ----------

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_more: boolean;
};

export type MarketStore = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  url: string | null;
  address: string | null;
  country: { code: string; name: string } | null;
  show_in_mared_shop: boolean;
  /** Not in the list response yet; read from the store details when missing */
  hero_background?: HeroBackground | null;
  created_at: string;
};

function toQuery(query: Record<string, unknown>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** Stores shown in MaredShop, with search and pages */
export function getMarketStores(query: { q?: string; page?: number; limit?: number } = {}) {
  return apiGet<{ items: MarketStore[]; pagination: Pagination }>(`/stores${toQuery(query)}`, 120);
}

const STORES_PAGE = 100;

/** Every store shown in MaredShop */
export async function getAllMarketStores() {
  const first = await getMarketStores({ page: 1, limit: STORES_PAGE });
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.total_pages - 1) }, (_, i) =>
      getMarketStores({ page: i + 2, limit: STORES_PAGE }),
    ),
  );
  return [first, ...rest].flatMap((p) => p.items);
}

export type CatalogQuery = {
  q?: string;
  main_category_id?: string;
  /** Store uuid or store slug */
  store_id?: string;
  brand_id?: string;
  section?: ProductSection;
  sort?: ProductSort;
  page?: number;
  limit?: number;
};

export type CatalogList = {
  items: (Product & { store: StoreRef })[];
  pagination: Pagination;
  filters: {
    q: string | null;
    section: ProductSection;
    sort: ProductSort;
    main_category_id: string | null;
    store_id: string | null;
    brand_id: string | null;
  };
};

/** Products from every store shown in MaredShop */
export function getCatalog(query: CatalogQuery = {}) {
  return apiGet<CatalogList>(`/catalog${toQuery(query)}`, 60);
}

export type MainCategory = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  image_url?: string | null;
  product_count: number;
};

/** Marketplace-wide categories (not a store's own categories) */
export function getMainCategories() {
  return apiGet<{ items: MainCategory[] }>(`/main-categories`, 300);
}

/**
 * Whether a store may be shown in MaredShop: it must be listed by /stores
 * (enabled, "show in MaredShop" on, has a slug). If that list can't be loaded
 * the store is allowed, so an API hiccup doesn't hide every store.
 */
export async function isStoreInMarket(store: Pick<Store, "slug" | "show_in_mared_shop">) {
  if (store.show_in_mared_shop === false) return false;
  try {
    const stores = await getAllMarketStores();
    return stores.some((s) => s.slug === store.slug);
  } catch (err) {
    console.error(err);
    return true;
  }
}

const WHOLESALE_SCAN_PAGES = 20;

/**
 * Catalog page limited to products with built-in wholesale. The API has no
 * such filter yet, so the matching catalog pages are read (cached) and
 * filtered here, then paged like the API would.
 */
export async function getWholesaleCatalog(query: CatalogQuery = {}): Promise<CatalogList> {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 24));
  const base = { ...query, page: 1, limit: 100 };
  const first = await getCatalog(base);
  const pages = Math.min(first.pagination.total_pages, WHOLESALE_SCAN_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
      getCatalog({ ...base, page: i + 2 }).catch(() => null),
    ),
  );
  const all = [first, ...rest]
    .filter((p): p is CatalogList => Boolean(p))
    .flatMap((p) => p.items)
    .filter((p) => p.has_wholesale);
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items: all.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total, total_pages: totalPages, has_more: page < totalPages },
    filters: first.filters,
  };
}

/** A store's products limited to built-in wholesale (filtered here, like the catalog) */
export async function getWholesaleProducts(slug: string, query: ProductQuery = {}): Promise<ProductList> {
  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(100, Math.max(1, query.limit ?? 24));
  const base = { ...query, page: 1, limit: 100 };
  const first = await getProducts(slug, base);
  const pages = Math.min(first.pagination.total_pages, WHOLESALE_SCAN_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
      getProducts(slug, { ...base, page: i + 2 }).catch(() => null),
    ),
  );
  const all = [first, ...rest]
    .filter((p): p is ProductList => Boolean(p))
    .flatMap((p) => p.items)
    .filter((p) => p.has_wholesale);
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items: all.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total, total_pages: totalPages, has_more: page < totalPages },
    filters: first.filters,
  };
}
