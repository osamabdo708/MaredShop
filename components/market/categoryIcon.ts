// A picture for each marketplace category, by its slug — or by words in its
// name for categories whose slug is an auto-generated id
const ICONS: Record<string, string> = {
  fashion: "👗",
  electronics: "🎧",
  home: "🛋️",
  beauty: "💄",
  kids: "🧸",
  sports: "⚽",
  auto: "🚗",
  grocery: "🛒",
  toys: "🎮",
  books: "📚",
  tools: "🛠️",
};

const BY_NAME: [RegExp, string][] = [[/معدات|أدوات|ادوات|عدد|tools?|equipment/i, "🛠️"]];

export function categoryIcon(slug: string, name = "") {
  return ICONS[slug] ?? BY_NAME.find(([re]) => re.test(name))?.[1] ?? "🛍️";
}
