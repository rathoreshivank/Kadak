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

const uniqueImages = (ids) => [...new Set(ids.map((id) => IMG[id]).filter(Boolean))];

// Pick 2-3 distinct, visually appropriate Cloudinary photos per product
function pickCoffeeImages(roastLevel, index) {
  if (roastLevel === "Light") {
    const primaries = ["coffee-light-pouch", "coffee-ivory-pouch", "coffee-detail-pourover"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "coffee-detail-light", "coffee-detail-pourover"]);
  }
  if (roastLevel === "Medium") {
    const primaries = ["coffee-medium-pouch", "coffee-ivory-pouch", "coffee-detail-pourover"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "coffee-detail-light", "coffee-detail-espresso"]);
  }
  if (roastLevel === "Medium Dark") {
    const primaries = ["coffee-meddark-moka", "coffee-detail-espresso", "coffee-medium-pouch"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "coffee-detail-dark", "coffee-detail-espresso"]);
  }
  // Dark
  const primaries = ["coffee-dark-filter", "coffee-meddark-moka", "coffee-detail-dark"];
  const p = primaries[index % primaries.length];
  return uniqueImages([p, "coffee-detail-dark", "coffee-detail-espresso"]);
}

function pickTeaImages(teaType, index) {
  if (teaType === "Masala Chai") {
    const primaries = ["tea-masala-cup", "tea-masala-pouch", "tea-detail-spices"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "tea-detail-spices", "tea-masala-cup"]);
  }
  if (teaType === "Black") {
    const primaries = ["tea-black-assam", "tea-black-pouch-assam", "tea-black-pouch-darjeeling"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "tea-detail-blackleaves", "tea-black-assam"]);
  }
  if (teaType === "Green") {
    const primaries = ["tea-green-himalayan", "tea-green-ceylon"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "tea-detail-greenleaves", "tea-green-himalayan"]);
  }
  if (teaType === "Oolong") {
    const primaries = ["tea-oolong-white", "tea-black-pouch-darjeeling"];
    const p = primaries[index % primaries.length];
    return uniqueImages([p, "tea-detail-blackleaves", "tea-oolong-white"]);
  }
  if (teaType === "White") {
    return uniqueImages(["tea-oolong-white", "tea-detail-greenleaves"]);
  }
  // Herbal
  const primaries = [
    "tea-herbal-cup",
    "tea-herbal-immunity",
    "tea-herbal-linden",
    "tea-herbal-apple",
    "tea-herbal-mystic",
    "tea-herbal-respiratory",
  ];
  const p = primaries[index % primaries.length];
  const second = p === "tea-herbal-cup" ? "tea-detail-spices" : "tea-herbal-cup";
  return uniqueImages([p, second, "tea-detail-greenleaves"]);
}

