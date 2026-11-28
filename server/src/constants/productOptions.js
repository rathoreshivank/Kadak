const CATEGORIES = ["coffee", "tea"];

const ROAST_LEVELS = ["Light", "Medium", "Medium Dark", "Dark"];

const TEA_TYPES = ["Black", "Green", "Oolong", "White", "Herbal", "Masala Chai"];

const DRINKING_PREFERENCES = ["With Milk", "Without Milk"];

// Which flavours each category is allowed to use
const SHARED_FLAVOURS = ["Floral", "Bold"];

const FLAVOURS_BY_CATEGORY = {
  coffee: ["Chocolatey", "Nutty", ...SHARED_FLAVOURS],
  tea: ["Spiced", "Malty", ...SHARED_FLAVOURS],
};

// Every flavour, used for the enum
// set here removes duplicates
const ALL_FLAVOURS = [...new Set([...FLAVOURS_BY_CATEGORY.coffee, ...FLAVOURS_BY_CATEGORY.tea])];

const CAFFEINE_LEVELS = ["Low", "Medium", "High"];

export {
  CATEGORIES,
  ROAST_LEVELS,
  TEA_TYPES,
  DRINKING_PREFERENCES,
  FLAVOURS_BY_CATEGORY,
  ALL_FLAVOURS,
  CAFFEINE_LEVELS,
};