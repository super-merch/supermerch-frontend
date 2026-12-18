import categoryData from "../../scripts/category-finder/authoritative-category-ids.json" with { type: "json" };

const categories = new Map(
  [...categoryData.parents, ...categoryData.leaves].map(item => [item.id, item]),
);

// Use customer-facing names wherever the catalogue uses internal shorthand.
const labels = new Map([
  ["Writing", "Pens & Writing Accessories"],
  ["Misc Writing", "Other Writing Accessories"],
  ["Misc Events", "Other Event Supplies"],
  ["Misc Outdoors", "Other Outdoor Products"],
  ["Misc Tech", "Other Tech Accessories"],
  ["Misc Print", "Other Printed Products"],
  ["Misc Golf", "Other Golf Accessories"],
  ["Misc Office", "Other Office Supplies"],
  ["Misc Health & Personal", "Other Personal Care Products"],
  ["Misc Fun & Games", "Other Games & Toys"],
  ["Hospitality Wears", "Hospitality Uniforms"],
  ["Shirts & Tee", "Shirts & T-Shirts"],
  ["Phone & Technology", "Tech Accessories"],
  ["Print", "Printed Merchandise"],
  ["Golf", "Golf Accessories"],
  ["Health & Personal", "Health & Personal Care Products"],
  ["Leisure & Outdoors", "Outdoor Merchandise"],
  ["Home & Living", "Home & Living Gifts"],
  ["Office & Business", "Office Supplies"],
  ["Exhibitions & Events", "Event Merchandise"],
  ["Lunch Bags/Lunch Boxes", "Lunch Bags & Lunch Boxes"],
  ["Flashdrives", "USB Flash Drives"],
  ["Powerbanks", "Power Banks"],
  ["Jerseys", "Sports Jerseys"],
  ["Chefs Jackets", "Chef Jackets"],
  ["Chefs Pants", "Chef Pants"],
]);

const apparel = new Set([
  "Bottoms", "Headwear", "Shirts", "Uniforms", "Workwear", "Hospitality Wears",
  "Shirts & Tee", "Pants & Bottoms", "Jackets", "Jumpers", "Clothing Accessories",
]);

const buyingAdvice = new Map([
  ["Bags", "Compare sizes, materials and branding options for your next event or team order."],
  ["Drinkware", "Compare capacities, materials and logo options for staff gifts and events."],
  ["Writing", "Compare styles and logo options for conferences, client gifts and office supplies."],
  ["Exhibitions & Events", "Plan your next exhibition or event with quantity pricing and custom quotes."],
  ["Confectionery", "Explore gift ideas for events and client thank-you packs. Ask about branding and quantities."],
  ["Office & Business", "Explore ideas for staff welcome packs, conferences and client gifts."],
  ["Golf", "Explore options for corporate golf days, club events and player gifts."],
]);

export function getCategorySeo(id) {
  const item = categories.get(id);
  if (!item) return null;

  const group = item.parentName || item.name;
  const name = labels.get(item.name) || item.name.replace(/^Misc /, "Other ");
  const sports = group === "Sports Uniforms" || group === "Sportswear";
  const clothing = apparel.has(group);
  let heading = name;
  let advice = buyingAdvice.get(group) || "Compare options for your next bulk order and request a custom quote.";

  if (sports) {
    heading = "Custom " + name;
    advice = "Compare teamwear for your club and ask about colours, logos and order quantities.";
  } else if (clothing) {
    heading = "Custom " + name;
    advice = "Compare styles for your team and ask about sizing, logo placement and bulk quantities.";
  } else if (item.id === "PA-03") {
    heading = "Custom Branded Cooler Bags";
    advice = "Compare sizes and logo options for staff gifts, club events and summer promotions.";
  } else if (["Bags", "Writing", "Drinkware", "Office & Business"].includes(group)) {
    heading = "Branded " + name;
  }

  heading = heading.replace(/^(Custom|Branded) Other /, (_, prefix) => "Other " + prefix + " ");

  // Distinguish overlapping ranges using their catalogue context.
  if (item.id === "PV-07") heading = "Sports Shorts for Team Uniforms";
  if (item.id === "PT-13") heading = "Printed Sticky Notes & Flags";
  if (item.id === "PQ-03") heading = "Blankets for Outdoor Events";
  if (item.id === "PM-02") heading = "Blankets for Corporate Gifts";

  return {
    heading,
    title: heading + " Australia | Super Merch",
    description: "Browse " + heading + " from Super Merch Australia. " + advice,
  };
}

export const cleanText = (value) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

export function categoryHeading(fallback, metaTitle) {
  const title = cleanText(metaTitle);
  return title ? title.replace(/ \| Super Merch Australia$/i, "").trim() || title : fallback;
}