// ==================== 60 INDIAN COFFEES (15 per roast level) ====================
const COFFEE_SPECS = [
  // Light Roast (15)
  ["Coorg Honey Sun-Dried", "Coorg, Karnataka", "1,150 m", ["Floral", "Nutty"], ["Wild Honey", "Jasmine", "Hazelnut"], 599, 310],
  ["Araku Valley Organic", "Araku Valley, Andhra Pradesh", "1,100 m", ["Floral"], ["Orange Blossom", "Apricot", "Cane Sugar"], 649, 275],
  ["Koraput Misty Valley", "Koraput, Odisha", "1,050 m", ["Floral", "Nutty"], ["Peach", "White Tea", "Almond"], 539, 190],
  ["Ratnagiri Estate Natural", "Chikmagalur, Karnataka", "1,380 m", ["Floral", "Chocolatey"], ["Ripe Berry", "Cocoa Nib", "Hibiscus"], 679, 240],
  ["Shevaroy Hills Washed", "Yercaud, Tamil Nadu", "1,420 m", ["Floral", "Nutty"], ["Bergamot", "Toasted Cashew", "Honey"], 569, 165],
  ["Kalledevarapura Pulp Sun-Dried", "Chikmagalur, Karnataka", "1,320 m", ["Floral", "Chocolatey"], ["Red Plum", "Milk Chocolate", "Raisin"], 619, 220],
  ["Salawara Estate Light", "Chikmagalur, Karnataka", "1,250 m", ["Floral"], ["Sweet Lime", "Chamomile", "Raw Cane"], 549, 140],
  ["Harley Estate Honey Lot", "Sakleshpur, Karnataka", "1,180 m", ["Floral", "Nutty"], ["Nectarine", "Roasted Almond", "Caramel"], 629, 185],
  ["Kodaikanal Cloud Forest", "Palani Hills, Tamil Nadu", "1,500 m", ["Floral"], ["Mandarin", "Lemongrass", "Honey"], 659, 155],
  ["Wayanad Silver Oak Light", "Wayanad, Kerala", "1,020 m", ["Nutty", "Floral"], ["Green Apple", "Pecan", "Jaggery"], 519, 130],
  ["Maredumilli Highland Lot", "Eastern Ghats, Andhra Pradesh", "1,080 m", ["Floral", "Nutty"], ["Tangerine", "Cashew", "Vanilla"], 579, 115],
  ["Gudalur Estate Peaberry", "Nilgiris, Tamil Nadu", "1,290 m", ["Floral", "Chocolatey"], ["Blood Orange", "Cocoa", "Brown Sugar"], 639, 205],
  ["Biligiri Morning Bloom", "BR Hills, Karnataka", "1,400 m", ["Floral"], ["Jasmine", "Golden Raisin", "Pear"], 599, 175],
  ["Sikkim Temi Light Roast", "Temi, Sikkim", "1,460 m", ["Floral", "Nutty"], ["Apricot", "Hazelnut", "Wildflower"], 689, 95],
  ["Anamalai Mist Arabica", "Valparai, Tamil Nadu", "1,360 m", ["Floral", "Chocolatey"], ["Sweet Citrus", "Milk Cocoa", "Toffee"], 589, 145],

  // Medium Roast (15)
  ["Attikan Estate", "Chikmagalur, Karnataka", "1,200 m", ["Chocolatey", "Nutty"], ["Milk Cocoa", "Roasted Almond", "Caramel"], 499, 540],
  ["Biligiri Rangan Hills", "BR Hills, Karnataka", "1,350 m", ["Nutty", "Chocolatey"], ["Roasted Hazelnut", "Butterscotch", "Cocoa"], 569, 320],
  ["Chikmagalur Heritage Medium", "Chikmagalur, Karnataka", "1,240 m", ["Chocolatey", "Nutty"], ["Dark Cocoa", "Peanut Brittle", "Jaggery"], 479, 290],
  ["Silver Oak Cafe Blend", "Coorg & Chikmagalur", "1,220 m", ["Chocolatey", "Nutty"], ["Praline", "Toasted Almond", "Sweet Cream"], 489, 360],
  ["Riverdale Estate N72", "Shevaroy Hills, Tamil Nadu", "1,380 m", ["Chocolatey", "Floral"], ["Fig", "Cocoa Powder", "Brown Spice"], 619, 210],
  ["Kerehaklu Estate Medium", "Chikmagalur, Karnataka", "1,300 m", ["Nutty", "Chocolatey"], ["Macadamia", "Caramel", "Baked Apple"], 559, 195],
  ["Thogarihunkal Estate", "Chikmagalur, Karnataka", "1,260 m", ["Chocolatey", "Nutty"], ["Fudge", "Roasted Walnut", "Toffee"], 529, 230],
  ["Balmaadi Wild Forest", "Nilgiris, Tamil Nadu", "1,450 m", ["Floral", "Nutty"], ["Nutmeg", "Sweet Almond", "Honey"], 639, 170],
  ["Bettadamalali Classic", "Chikmagalur, Karnataka", "1,280 m", ["Chocolatey", "Nutty"], ["Cocoa", "Pecan", "Demerara Sugar"], 519, 160],
  ["Chikmagalur Decaf Nightcap", "Chikmagalur, Karnataka", "1,200 m", ["Chocolatey", "Nutty"], ["Malt", "Almond", "Soft Cocoa"], 629, 150],
  ["Pollibetta Shade Arabica", "Kodagu, Karnataka", "1,080 m", ["Nutty", "Chocolatey"], ["Cashew Butter", "Milk Chocolate", "Date"], 499, 180],
  ["Mudigere Valley Reserve", "Mudigere, Karnataka", "1,190 m", ["Chocolatey", "Nutty"], ["Nougat", "Hazelnut", "Brown Sugar"], 539, 145],
  ["Kalpetta Monsoon Medium", "Wayanad, Kerala", "1,050 m", ["Nutty", "Bold"], ["Toasted Grain", "Walnut", "Molasses"], 489, 135],
  ["Coonoor Ridge Medium", "Nilgiris, Tamil Nadu", "1,480 m", ["Chocolatey", "Floral"], ["Sweet Orange", "Cocoa", "Caramel"], 579, 125],
  ["Somwarpet Morning Cup", "Coorg, Karnataka", "1,120 m", ["Nutty", "Chocolatey"], ["Toasted Almond", "Honey", "Cocoa"], 469, 215],

  // Medium Dark Roast (15)
  ["Malabar Monsooned Reserve", "Chikmagalur, Karnataka", "1,200 m", ["Chocolatey", "Nutty"], ["Dark Cocoa", "Toasted Hazelnut", "Clove"], 499, 580],
  ["Baba Budangiri Reserve", "Chikmagalur, Karnataka", "1,350 m", ["Chocolatey", "Bold"], ["Dark Chocolate", "Walnut", "Molasses"], 549, 430],
  ["Vienna Velvet Roast", "Coorg & Chikmagalur", "1,250 m", ["Chocolatey", "Bold"], ["Bittersweet Cocoa", "Burnt Caramel", "Oak"], 499, 340],
  ["Dhak House Blend", "Chikmagalur, Karnataka", "1,220 m", ["Bold", "Chocolatey"], ["Dark Fudge", "Roasted Chestnut", "Spice"], 469, 315],
  ["Coorg Estate Peaberry Dark", "Virajpet, Karnataka", "1,100 m", ["Bold", "Nutty"], ["Espresso Crema", "Almond Skin", "Jaggery"], 529, 245],
  ["Koppa Highland Espresso", "Koppa, Karnataka", "1,160 m", ["Chocolatey", "Bold"], ["70% Dark Chocolate", "Toasted Nut", "Clove"], 519, 205],
  ["Kushalnagar Roaster Cut", "Kodagu, Karnataka", "1,090 m", ["Bold", "Chocolatey"], ["Cocoa Nib", "Caramelized Sugar", "Walnut"], 489, 190],
  ["Sirumalai Shade Reserve", "Dindigul, Tamil Nadu", "1,300 m", ["Chocolatey", "Nutty"], ["Dark Toffee", "Roasted Pecan", "Cardamom"], 559, 165],
  ["Sakleshpur Ember Roast", "Sakleshpur, Karnataka", "1,150 m", ["Bold", "Chocolatey"], ["Smoked Cocoa", "Treacle", "Hazelnut"], 509, 175],
  ["Wayanad Espresso Crema", "Mananthavady, Kerala", "1,000 m", ["Bold", "Nutty"], ["Bittersweet Chocolate", "Roasted Peanut", "Malt"], 479, 155],
  ["Kotagiri Velvet Blend", "Nilgiris, Tamil Nadu", "1,520 m", ["Chocolatey", "Bold"], ["Dark Truffle", "Black Cherry", "Cocoa"], 589, 140],
  ["Seethargundu Estate Lot", "Nelliyampathy, Kerala", "1,270 m", ["Bold", "Nutty"], ["Roasted Chestnut", "Dark Caramel", "Spice"], 549, 120],
  ["Balur Estate Reserve", "Chikmagalur, Karnataka", "1,340 m", ["Chocolatey", "Bold"], ["Cacao", "Brown Butter", "Black Pepper"], 569, 160],
  ["Palani Foothills Roast", "Palani Hills, Tamil Nadu", "1,380 m", ["Chocolatey", "Nutty"], ["Mocha", "Almond", "Toasted Oak"], 539, 130],
  ["Balehonnur House Espresso", "Chikmagalur, Karnataka", "1,180 m", ["Bold", "Chocolatey"], ["Dark Cocoa", "Molasses", "Hazelnut"], 479, 225],

  // Dark Roast (15)
  ["Kadak South Filter Blend", "Coorg & Chikmagalur", "1,100 m", ["Bold", "Nutty"], ["Chicory-Free Bold", "Dark Caramel", "Toasted Nut"], 349, 610],
  ["Monsoon Malabar AA", "Malabar Coast, Kerala", "900 m", ["Bold", "Chocolatey"], ["Baker's Chocolate", "Toasted Oak", "Warm Spice"], 499, 495],
  ["Dakshina Bold Moka", "Hassan, Karnataka", "1,140 m", ["Bold", "Chocolatey"], ["Dark Roast Cocoa", "Smoked Almond", "Molasses"], 469, 310],
  ["Midnight French Roast", "Kodagu, Karnataka", "1,120 m", ["Bold"], ["Bittersweet Espresso", "Charred Caramel", "Cacao"], 429, 345],
  ["Nilgiri Peak Espresso", "Nilgiris, Tamil Nadu", "1,500 m", ["Bold", "Chocolatey"], ["85% Dark Chocolate", "Clove", "Toasted Hazelnut"], 479, 260],
  ["Mysore Nuggets Extra Bold", "Chikmagalur, Karnataka", "1,250 m", ["Bold", "Chocolatey"], ["Rich Cocoa", "Black Treacle", "Warm Spice"], 549, 285],
  ["Mylapore Morning Filter", "Coorg, Karnataka", "1,080 m", ["Bold", "Nutty"], ["Deep Caramel", "Roasted Walnut", "Thick Crema"], 369, 390],
  ["Madras Brass Decoction", "Chikmagalur & Coorg", "1,120 m", ["Bold", "Chocolatey"], ["Jaggery", "Dark Cocoa", "Toasted Nut"], 379, 330],
  ["Kumbakonam Strong Roast", "Yercaud & Coorg", "1,150 m", ["Bold", "Nutty"], ["Molasses", "Roasted Chicory-Style Body", "Cocoa"], 359, 270],
  ["Coorg Robusta Royale", "Kodagu, Karnataka", "950 m", ["Bold"], ["Heavy Crema", "Dark Cocoa", "Toasted Grain"], 399, 215],
  ["Wayanad Bold Robusta", "Wayanad, Kerala", "920 m", ["Bold", "Nutty"], ["Dark Chocolate", "Earth", "Roasted Peanut"], 389, 185],
  ["Italian Barista Dark", "Chikmagalur, Karnataka", "1,220 m", ["Bold", "Chocolatey"], ["Espresso", "Bitter Chocolate", "Smoky Oak"], 459, 235],
  ["Malnad Intense Roast", "Mudigere, Karnataka", "1,170 m", ["Bold", "Chocolatey"], ["Cacao Nib", "Burnt Sugar", "Clove"], 449, 165],
  ["Hassan Heavy Decoction", "Hassan, Karnataka", "1,080 m", ["Bold"], ["Thick Syrupy Body", "Dark Cocoa", "Walnut"], 419, 150],
  ["Ghat Charcoal Reserve", "Western Ghats, Karnataka", "1,200 m", ["Bold", "Chocolatey"], ["Smoky Espresso", "Dark Chocolate", "Molasses"], 489, 125],
];

