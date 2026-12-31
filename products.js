// Live's own product list. The app checks here before the free databases.
// To add one: copy a block, change the parts in quotes, and keep the comma at the end.
// Ingredients go in label order with ; between them. Put "Organic " in front of ones the label marks organic.
globalThis.PRODUCTS = [
  {
    barcode: "764302106067",
    name: "Nubian Heritage African Black Soap Body Lotion",
    category: "Body care",
    organic: false, // true only if the whole product has an organic seal
    ingredients: "Water; Organic Butyrospermum Parkii (Shea) Butter; Caprylic/Capric Triglyceride; Glyceryl Stearate; Glycerin (Vegetable); Cocos Nucifera (Coconut) Oil; Theobroma Cacao (Cocoa) Seed Butter; Olea Europaea (Olive) Fruit Oil; Cetyl Alcohol; Glyceryl Stearate Citrate; Cetearyl Alcohol; Mangifera Indica (Mango) Seed Butter; Glyceryl Caprylate; Fragrance; Stearyl Alcohol; Simmondsia Chinensis (Jojoba) Seed Oil; Calendula Officinalis (Calendula) Flower Extract; Avena Sativa (Oat) Kernel Extract; Tocopherol; Elaeis Guineensis (Palm) Kernel Oil; Theobroma Cacao (Cocoa Pod) Potash; Aloe Barbadensis Leaf Juice; Allantoin; Panthenol; Glycine Soja (Soybean) Oil; Glyceryl Undecylenate"
  },
  {
    barcode: "817335042120",
    name: "VerMints Organic Peppermint Breath Mints",
    category: "Food",
    organic: true,
    facts: { sugar: 2 }, // grams per serving (2 mints)
    from: "Kroger's product page",
    link: "https://www.kroger.com/p/vermints-organic-breath-mints-peppermint/0081733504212",
    ingredients: "Organic Crystallized Cane Sugar; Organic Tapioca Syrup; Natural Flavoring; Organic Maple Syrup; Organic Ground Peppermint Leaves; Agar; Gum Tragacanth"
  },
  {
    barcode: "817335042175",
    name: "VerMints Organic Cinnamon Breath Mints",
    category: "Food",
    organic: true,
    facts: { sugar: 2 }, // grams per serving (2 mints)
    from: "Amazon's product page",
    link: "https://www.amazon.com/VerMints-Cinnamint-Breathmints-1-41-oz/dp/B00XMZZLE0",
    ingredients: "Organic Crystallized Cane Sugar; Organic Tapioca Syrup; Natural Cinnamon Oil; Organic Peppermint Leaves; Organic Maple Syrup; Agar; Gum Tragacanth"
  },
  {
    barcode: "850021228941",
    name: "Blue Stripes Superfruit Gummies, Pineapple + Cacao Fruit",
    category: "Food",
    organic: false,
    // serv is the serving size in grams. The rest is per serving: grams, except sodium, iron, potassium, magnesium and vitc in mg, folate in mcg
    facts: { serv: 29, sugar: 0, total: 19, sodium: 0, fat: 0, satfat: 0, trans: 0, chol: 0, protein: 1, carbs: 22, fiber: 1, calories: 90, iron: 0.8, potassium: 284, magnesium: 25, vitc: 25, folate: 14 },
    ingredients: "Pineapple; Cacao Fruit"
  },
  {
    barcode: "856069005643",
    name: "Simple Mills Honey Cinnamon Sweet Thins",
    category: "Food",
    organic: false,
    facts: { serv: 30, sugar: 7, total: 7, sodium: 100, fat: 6, satfat: 3.5, trans: 0, chol: 0, protein: 2, fiber: 1, calories: 140, iron: 0.8, potassium: 90, calcium: 30 },
    from: "Whole Foods' product page",
    link: "https://www.wholefoodsmarket.com/grocery/product/simple-mills-honey-cinnamon-sweet-thins-b08qyb28zw",
    ingredients: "Watermelon Seed Flour; Cashew Flour; Sunflower Seed Flour; Flax; Tapioca Starch; Arrowroot; Coconut Sugar; Organic Coconut Oil; Honey; Honey Extract; Organic Cinnamon; Baking Soda; Rosemary Extract; Sea Salt; Cream of Tartar; Vanilla"
  },
  {
    barcode: "728060104079",
    name: "Celtic Sea Salt Light Grey",
    category: "Food",
    organic: false, // salt can't be certified organic
    facts: { serv: 1, calories: 0, fat: 0, sodium: 310, carbs: 0, protein: 0, sugar: 0, total: 0 }, // 1/4 teaspoon
    from: "Photos of the bag, December 2026",
    ingredients: "Sea Salt"
  },
  {
    barcode: "077208000330",
    name: "The Mountain Valley Spring Water",
    category: "Food",
    organic: false, // water can't be certified organic
    facts: { ml: 355, calories: 0, fat: 0, sodium: 0, carbs: 0, protein: 0, sugar: 0, total: 0 }, // 12 oz
    from: "Photos of the bottle, December 2026",
    ingredients: "Spring Water"
  },
  // Body care and cosmetics that pass the clean rule. sold: which stores list it, with the page. chk: the day we looked.
  {"barcode": "018787772027", "name": "Dr. Bronner's Baby Unscented Pure-Castile Liquid Soap", "category": "Body care", "types": ["body wash", "hand soap", "face wash"], "organic": false, "ingredients": "Water; Organic Coconut Oil; Potassium Hydroxide; Organic Palm Kernel Oil; Organic Olive Oil; Organic Hemp Seed Oil; Organic Jojoba Oil; Citric Acid; Tocopherol", "sold": {"Target": "https://www.target.com/p/-/A-91492133", "Walmart": "https://www.walmart.com/ip/Dr-Bronner-s-Magic-Soap-Castile-Liquid-Baby-Unscented-16-oz-18-in-1-Uses-Adults-Teens-Children/28654159", "Whole Foods": "https://www.wholefoodsmarket.com/grocery/product/unscented-b00hssqlau"}, "chk": "2026-12-30", "from": "Target's product page", "link": "https://www.target.com/p/-/A-91492133"},
  {"barcode": "634084470987", "name": "Badger Unscented Mineral Sunscreen Lip Balm SPF 15", "category": "Body care", "types": ["lip balm"], "organic": false, "ingredients": "Zinc Oxide; Organic Olive Oil; Organic Beeswax; Organic Cocoa Butter; Organic Shea Butter; Tocopherol", "sold": {"Walmart": "https://www.walmart.com/ip/885128524", "Whole Foods": "https://www.wholefoodsmarket.com/grocery/product/badger-lip-balm-spf-15-015-oz-b07mx62rq2"}, "chk": "2026-12-30", "from": "Walmart's product page", "link": "https://www.walmart.com/ip/885128524"},
  {"barcode": "", "name": "Badger Daily Mineral Sunscreen SPF 30, Unscented", "category": "Body care", "types": ["sunscreen"], "organic": false, "ingredients": "Zinc Oxide; Organic Coconut Oil; Sunflower Wax; Tocopherol", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/grocery/product/B0CHN98M7M"}, "chk": "2026-12-30", "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/grocery/product/B0CHN98M7M"},
  {"barcode": "", "name": "365 Fragrance Free Shampoo", "category": "Body care", "types": ["shampoo"], "organic": false, "ingredients": "Water; Cocamidopropyl Hydroxysultaine; Sodium Methyl 2-sulfolaurate; Decyl Glucoside; Disodium 2-sulfolaurate; Glycerin; Polyquaternium-10; Sodium Benzoate; Potassium Sorbate; Citric Acid; Sodium Chloride; Tetrasodium Glutamate Diacetate; Aloe Barbadensis Leaf Extract", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/grocery/product/365-by-whole-foods-market-unscented-shampoo-32-fz-b0bm5cn59f"}, "chk": "2026-12-30", "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/grocery/product/365-by-whole-foods-market-unscented-shampoo-32-fz-b0bm5cn59f"},
  {"barcode": "", "name": "365 Fragrance Free Conditioner", "category": "Body care", "types": ["hair conditioner"], "organic": false, "ingredients": "Water; Cetearyl Alcohol; Glyceryl Stearate; Glycerin; Isoamyl Laurate; Cocos Nucifera (Coconut) Oil; Behentrimonium Chloride; Guar Hydroxypropyltrimonium Chloride; Sodium Benzoate; Potassium Sorbate; Tetrasodium Glutamate Diacetate", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/grocery/product/365-by-whole-foods-market-unscented-conditioner-32-fz-b0bm5bck4m"}, "chk": "2026-12-30", "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/grocery/product/365-by-whole-foods-market-unscented-conditioner-32-fz-b0bm5bck4m"},
  {"barcode": "", "name": "365 Fluoride Free Toothpaste", "category": "Body care", "types": ["toothpaste"], "organic": false, "ingredients": "Calcium Carbonate; Glycerin; Water; Xylitol; Hydrated Silica; Zinc Citrate; Sodium Bicarbonate; Carrageenan; Sodium Lauroyl Sarcosinate; Mentha Piperita (Peppermint) Oil", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/grocery/product/365-by-whole-foods-market-365-by-whole-foods-market-fluoride-free-travel-toothpaste-3-ounce-b0ck4gxx6r"}, "chk": "2026-12-30", "note": "No fluoride. Dentists recommend fluoride to prevent cavities, so ask yours first.", "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/grocery/product/365-by-whole-foods-market-365-by-whole-foods-market-fluoride-free-travel-toothpaste-3-ounce-b0ck4gxx6r"},
  {"barcode": "", "name": "Schmidt's Fragrance Free Deodorant", "category": "Body care", "types": ["deodorant"], "organic": false, "ingredients": "Maranta Arundinacea (Arrowroot) Powder; Sodium Bicarbonate; Cocos Nucifera (Coconut) Oil; Butyrospermum Parkii (Shea) Butter; Caprylic/Capric Triglyceride; Euphorbia Cerifera (Candelilla) Wax; Simmondsia Chinensis (Jojoba) Seed Oil; Tocopherol", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/product/schmidts-naturals-fragrance-free-natural-deodorant-325-oz-b07v438rzf"}, "note": "Has baking soda, which can bother sensitive skin.", "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/product/schmidts-naturals-fragrance-free-natural-deodorant-325-oz-b07v438rzf"},
  {"barcode": "", "name": "Pretty Frank Unscented Deodorant", "category": "Body care", "types": ["deodorant"], "organic": false, "ingredients": "Shea (Butyrospermum Parkii) Butter; Sodium Bicarbonate; Organic Coconut (Cocos Nucifera) Oil; Organic Beeswax (Cera Alba); Organic Arrowroot (Manihot Esculenta) Powder; Tocopherol", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/product/pretty-frank-unscented-natural-deodorant-stick-27-oz-b089r92q82"}, "note": "Has baking soda, which can bother sensitive skin.", "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/product/pretty-frank-unscented-natural-deodorant-stick-27-oz-b089r92q82"},
  {"barcode": "", "name": "Inesscents Unscented Shea Butter", "category": "Body care", "types": ["body lotion", "hand cream"], "organic": false, "ingredients": "Butyrospermum Parkii (Shea) Butter; Organic Simmondsia Chinensis (Jojoba) Oil", "sold": {"Whole Foods": "https://www.wholefoodsmarket.com/product/inesscents-shea-butter-unscented-b007300bf4"}, "from": "Whole Foods' product page", "link": "https://www.wholefoodsmarket.com/product/inesscents-shea-butter-unscented-b007300bf4"},
  {"barcode": "", "name": "Good Molecules Squalane Oil", "category": "Body care", "types": ["face serum", "body oil"], "organic": false, "ingredients": "Squalane", "sold": {"Ulta": "https://www.ulta.com/p/squalane-oil-pimprod2024575?sku=2583063"}, "chk": "2026-12-30", "from": "Ulta's product page", "link": "https://www.ulta.com/p/squalane-oil-pimprod2024575?sku=2583063"},
  {"barcode": "", "name": "Indie Lee Squalane Facial Oil", "category": "Body care", "types": ["face serum", "body oil"], "organic": false, "ingredients": "Squalane", "sold": {"Ulta": "https://www.ulta.com/p/squalane-facial-oil-pimprod2014423"}, "chk": "2026-12-30", "from": "Ulta's product page", "link": "https://www.ulta.com/p/squalane-facial-oil-pimprod2014423"},
  {"barcode": "", "name": "The Ordinary 100% Plant-Derived Squalane", "category": "Body care", "types": ["face serum", "body oil"], "organic": false, "ingredients": "Squalane", "sold": {"Sephora": "https://www.sephora.com/product/100-plant-derived-squalane-P442830"}, "chk": "2026-12-30", "from": "Sephora's product page", "link": "https://www.sephora.com/product/100-plant-derived-squalane-P442830"},
  {"barcode": "", "name": "bareMinerals Original Loose Mineral Powder Foundation SPF 15", "category": "Cosmetics", "types": ["makeup"], "organic": false, "ingredients": "Titanium Dioxide; Zinc Oxide; Bismuth Oxychloride; Mica; Iron Oxides", "sold": {"Ulta": "https://www.ulta.com/p/original-loose-talc-free-mineral-powder-foundation-spf-15-VP11362?sku=2505431"}, "chk": "2026-12-30", "from": "Ulta's product page", "link": "https://www.ulta.com/p/original-loose-talc-free-mineral-powder-foundation-spf-15-VP11362?sku=2505431"},
  {"barcode": "", "name": "RMS Beauty Lip2Cheek Lip and Blush Color, Spell", "category": "Cosmetics", "types": ["lipstick", "makeup"], "organic": false, "ingredients": "Organic Cocos Nucifera (Coconut) Oil; Organic Cera Alba (Beeswax); Organic Ricinus Communis (Castor) Seed Oil; Organic Simmondsia Chinensis (Jojoba) Seed Oil; Organic Theobroma Cacao (Cocoa) Seed Butter; Organic Butyrospermum Parkii (Shea) Butter; Copernicia Cerifera (Carnauba) Wax; Organic Rosmarinus Officinalis (Rosemary) Leaf Extract; Tocopherol; Mauritia Flexuosa (Buriti) Fruit Oil; Centella Asiatica Leaf Extract; Organic Helianthus Annuus (Sunflower) Seed Oil; Titanium Dioxide; Iron Oxides; Red 7", "sold": {"Ulta": "https://www.ulta.com/p/lip2cheek-pimprod2048459?sku=2632304", "Credo Beauty": "https://credobeauty.com/products/rms-beauty-lip2cheek-beloved"}, "chk": "2026-12-30", "note": "Has one man-made dye, Red 7, going by the brand's own label. This is only the shade called Spell.", "from": "RMS Beauty's product page", "link": "https://www.ulta.com/p/lip2cheek-pimprod2048459?sku=2632304"},
  {"barcode": "", "name": "Honest Beauty Extreme Length Mascara and Lash Primer", "category": "Cosmetics", "types": ["makeup"], "organic": false, "ingredients": "Water; Beeswax (Cera Alba); Potassium Cetyl Phosphate; Glycerin; Glyceryl Stearate SE; Copernicia Cerifera (Carnauba) Wax; Castor Isostearate Beeswax Succinate; Acacia Senegal Gum; Cellulose; Glyceryl Behenate; Jojoba Esters; Tocopherol; Ethylhexylglycerin; Caprylyl Glycol; Cetyl Palmitate; Sorbitan Olivate; Sorbitan Palmitate; Xanthan Gum; Caprylic/Capric Glycerides; Sodium Benzoate; Cellulose Gum; Potassium Sorbate; Sodium Phytate; Phosphoric Acid; Iron Oxides; Zea Mays (Corn) Starch; Glyceryl Stearate", "sold": {"Target": "https://www.target.com/p/honest-beauty-extreme-length-2-in-1-mascara-and-lash-primer-with-jojoba-esters/-/A-87823826"}, "chk": "2026-12-30", "note": "One wax in it, made from castor oil and beeswax, hasn't been tested much.", "from": "Target's product page", "link": "https://www.target.com/p/honest-beauty-extreme-length-2-in-1-mascara-and-lash-primer-with-jojoba-esters/-/A-87823826"},
  {"barcode": "", "name": "RMS Beauty UnCoverup Concealer", "category": "Cosmetics", "types": ["makeup"], "organic": false, "ingredients": "Organic Cocos Nucifera (Coconut) Oil; Organic Ricinus Communis (Castor) Seed Oil; Organic Cera Alba (Beeswax); Organic Theobroma Cacao (Cocoa) Seed Butter; Organic Simmondsia Chinensis (Jojoba) Seed Oil; Tocopherol; Organic Rosmarinus Officinalis (Rosemary) Leaf Extract; Titanium Dioxide; Iron Oxides", "sold": {"Credo Beauty": "https://credobeauty.com/products/rms-beauty-uncoverup"}, "chk": "2026-12-30", "from": "Credo Beauty's product page", "link": "https://credobeauty.com/products/rms-beauty-uncoverup"},
];
