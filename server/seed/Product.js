const products = [
  {
    name: "Attikan Estate",
    slug: "attikan-estate",
    description: "Smooth medium roast from the hills of Karnataka.",
    category: "coffee",
    roastLevel: "Medium",
    drinkingPreference: ["With Milk", "Without Milk"],
    flavourProfile: ["Chocolatey", "Nutty"],
    tastingNotes: ["Cocoa", "Roasted Almond", "Caramel"],
    quickFacts: { origin: "Chikmagalur, Karnataka", altitude: "1,200m", brewTemp: "92°C", steepTime: "4 min", caffeine: "High" },
    variants: [
      { label: "250g", price: 499, stock: 20 },
      { label: "500g", price: 899, stock: 10 },
    ],
  },
  {
    name: "Kadak Masala Chai",
    slug: "kadak-masala-chai",
    description: "Strong CTC chai with ginger, cardamom and clove.",
    category: "tea",
    teaType: "Masala Chai",
    drinkingPreference: ["With Milk"],
    flavourProfile: ["Spiced", "Bold"],
    tastingNotes: ["Ginger", "Cardamom", "Clove"],
    quickFacts: { origin: "Assam", brewTemp: "100°C", steepTime: "3-4 min", caffeine: "Medium" },
    variants: [
      { label: "100g", price: 249, stock: 30 },
      { label: "250g", price: 549, stock: 0 },
    ],
  },
  {
    // ❌ Deliberately broken: tea with a coffee-only flavour
    name: "Broken Green Tea",
    slug: "broken-green-tea",
    category: "tea",
    teaType: "Green",
    flavourProfile: ["Chocolatey"],
    variants: [{ label: "100g", price: 299, stock: 5 }],
  },
];

export default products;