// ==================== 60 INDIAN TEAS & CHAIS ====================
const TEA_SPECS = [
  // Masala Chai (12)
  ["Kadak Masala Chai", "Assam", "Masala Chai", ["Spiced", "Bold"], ["With Milk"], ["Crushed Ginger", "Green Cardamom", "Clove"], 249, 620],
  ["Bombay Cutting Chai", "Assam", "Masala Chai", ["Bold", "Spiced"], ["With Milk"], ["Strong CTC Malt", "Ginger", "Black Pepper"], 229, 550],
  ["Adrak Elaichi Everyday Chai", "Assam & Idukki", "Masala Chai", ["Spiced", "Malty"], ["With Milk"], ["Fresh Ginger", "Cardamom", "Assam Malt"], 239, 460],
  ["Royal Rose Elaichi Chai", "Assam & Kannauj", "Masala Chai", ["Spiced", "Floral"], ["With Milk"], ["Damask Rose", "Cardamom", "Sweet Malt"], 299, 310],
  ["Old Delhi Tapri Chai", "Upper Assam", "Masala Chai", ["Bold", "Spiced"], ["With Milk"], ["Cinnamon", "Clove", "Brisk Assam"], 249, 340],
  ["Jaipur Kesar Masala Chai", "Assam & Kashmir", "Masala Chai", ["Spiced", "Floral"], ["With Milk"], ["Saffron", "Green Cardamom", "Nutmeg"], 379, 260],
  ["Kolkata Kulhad Chai", "Assam & Dooars", "Masala Chai", ["Malty", "Spiced"], ["With Milk"], ["Cardamom", "Ginger", "Earthy Malt"], 259, 290],
  ["Malabar Pepper Chai", "Wayanad & Assam", "Masala Chai", ["Spiced", "Bold"], ["With Milk"], ["Tellicherry Pepper", "Cinnamon", "Clove"], 279, 215],
  ["Pahadi Ginger Fennel Chai", "Kangra & Assam", "Masala Chai", ["Spiced", "Malty"], ["With Milk"], ["Dry Ginger", "Sweet Fennel", "Cardamom"], 269, 195],
  ["Banarasi Paan Masala Chai", "Assam", "Masala Chai", ["Spiced", "Floral"], ["With Milk"], ["Fennel", "Rose Petal", "Cardamom"], 309, 175],
  ["Jaggery Spiced Kadak Chai", "Jorhat, Assam", "Masala Chai", ["Malty", "Spiced"], ["With Milk"], ["Cinnamon Bark", "Star Anise", "Rich Malt"], 269, 225],
  ["Winter Nutmeg Clove Chai", "Upper Assam", "Masala Chai", ["Spiced", "Bold"], ["With Milk"], ["Nutmeg", "Clove", "Cinnamon"], 289, 185],

  // Black Tea (12)
  ["Assam Gold CTC Breakfast", "Jorhat, Assam", "Black", ["Bold", "Malty"], ["With Milk", "Without Milk"], ["Rich Malt", "Honey", "Brisk Finish"], 249, 510],
  ["Dooars Earl Grey Reserve", "Dooars, West Bengal", "Black", ["Floral", "Bold"], ["Without Milk", "With Milk"], ["Bergamot Peel", "Black Tea", "Citrus"], 349, 330],
  ["Upper Assam Second Flush", "Dibrugarh, Assam", "Black", ["Malty", "Bold"], ["With Milk", "Without Milk"], ["Golden Tips", "Caramel Malt", "Raisin"], 329, 375],
  ["Darjeeling First Flush Classic", "Kurseong, Darjeeling", "Black", ["Floral"], ["Without Milk"], ["Muscatel", "Spring Blossom", "Apricot"], 549, 295],
  ["Darjeeling Second Flush Muscatel", "Mirik, Darjeeling", "Black", ["Floral", "Malty"], ["Without Milk"], ["Ripe Muscat Grape", "Honey", "Stone Fruit"], 579, 265],
  ["Nilgiri Frost Black Tea", "Coonoor, Tamil Nadu", "Black", ["Floral", "Bold"], ["Without Milk"], ["Orchid", "Sweet Citrus", "Crisp Finish"], 389, 210],
  ["Munnar Highland Orthodox", "Munnar, Kerala", "Black", ["Malty", "Bold"], ["Without Milk", "With Milk"], ["Toasted Malt", "Dry Apricot", "Cocoa"], 339, 230],
  ["Tinsukia Whole-Leaf Assam", "Tinsukia, Assam", "Black", ["Malty", "Bold"], ["With Milk", "Without Milk"], ["Molasses", "Date", "Full Body"], 359, 245],
  ["Sikkim Temi Orthodox Black", "Temi, Sikkim", "Black", ["Floral", "Malty"], ["Without Milk"], ["Wildflower", "Sweet Wood", "Peach"], 449, 175],
  ["Kalimpong Roasted Black", "Kalimpong, West Bengal", "Black", ["Malty", "Bold"], ["Without Milk", "With Milk"], ["Toasted Hazelnut", "Caramel", "Amber Liquor"], 399, 190],
  ["Kangra Valley Black Reserve", "Palampur, Himachal Pradesh", "Black", ["Floral", "Malty"], ["Without Milk"], ["Sweet Spice", "Apricot", "Crisp Finish"], 419, 155],
  ["Idukki Strong Morning CTC", "Idukki, Kerala", "Black", ["Bold", "Malty"], ["With Milk"], ["Brisk Body", "Malt", "Warm Tannin"], 219, 285],

  // Green Tea (12)
  ["Kashmiri Kahwa Saffron", "Kashmir & Kangra", "Green", ["Spiced", "Floral"], ["Without Milk"], ["Saffron Strand", "Cardamom", "Almond"], 499, 440],
  ["Kangra Himalayan Green", "Kangra Valley, Himachal", "Green", ["Floral"], ["Without Milk"], ["Sweet Grass", "Green Almond", "Crisp"], 329, 290],
  ["Darjeeling Spring Green Leaf", "Darjeeling, West Bengal", "Green", ["Floral"], ["Without Milk"], ["Fresh Bamboo", "Citrus Zest", "Clean Finish"], 369, 255],
  ["Nilgiri Mint Green Tea", "Ooty, Tamil Nadu", "Green", ["Floral", "Spiced"], ["Without Milk"], ["Garden Mint", "Lemongrass", "Sweet Leaf"], 319, 270],
  ["Assam Whole-Leaf Green", "Dibrugarh, Assam", "Green", ["Malty", "Floral"], ["Without Milk"], ["Toasted Chestnut", "Vegetal Sweet", "Smooth"], 299, 185],
  ["Jasmine Pearl Green Tea", "Darjeeling & Madurai", "Green", ["Floral"], ["Without Milk"], ["Night Jasmine", "Honeydew", "Silky"], 449, 240],
  ["Lemon Ginger Green Infusion", "Kangra & Kerala", "Green", ["Spiced", "Floral"], ["Without Milk"], ["Lemon Peel", "Zesty Ginger", "Crisp Green"], 339, 215],
  ["Himalayan Tulsi Green", "Uttarakhand & Kangra", "Green", ["Spiced", "Floral"], ["Without Milk"], ["Holy Basil", "Fresh Leaf", "Gentle Spice"], 319, 260],
  ["Munnar Dewdrop Green", "Munnar, Kerala", "Green", ["Floral"], ["Without Milk"], ["Spring Meadow", "Sweet Pea", "Light"], 349, 150],
  ["Meghalaya Cloud Green", "East Khasi Hills, Meghalaya", "Green", ["Floral", "Malty"], ["Without Milk"], ["Wild Orchid", "Steamed Greens", "Clean"], 389, 130],
  ["Cinnamon Cardamom Green", "Kangra & Idukki", "Green", ["Spiced"], ["Without Milk"], ["Sweet Cinnamon", "Cardamom", "Fresh Leaf"], 349, 170],
  ["Arunachal Mist Green", "Siang, Arunachal Pradesh", "Green", ["Floral"], ["Without Milk"], ["White Peach", "Fresh Dew", "Mineral"], 409, 140],

  // Oolong Tea (8)
  ["Arunachal Roasted Oolong", "Siang, Arunachal Pradesh", "Oolong", ["Malty", "Floral"], ["Without Milk"], ["Roasted Peach", "Honey", "Toasted Grain"], 589, 210],
  ["Darjeeling Autumnal Oolong", "Kurseong, Darjeeling", "Oolong", ["Floral", "Malty"], ["Without Milk"], ["Ripe Apricot", "Orchid", "Caramel"], 619, 185],
  ["Nilgiri Bamboo Oolong", "Coonoor, Tamil Nadu", "Oolong", ["Floral"], ["Without Milk"], ["Sweet Bamboo", "Nectarine", "Butter"], 549, 165],
  ["Kangra Amber Oolong", "Palampur, Himachal Pradesh", "Oolong", ["Malty", "Floral"], ["Without Milk"], ["Baked Pear", "Wild Honey", "Nut"], 569, 145],
  ["Sikkim Highland Oolong", "Temi, Sikkim", "Oolong", ["Floral", "Malty"], ["Without Milk"], ["Magnolia", "Stone Fruit", "Silky"], 629, 135],
  ["Assam Honey-Tipped Oolong", "Upper Assam", "Oolong", ["Malty", "Bold"], ["Without Milk"], ["Dark Honey", "Toasted Almond", "Malt"], 529, 150],
  ["Mirik Rolled Jade Oolong", "Mirik, Darjeeling", "Oolong", ["Floral"], ["Without Milk"], ["Gardenia", "Sweet Cream", "Crisp"], 649, 125],
  ["Munnar Mist Oolong", "Munnar, Kerala", "Oolong", ["Floral", "Malty"], ["Without Milk"], ["Dried Fig", "Wildflower", "Warm"], 539, 115],

  // White Tea (6)
  ["Darjeeling Silver Needle", "Darjeeling, West Bengal", "White", ["Floral"], ["Without Milk"], ["White Melon", "Honeysuckle", "Delicate"], 799, 230],
  ["Nilgiri Silver Tips", "Kotagiri, Tamil Nadu", "White", ["Floral"], ["Without Milk"], ["White Peach", "Dewy Petal", "Sweet"], 749, 175],
  ["Kangra White Peony", "Kangra Valley, Himachal", "White", ["Floral"], ["Without Milk"], ["Pear Blossom", "Hay", "Silky"], 689, 150],
  ["Assam Golden Needle White", "Dibrugarh, Assam", "White", ["Floral", "Malty"], ["Without Milk"], ["Acacia Honey", "Apricot", "Soft Malt"], 729, 140],
  ["Sikkim Snow Bud White", "Temi, Sikkim", "White", ["Floral"], ["Without Milk"], ["Spring Mist", "White Grape", "Clean"], 769, 120],
  ["Arunachal Wild Silver Tip", "Siang, Arunachal Pradesh", "White", ["Floral"], ["Without Milk"], ["Orchid", "Sweet Bamboo", "Light"], 789, 110],

  // Herbal Infusions (10)
  ["Tulsi Ginger Immunity", "Uttarakhand", "Herbal", ["Spiced", "Floral"], ["Without Milk"], ["Rama Tulsi", "Dry Ginger", "Peppercorn"], 279, 365],
  ["Turmeric Ashwagandha Golden", "Jaintia Hills, Meghalaya", "Herbal", ["Spiced"], ["Without Milk", "With Milk"], ["Lakadong Turmeric", "Ashwagandha", "Cinnamon"], 339, 320],
  ["Himalayan Chamomile Calm", "Himachal Pradesh", "Herbal", ["Floral"], ["Without Milk"], ["Whole Chamomile", "Apple", "Honey"], 349, 295],
  ["Spiced Apple Ginger Tisane", "Shimla & Kerala", "Herbal", ["Spiced", "Floral"], ["Without Milk"], ["Dried Apple", "Ginger", "Cinnamon"], 369, 240],
  ["Linden Blossom Night Tea", "Kashmir Valley", "Herbal", ["Floral"], ["Without Milk"], ["Linden Flower", "Sweet Lime", "Soft Herb"], 399, 195],
  ["Hibiscus Rosehip Cooler", "Coorg & Nilgiris", "Herbal", ["Floral", "Spiced"], ["Without Milk"], ["Tart Hibiscus", "Rosehip", "Orange Peel"], 319, 225],
  ["Lemongrass Mint Refresher", "Wayanad, Kerala", "Herbal", ["Floral"], ["Without Milk"], ["Fresh Lemongrass", "Spearmint", "Citrus"], 289, 260],
  ["Mulethi Fennel Digestif", "Rajasthan & Gujarat", "Herbal", ["Spiced"], ["Without Milk"], ["Licorice Root", "Roasted Fennel", "Cardamom"], 299, 205],
  ["Forest Eucalyptus Breathe", "Nilgiris, Tamil Nadu", "Herbal", ["Spiced", "Floral"], ["Without Milk"], ["Eucalyptus", "Peppermint", "Thyme"], 359, 180],
  ["Cinnamon Clove Evening Spice", "Idukki, Kerala", "Herbal", ["Spiced"], ["Without Milk"], ["Ceylon Cinnamon", "Clove", "Star Anise"], 309, 165],
];

