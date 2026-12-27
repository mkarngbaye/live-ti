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
];
