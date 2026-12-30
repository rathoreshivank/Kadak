import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMG = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "catalogImages.json"), "utf8")
);

const slugify = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const imageFor = (id) => {
  const url = IMG[id];
  if (!url) throw new Error(`Missing catalog image for "${id}"`);
  return [url];
};

// Curated 17-product catalog (9 single-estate Indian coffees + 8 small-lot teas).
// Every product uses a 100% unique unbranded editorial photo from catalogImages.json,
// covers every storefront filter (category, roastLevel, teaType, flavourProfile,
// drinkingPreference, price range, and inStock), and is ordered oldest -> newest so
// default "Sort: Newest" opens with a balanced 6-coffee / 6-tea first page.
const RAW_PRODUCTS = [
  {
    name: "Biligiri Rangan Hills",
    description:
      "Medium roast Arabica grown under forest canopy in the BR Hills, balancing roasted hazelnut, butterscotch, and soft floral sweetness.",
    imageId: "coffee-ivory-pouch",
    category: "coffee",
    roastLevel: "Medium",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Nutty", "Floral"],
    tastingNotes: ["Roasted Hazelnut", "Butterscotch", "Wildflower Honey"],
    quickFacts: {
      origin: "BR Hills, Karnataka",
      altitude: "1,350 m",
      brewTemp: "92°C",
      steepTime: "4 min",
      caffeine: "High",
    },
    variants: [
      { label: "250g", price: 569, stock: 0 },
      { label: "500g", price: 1039, stock: 0 },
    ],
    soldCount: 160,
  },
  {
    name: "Old Delhi Tapri Chai",
    description:
      "Brisk Upper Assam CTC blended with whole cinnamon bark, star anise, clove, and green cardamom for a classic spiced milk chai.",
    imageId: "tea-detail-spices",
    category: "tea",
    teaType: "Masala Chai",
    drinkingPreference: ["With Milk"],
    flavourProfile: ["Bold", "Spiced"],
    tastingNotes: ["Cinnamon Bark", "Star Anise", "Clove"],
    quickFacts: {
      origin: "Upper Assam",
      altitude: "150 m",
      brewTemp: "100°C",
      steepTime: "4 min",
      caffeine: "Medium",
    },
    variants: [
      { label: "100g", price: 269, stock: 0 },
      { label: "250g", price: 579, stock: 0 },
    ],
    soldCount: 145,
  },
  {
    name: "Chikmagalur Decaf Nightcap",
    description:
      "Swiss-water decaffeinated medium roast from Chikmagalur with comforting malt, toasted almond, and gentle milk-cocoa notes.",
    imageId: "coffee-detail-light",
    category: "coffee",
    roastLevel: "Medium",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Chocolatey", "Nutty"],
    tastingNotes: ["Malt", "Toasted Almond", "Soft Cocoa"],
    quickFacts: {
      origin: "Chikmagalur, Karnataka",
      altitude: "1,200 m",
      brewTemp: "92°C",
      steepTime: "4 min",
      caffeine: "Low",
    },
    variants: [
      { label: "250g", price: 629, stock: 14 },
      { label: "500g", price: 1149, stock: 0 },
    ],
    soldCount: 195,
  },
  {
    name: "Nilgiri Bamboo Oolong",
    description:
      "Semi-oxidized highland Nilgiri oolong rolled into whole silvery-green leaves, yielding sweet bamboo, nectarine, and warm honey.",
    imageId: "tea-detail-greenleaves",
    category: "tea",
    teaType: "Oolong",
    drinkingPreference: ["Without Milk"],
    flavourProfile: ["Malty", "Floral"],
    tastingNotes: ["Sweet Bamboo", "Nectarine", "Wild Honey"],
    quickFacts: {
      origin: "Coonoor, Tamil Nadu",
      altitude: "1,500 m",
      brewTemp: "88°C",
      steepTime: "3 min",
      caffeine: "Medium",
    },
    variants: [
      { label: "50g", price: 589, stock: 11 },
      { label: "100g", price: 1089, stock: 0 },
    ],
    soldCount: 240,
  },
  {
    name: "Araku Valley Organic",
    description:
      "High-altitude washed Arabica from the Eastern Ghats roasted light to preserve crisp orange blossom, apricot, and raw cane sweetness.",
    imageId: "coffee-light-pouch",
    category: "coffee",
    roastLevel: "Light",
    drinkingPreference: ["Without Milk"],
    flavourProfile: ["Floral"],
    tastingNotes: ["Orange Blossom", "Apricot", "Cane Sugar"],
    quickFacts: {
      origin: "Araku Valley, Andhra Pradesh",
      altitude: "1,100 m",
      brewTemp: "90°C",
      steepTime: "3 min",
      caffeine: "Medium",
    },
    variants: [
      { label: "250g", price: 649, stock: 3 },
      { label: "500g", price: 1179, stock: 2 },
    ],
    soldCount: 310,
  },
  {
    name: "Darjeeling First Flush Classic",
    description:
      "Spring-harvest whole-leaf black tea from Kurseong with golden tips, fragrant muscatel character, and a clean apricot finish.",
    imageId: "tea-detail-blackleaves",
    category: "tea",
    teaType: "Black",
    drinkingPreference: ["Without Milk"],
    flavourProfile: ["Floral", "Malty"],
    tastingNotes: ["Muscatel", "Spring Blossom", "Apricot"],
    quickFacts: {
      origin: "Kurseong, Darjeeling",
      altitude: "1,450 m",
      brewTemp: "95°C",
      steepTime: "3–4 min",
      caffeine: "High",
    },
    variants: [
      { label: "100g", price: 549, stock: 18 },
      { label: "250g", price: 1179, stock: 10 },
    ],
    soldCount: 340,
  },
  {
    name: "Monsoon Malabar AA",
    description:
      "Malabar coast beans exposed to monsoon winds and roasted dark for low acidity, heavy body, baker's chocolate, and warm oak.",
    imageId: "coffee-detail-espresso",
    category: "coffee",
    roastLevel: "Dark",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Bold", "Chocolatey"],
    tastingNotes: ["Baker's Chocolate", "Toasted Oak", "Warm Spice"],
    quickFacts: {
      origin: "Malabar Coast, Kerala",
      altitude: "900 m",
      brewTemp: "94°C",
      steepTime: "4 min",
      caffeine: "High",
    },
    variants: [
      { label: "250g", price: 469, stock: 22 },
      { label: "500g", price: 849, stock: 12 },
    ],
    soldCount: 495,
  },
  {
    name: "Darjeeling Silver Needle",
    description:
      "Hand-plucked downy buds sun-dried in small spring lots, steeping into a pale golden cup with white melon and honeysuckle.",
    imageId: "tea-oolong-white",
    category: "tea",
    teaType: "White",
    drinkingPreference: ["Without Milk"],
    flavourProfile: ["Floral"],
    tastingNotes: ["White Melon", "Honeysuckle", "Delicate Sweet"],
    quickFacts: {
      origin: "Darjeeling, West Bengal",
      altitude: "1,650 m",
      brewTemp: "78°C",
      steepTime: "3 min",
      caffeine: "Low",
    },
    variants: [
      { label: "50g", price: 799, stock: 4 },
      { label: "100g", price: 1479, stock: 2 },
    ],
    soldCount: 280,
  },
  {
    name: "Baba Budangiri Reserve",
    description:
      "Medium-dark Chikmagalur estate roast structured around bittersweet dark chocolate, roasted walnut, and deep molasses.",
    imageId: "coffee-detail-dark",
    category: "coffee",
    roastLevel: "Medium Dark",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Chocolatey", "Bold"],
    tastingNotes: ["Dark Chocolate", "Walnut", "Molasses"],
    quickFacts: {
      origin: "Chikmagalur, Karnataka",
      altitude: "1,350 m",
      brewTemp: "93°C",
      steepTime: "4 min",
      caffeine: "High",
    },
    variants: [
      { label: "250g", price: 549, stock: 20 },
      { label: "500g", price: 999, stock: 11 },
    ],
    soldCount: 390,
  },
  {
    name: "Turmeric Ginger Chamomile",
    description:
      "Caffeine-free botanical infusion combining Lakadong turmeric, sliced ginger, and whole Himalayan chamomile blossoms.",
    imageId: "tea-herbal-cup",
    category: "tea",
    teaType: "Herbal",
    drinkingPreference: ["Without Milk", "With Milk"],
    flavourProfile: ["Spiced", "Floral"],
    tastingNotes: ["Lakadong Turmeric", "Fresh Ginger", "Whole Chamomile"],
    quickFacts: {
      origin: "Jaintia Hills & Himachal",
      altitude: "1,200 m",
      brewTemp: "96°C",
      steepTime: "5 min",
      caffeine: "Low",
    },
    variants: [
      { label: "100g", price: 339, stock: 24 },
      { label: "250g", price: 729, stock: 14 },
    ],
    soldCount: 440,
  },
  {
    name: "Coorg Honey Sun-Dried",
    description:
      "Honey-processed Coorg Arabica roasted light for pour-over brewing, highlighting wild honey, jasmine blossom, and toasted hazelnut.",
    imageId: "coffee-detail-pourover",
    category: "coffee",
    roastLevel: "Light",
    drinkingPreference: ["Without Milk"],
    flavourProfile: ["Floral", "Nutty"],
    tastingNotes: ["Wild Honey", "Jasmine", "Hazelnut"],
    quickFacts: {
      origin: "Coorg, Karnataka",
      altitude: "1,150 m",
      brewTemp: "90°C",
      steepTime: "3 min",
      caffeine: "Medium",
    },
    variants: [
      { label: "250g", price: 599, stock: 18 },
      { label: "500g", price: 1089, stock: 9 },
    ],
    soldCount: 370,
  },
  {
    name: "Kangra Himalayan Green",
    description:
      "Whole-leaf green tea harvested in Kangra Valley, offering sweet meadow grass, green almond, and a crisp mineral finish.",
    imageId: "tea-green-himalayan",
    category: "tea",
    teaType: "Green",
    drinkingPreference: ["Without Milk"],
    flavourProfile: ["Floral"],
    tastingNotes: ["Sweet Grass", "Green Almond", "Crisp Finish"],
    quickFacts: {
      origin: "Kangra Valley, Himachal",
      altitude: "1,400 m",
      brewTemp: "80°C",
      steepTime: "2–3 min",
      caffeine: "Low",
    },
    variants: [
      { label: "100g", price: 329, stock: 26 },
      { label: "250g", price: 709, stock: 14 },
    ],
    soldCount: 410,
  },
  {
    name: "Malabar Monsooned Reserve",
    description:
      "Medium-dark Western Ghats lot tailored for moka pot and French press, pairing dark cocoa, toasted hazelnut, and warm clove.",
    imageId: "coffee-meddark-moka",
    category: "coffee",
    roastLevel: "Medium Dark",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Chocolatey", "Nutty"],
    tastingNotes: ["Dark Cocoa", "Toasted Hazelnut", "Clove"],
    quickFacts: {
      origin: "Chikmagalur, Karnataka",
      altitude: "1,200 m",
      brewTemp: "93°C",
      steepTime: "4 min",
      caffeine: "High",
    },
    variants: [
      { label: "250g", price: 499, stock: 25 },
      { label: "500g", price: 909, stock: 15 },
    ],
    soldCount: 580,
  },
  {
    name: "Assam Gold CTC Breakfast",
    description:
      "Full-bodied Jorhat second-flush Assam black tea with rich amber liquor, honeyed malt, and a brisk everyday finish.",
    imageId: "tea-black-assam",
    category: "tea",
    teaType: "Black",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Bold", "Malty"],
    tastingNotes: ["Rich Malt", "Honey", "Brisk Finish"],
    quickFacts: {
      origin: "Jorhat, Assam",
      altitude: "150 m",
      brewTemp: "95°C",
      steepTime: "3–4 min",
      caffeine: "High",
    },
    variants: [
      { label: "100g", price: 249, stock: 30 },
      { label: "250g", price: 539, stock: 18 },
    ],
    soldCount: 510,
  },
  {
    name: "Attikan Estate",
    description:
      "Our flagship medium roast from Chikmagalur with smooth milk cocoa, roasted almond, and caramel sweetness in every cup.",
    imageId: "coffee-medium-pouch",
    category: "coffee",
    roastLevel: "Medium",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Chocolatey", "Nutty"],
    tastingNotes: ["Milk Cocoa", "Roasted Almond", "Caramel"],
    quickFacts: {
      origin: "Chikmagalur, Karnataka",
      altitude: "1,200 m",
      brewTemp: "92°C",
      steepTime: "4 min",
      caffeine: "High",
    },
    variants: [
      { label: "250g", price: 499, stock: 28 },
      { label: "500g", price: 909, stock: 16 },
    ],
    soldCount: 540,
  },
  {
    name: "Kadak Masala Chai",
    description:
      "Strong Assam black tea hand-blended with crushed ginger, green cardamom, cinnamon, and clove for a fragrant daily cup.",
    imageId: "tea-masala-cup",
    category: "tea",
    teaType: "Masala Chai",
    drinkingPreference: ["With Milk"],
    flavourProfile: ["Spiced", "Bold"],
    tastingNotes: ["Crushed Ginger", "Green Cardamom", "Clove"],
    quickFacts: {
      origin: "Assam",
      altitude: "150 m",
      brewTemp: "100°C",
      steepTime: "4 min",
      caffeine: "Medium",
    },
    variants: [
      { label: "100g", price: 249, stock: 32 },
      { label: "250g", price: 539, stock: 20 },
    ],
    soldCount: 620,
  },
  {
    name: "Kadak South Filter Blend",
    description:
      "Chicory-free dark roast from Coorg and Chikmagalur built for a thick South Indian steel-filter decoction with dark caramel and toasted nut.",
    imageId: "coffee-dark-filter",
    category: "coffee",
    roastLevel: "Dark",
    drinkingPreference: ["With Milk"],
    flavourProfile: ["Bold", "Nutty"],
    tastingNotes: ["Chicory-Free Bold", "Dark Caramel", "Toasted Nut"],
    quickFacts: {
      origin: "Coorg & Chikmagalur",
      altitude: "1,100 m",
      brewTemp: "94°C",
      steepTime: "4 min",
      caffeine: "High",
    },
    variants: [
      { label: "250g", price: 349, stock: 30 },
      { label: "500g", price: 639, stock: 18 },
    ],
    soldCount: 610,
  },
];

const products = RAW_PRODUCTS.map(({ imageId, ...item }) => ({
  ...item,
  slug: slugify(item.name),
  images: imageFor(imageId),
}));

export default products;