const COFFEE_BREWS = {
  Light: { temp: "90°C", steep: "3 min", pref: ["Without Milk"], caffeine: "Medium" },
  Medium: { temp: "92°C", steep: "4 min", pref: ["With Milk", "Without Milk"], caffeine: "High" },
  "Medium Dark": { temp: "93°C", steep: "4 min", pref: ["With Milk", "Without Milk"], caffeine: "High" },
  Dark: { temp: "94°C", steep: "4 min", pref: ["With Milk", "Without Milk"], caffeine: "High" },
};

const TEA_BREWS = {
  "Masala Chai": { temp: "100°C", steep: "4 min", caffeine: "Medium", altitude: "150 m" },
  Black: { temp: "95°C", steep: "3–4 min", caffeine: "High", altitude: "1,100 m" },
  Green: { temp: "80°C", steep: "2–3 min", caffeine: "Low", altitude: "1,400 m" },
  Oolong: { temp: "88°C", steep: "3 min", caffeine: "Medium", altitude: "1,500 m" },
  White: { temp: "78°C", steep: "3 min", caffeine: "Low", altitude: "1,650 m" },
  Herbal: { temp: "96°C", steep: "5 min", caffeine: "Low", altitude: "1,200 m" },
};

function coffeeRoastByIndex(i) {
  if (i < 15) return "Light";
  if (i < 30) return "Medium";
  if (i < 45) return "Medium Dark";
  return "Dark";
}

