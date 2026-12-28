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
];