function buildStockPair(globalIdx) {
  // 6 completely sold-out products across the 120-item catalog
  if ([3, 27, 48, 74, 96, 108].includes(globalIdx)) return [0, 0];
  // 6 partially sold-out products (second pack out of stock)
  if ([10, 34, 52, 60, 82, 114].includes(globalIdx)) return [14, 0];
  // 8 low-stock products (triggers "Only X left" notice)
  if ([1, 18, 39, 55, 65, 79, 91, 104].includes(globalIdx)) return [3, 2];
  return [16 + (globalIdx % 18), 8 + (globalIdx % 10)];
}

const coffeeProducts = COFFEE_SPECS.map(
  ([name, origin, altitude, flavourProfile, tastingNotes, base250, soldCount], i) => {
    const roastLevel = coffeeRoastByIndex(i);
    const meta = COFFEE_BREWS[roastLevel];
    const [stockA, stockB] = buildStockPair(i);
    const price500 = Math.round((base250 * 1.82) / 10) * 10 - 1;
    const isDecaf = /decaf/i.test(name);

    return {
      name,
      slug: slugify(name),
      description: `${roastLevel} roast single-estate Indian coffee from ${origin}, highlighting ${tastingNotes.join(", ").toLowerCase()} with a clean, balanced finish.`,
      images: pickCoffeeImages(roastLevel, i),
      category: "coffee",
      roastLevel,
      drinkingPreference: meta.pref,
      flavourProfile,
      tastingNotes,
      quickFacts: {
        origin,
        altitude,
        brewTemp: meta.temp,
        steepTime: meta.steep,
        caffeine: isDecaf ? "Low" : meta.caffeine,
      },
      variants: [
        { label: "250g", price: base250, stock: stockA },
        { label: "500g", price: price500, stock: stockB },
      ],
      soldCount,
    };
  }
);

const teaProducts = TEA_SPECS.map(
  ([name, origin, teaType, flavourProfile, drinkingPreference, tastingNotes, baseSmall, soldCount], i) => {
    const meta = TEA_BREWS[teaType];
    const [stockA, stockB] = buildStockPair(60 + i);
    const isDelicate = teaType === "White" || teaType === "Oolong";
    const smallLabel = isDelicate ? "50g" : "100g";
    const largeLabel = isDelicate ? "100g" : "250g";
    const largePrice = Math.round((baseSmall * (isDelicate ? 1.85 : 2.15)) / 10) * 10 - 1;

    return {
      name,
      slug: slugify(name),
      description: `Small-lot ${teaType.toLowerCase()} sourced from ${origin}, offering ${tastingNotes.join(", ").toLowerCase()} in every freshly steeped cup.`,
      images: pickTeaImages(teaType, i),
      category: "tea",
      teaType,
      drinkingPreference,
      flavourProfile,
      tastingNotes,
      quickFacts: {
        origin,
        altitude: meta.altitude,
        brewTemp: meta.temp,
        steepTime: meta.steep,
        caffeine: meta.caffeine,
      },
      variants: [
        { label: smallLabel, price: baseSmall, stock: stockA },
        { label: largeLabel, price: largePrice, stock: stockB },
      ],
      soldCount,
    };
  }
);

const products = [...coffeeProducts, ...teaProducts];

export default products;
