// Ingredient rulebook and scoring. Same ingredients in, same score out.
// Live covers food, body care and cosmetics. The K, S and W lines (cleaning, supplements, clothing) are parked for later.
// Each line: tag|where|rating|safety points off|clean points off|evidence|names (;)|why
// where: * all, F food, C cosmetics, K cleaning, S supplements (falls back to F), W clothing (points are for a garment made only of it). evidence: S strong, L limited, H mostly hype.
{
const BOOK=`
water|*|Fine|0|0||water;aqua;purified water;carbonated water;filtered water;deionized water;distilled water;ice;eau|Just water.
whole|F|Good|0|0|S|oats;whole grain oats;rolled oats;oat bran;brown rice;quinoa;whole wheat;whole wheat flour;whole grain wheat;sprouted wheat;sprouted barley;sprouted millet;sprouted lentils;sprouted soybeans;sprouted spelt;barley;millet;buckwheat;corn;whole corn;whole grain corn;popcorn;rice|Real grain, minimally processed.
whole|F|Good|0|0|S|almonds;peanuts;cashews;walnuts;pecans;pistachios;hazelnuts;chia seeds;flaxseed;flax seeds;hemp seeds;pumpkin seeds;sunflower seeds;sesame seeds;coconut;almond butter;peanut butter;roasted peanuts;dry roasted peanuts|Whole nuts or seeds.
whole|F|Good|0|0|S|apples;apple;bananas;banana;strawberries;blueberries;raspberries;cherries;dates;raisins;cranberries;mango;pineapple;cacao fruit;cacao pulp;cacao fruit pulp;cacaofruit;dragon fruit;guava;papaya;passion fruit;acai;pomegranate;kiwi;peaches;pears;grapes;plums;prunes;figs;apricots;watermelon;cantaloupe;oranges;lemon;lime;lemon juice;lime juice;lemon juice concentrate;tomatoes;tomato;tomato paste;tomato powder;tomato puree;tomato puree;carrots;carrot;onions;onion;garlic;potatoes;potato;sweet potatoes;spinach;kale;broccoli;peppers;bell peppers;jalapeno peppers;celery;cucumbers;cabbage;mushrooms;avocado;pumpkin;peas;green beans;beans;black beans;chickpeas;garbanzo beans;lentils;kidney beans;pinto beans;soybeans;edamame|Real fruit, vegetable or bean.
whole|F|Fine|0|0||milk;buttermilk;nonfat yogurt;yogurt;cultured pasteurized nonfat milk;cultured pasteurized organic nonfat milk;cultured pasteurized organic milk;ghee;sour cream;milk;skim milk;nonfat milk;whole milk;lowfat milk;pasteurized milk;cultured pasteurized milk;cultured milk;cultured pasteurized grade a nonfat milk;cream;butter;cheese;cheddar cheese;parmesan cheese;eggs;egg;egg whites;egg whites;chicken;chicken breast;beef;pork;turkey;salmon;tuna;shrimp;cocoa;cocoa powder;cacao;cocoa butter;chocolate liquor;unsweetened chocolate;coffee;tea;green tea;black tea;tofu|A real food.
culture|F|Good|0|0|S|live and active cultures;live active cultures;active cultures;cultures;l acidophilus;s thermophilus;l bulgaricus;bifidus;l casei;probiotic cultures;cheese cultures|Live cultures.
basic|F|Fine|0|0||peppermint leaves;ground peppermint leaves;mint;mint leaves;spearmint;peppermint oil;natural peppermint oil;oil of peppermint;spearmint oil;cinnamon oil;natural cinnamon oil;lemon oil;orange oil;spices;spice;herbs;black pepper;pepper;paprika;turmeric;cinnamon;ginger;cumin;oregano;basil;parsley;rosemary;thyme;chili pepper;chili powder;garlic powder;onion powder;mustard;mustard seed;vinegar;distilled vinegar;apple cider vinegar;yeast;baking soda;baking powder;sodium bicarbonate;vanilla;vanilla extract;enzymes;rennet;cream of tartar;fresh yeast|Everyday kitchen ingredient.
salt|F|Fine|0|0.2|S|salt;sea salt;himalayan salt;kosher salt|Salt. The sodium number on the label is what matters.
sugar|F|Fine|0|0.8|S|sugar;cane sugar;crystallized cane sugar;crystallized cane juice;turbinado sugar;raw sugar;date syrup;brown sugar syrup;cane syrup;organic cane sugar;brown sugar;invert sugar;evaporated cane juice;dextrose;glucose;fructose;honey;maple syrup;agave;agave nectar;agave syrup;molasses;brown rice syrup;tapioca syrup;coconut sugar;fruit juice concentrate;apple juice concentrate;malt syrup;barley malt;glucose syrup;sucrose;caramel;powdered sugar|Added sugar.
sugar|F|Watch|0|1.8|S|high fructose corn syrup;corn syrup;corn syrup solids;hfcs|Added sugar. It acts a lot like table sugar in the body, and it's a marker of heavy processing.
starch|F|Fine|0|0.6|L|maltodextrin;modified corn starch;modified food starch;modified tapioca starch;modified starch;tapioca dextrin;dextrin|Processed starch. Digests fast.
starch|F|Fine|0|0.2||corn starch;cornstarch;tapioca starch;potato starch;rice flour;corn flour;tapioca flour;arrowroot;masa;corn masa;semolina;durum wheat semolina|Plain starch or flour.
refined|F|Fine|0|0.8|S|enriched flour;wheat flour;bleached flour;enriched wheat flour;unbleached wheat flour;white flour;all purpose flour;bleached wheat flour;unbleached enriched wheat flour;flour|Refined flour, so most of the fiber is gone.
protein|F|Fine|0|0.4||whey;whey protein;whey protein concentrate;whey protein isolate;milk protein concentrate;milk protein isolate;pea protein;pea protein isolate;soy protein isolate;soy protein concentrate;soy protein;casein;sodium caseinate;vital wheat gluten;wheat gluten;collagen;collagen peptides;gelatin;nonfat dry milk|Processed protein, fine for most people.
seed oil|F|Fine|0|0.6|H|canola oil;soybean oil;sunflower oil;safflower oil;corn oil;vegetable oil;cottonseed oil;grapeseed oil;rapeseed oil;high oleic sunflower oil;expeller pressed canola oil|Seed oils get a bad rap online. Human studies mostly don't back that up, though it's a refined oil.
oil|F|Good|0|0|S|olive oil;extra virgin olive oil;avocado oil|One of the better oils you can use.
oil|F|Fine|0|0.6|S|palm oil;palm kernel oil;coconut oil;fractionated palm oil|High in saturated fat.
transfat|F|Avoid|6|5|S|partially hydrogenated oil;partially hydrogenated soybean oil;partially hydrogenated cottonseed oil;shortening|Trans fat, which raises heart disease risk. The FDA no longer allows it in food.
oil|F|Fine|0.3|1|L|hydrogenated oil;hydrogenated vegetable oil;hydrogenated soybean oil;fully hydrogenated oil;hydrogenated palm oil;hydrogenated palm kernel oil;interesterified soybean oil|Highly processed fat.
flavor|F|Fine|0|0.8|L|natural flavor;natural flavors;natural flavoring;natural flavorings;natural smoke flavor;yeast extract;autolyzed yeast extract;hydrolyzed soy protein;hydrolyzed corn protein|Flavoring that doesn't tell you exactly what's in it.
flavor|F|Watch|0.4|1.6|L|artificial flavor;artificial flavors;natural and artificial flavors;natural and artificial flavor;artificial flavoring;vanillin;flavor;flavors;flavoring|Lab-made flavoring, and the label doesn't say what's in it.
flavor|C|Watch|1.5|1.8|L|flavor;flavour;aroma;flavor aroma;natural flavor;artificial flavor;flavors|A mix the label doesn't break down. Can bother sensitive lips.
msg|F|Fine|0|0.6|H|monosodium glutamate;msg;disodium inosinate;disodium guanylate;disodium inosinate and guanylate|Flavor booster. The MSG scare hasn't held up well in controlled studies.
sweetener|F|Watch|1.2|2.6|L|aspartame|WHO's cancer agency calls it possibly carcinogenic on limited evidence. Regulators still say normal amounts are OK.
sweetener|F|Watch|0.8|2.4|L|sucralose;acesulfame potassium;acesulfame k;ace k;neotame;advantame|Artificial sweetener. Approved, but long-term gut and blood sugar effects are still being studied.
sweetener|*|Fine|0.1|0.8|H|saccharin;sodium saccharin|Artificial sweetener. The old cancer scare came from rats and was dropped for people.
sweetener|F|Watch|0.6|0.7|L|erythritol|Some studies link higher blood levels to clot risk. Not settled yet.
sweetener|*|Fine|0.1|0.5|S|xylitol;sorbitol;maltitol;mannitol;isomalt;lactitol|Sugar alcohol. Too much can upset your stomach, and xylitol is poisonous to dogs.
sweetener|F|Fine|0|0.2|L|stevia;stevia leaf extract;steviol glycosides;reb a;rebaudioside a;monk fruit;monk fruit extract;luo han guo;allulose|Low-calorie sweetener with a decent safety record so far.
dye|F|Avoid|2.5|2.5|S|red 3;fd&c red 3;erythrosine;fd&c red no 3;ci 45430|Caused tumors in rats. The FDA pulled its approval for food in 2025.
dye|F|Watch|0.8|1.8|L|red 40;yellow 5;yellow 6;blue 1;blue 2;green 3;red 40 lake;yellow 5 lake;yellow 6 lake;blue 1 lake;blue 2 lake;allura red;tartrazine;artificial color;artificial colors;artificial coloring;color added;citrus red 2|Synthetic dye, only there for looks. May affect behavior in some kids.
dye|C|Fine|0.3|1|L|blue 1;blue 1 lake;ci 42090;yellow 10;yellow 10 lake;ci 47005;yellow 5;yellow 5 lake;ci 19140;yellow 6;yellow 6 lake;ci 15985;red 40;red 40 lake;ci 16035;red 6;red 7;red 7 lake;red 6 lake;ci 15850;red 27;red 28;red 28 lake;red 27 lake;ci 45410;red 33;red 33 lake;ci 17200;red 30;red 30 lake;ci 73360;red 21;red 22;ci 45380;orange 5;green 5;green 6;violet 2;ext violet 2;ext d&c violet 2;red 4;ci 14700;red 34;ci 15880;black 2;ci 77266;blue 1 aluminum lake|Synthetic dye. Allowed in cosmetics, only there for color.
dye|K|Fine|0.2|1|L|colorant;colorants;dye;dyes;liquitint;blue 1;yellow 5;green dye;blue dye;ci 42090|Color only. Doesn't clean anything.
dye|F|Fine|0|0.2||annatto;annatto extract;beet juice;beet powder;turmeric extract;paprika extract;oleoresin paprika;beta carotene;fruit juice for color;vegetable juice for color;fruit and vegetable juice for color;spirulina extract;caramelized sugar;carmine;cochineal extract|Color from a natural source.
dye|F|Watch|0.6|1.6|L|caramel color;caramel colour|Some types carry small amounts of 4-MEI, which caused cancer in lab animals.
mineral|F|Watch|1.2|1.6|L|titanium dioxide|The EU banned it in food in 2022 because safety couldn't be confirmed. Still allowed in the US.
mineral|C|Fine|0.2|0.2|L|titanium dioxide;ci 77891;titanium dioxide nano|Mineral pigment and sunscreen. The cancer worry is about breathing in the powder.
mineral|C|Good|0|0|S|zinc oxide;ci 77947|Mineral that protects skin and blocks UV.
mineral|C|Fine|0|0.1||iron oxides;iron oxide;ci 77491;ci 77492;ci 77499;ci 77941;ci 77942;ci 77949;mica;ci 77019;ultramarines;ci 77007;manganese violet;ci 77742;synthetic fluorphlogopite;tin oxide;ci 77861;kaolin;bentonite;calcium carbonate;aluminum hydroxide;alumina;silica;hydrated silica;bismuth oxychloride;ci 77163;magnesium aluminum silicate;boron nitride;calcium sodium borosilicate|Mineral used for color or texture.
preservative|F|Avoid|4|2.5|S|sodium nitrite;sodium nitrate;potassium nitrite;potassium nitrate|Used in processed meat, which WHO's cancer agency lists as a known cause of colon cancer.
preservative|F|Watch|1.5|1.2|L|celery powder;cultured celery powder;celery juice powder;cultured celery juice|Often a natural source of nitrites, so it can act like regular curing salt in meat.
preservative|F|Fine|0.1|0.7|L|potassium sorbate;sodium benzoate;calcium propionate;sorbic acid;sodium propionate;benzoic acid;natamycin;nisin;calcium disodium edta;sodium diacetate;potassium benzoate;disodium edta|Keeps food from spoiling. Considered safe at food levels.
preservative|F|Watch|1.5|1.8|L|bha;butylated hydroxyanisole|US toxicology experts list it as likely to cause cancer, based on animals.
preservative|F|Watch|0.6|1.3|L|bht;butylated hydroxytoluene;tbhq;tertiary butylhydroquinone;propyl gallate|Synthetic preservative with mixed animal data.
preservative|F|Watch|0.7|0.6|S|sodium metabisulfite;sulfur dioxide;sodium bisulfite;potassium metabisulfite;sodium sulfite|Sulfites. Fine for most people, but they can trigger asthma in some.
dough|F|Avoid|4|4|S|potassium bromate;bromated flour|Possible human carcinogen. Banned in food in the EU, UK and Canada.
dough|F|Watch|1.5|2|L|azodicarbonamide;ada|Dough conditioner. Not allowed in food in the EU.
additive|F|Avoid|4|3|S|brominated vegetable oil;bvo|Builds up in the body. The FDA banned it in food in 2024.
emulsifier|F|Fine|0|0.3|L|soy lecithin;lecithin;sunflower lecithin;soya lecithin|Keeps things mixed. Small amounts, low concern.
emulsifier|F|Fine|0.3|0.9|L|mono and diglycerides;monoglycerides;diglycerides;mono diglycerides;datem;sodium stearoyl lactylate;polyglycerol polyricinoleate;pgpr;propylene glycol;sorbitan monostearate;distilled monoglycerides|Processing helper. A sign of a more processed food.
emulsifier|F|Watch|0.6|1.1|L|polysorbate 80;polysorbate 60;carboxymethylcellulose;cellulose gum;sodium carboxymethylcellulose|Emulsifier. Early research ties it to gut irritation.
gum|F|Watch|0.5|0.8|L|carrageenan|May bother some people's gut. The evidence is mixed.
gum|F|Fine|0|0.3||xanthan gum;guar gum;gellan gum;locust bean gum;pectin;fruit pectin;gum arabic;gum tragacanth;tragacanth;agar agar;acacia gum;agar;tara gum;cellulose;powdered cellulose;gum acacia;konjac|Plant-based thickener or fiber.
fiber|F|Fine|0|0.2|S|inulin;chicory root fiber;chicory root;psyllium;psyllium husk;oat fiber;soluble corn fiber;pea fiber;citrus fiber|Added fiber. A lot at once can cause gas.
acid|*|Fine|0|0.1||citric acid;lactic acid;malic acid;tartaric acid;sodium citrate;potassium citrate;acetic acid;trisodium citrate;fumaric acid;glucono delta lactone;sodium lactate;potassium lactate;calcium citrate|Adjusts sourness or pH. Low concern.
acid|F|Fine|0.3|0.7|L|phosphoric acid;sodium phosphate;sodium phosphates;disodium phosphate;tricalcium phosphate;dicalcium phosphate;sodium tripolyphosphate;sodium acid pyrophosphate;sodium aluminum phosphate;tetrasodium pyrophosphate;monocalcium phosphate;dipotassium phosphate;trisodium phosphate|Phosphate additive. Mostly matters for people with kidney problems.
vitamin|F|Fine|0|0||niacin;reduced iron;iron;thiamine mononitrate;thiamin mononitrate;riboflavin;folic acid;vitamin a palmitate;vitamin d3;vitamin d;vitamin b12;vitamin b6;zinc oxide;calcium carbonate;ferrous sulfate;pyridoxine hydrochloride;vitamin e;potassium chloride;calcium chloride;calcium sulfate;magnesium chloride;biotin;vitamin c;ascorbic acid;sodium ascorbate;tocopherols;mixed tocopherols;niacinamide;cyanocobalamin;calcium phosphate;folate;zinc;magnesium;calcium;calcium lactate;sodium erythorbate|Added vitamin, mineral or common helper.
silicon|F|Fine|0|0.2||silicon dioxide;calcium silicate;magnesium stearate;stearic acid;rice bran extract|Stops clumping. Tiny amounts.
moisturizer|C|Good|0|0|S|glycerin;vegetable glycerin;glycerol;hyaluronic acid;sodium hyaluronate;hydrolyzed hyaluronic acid;panthenol;allantoin;niacinamide;urea;ceramide np;ceramide ap;ceramide eop;ceramide ng;ceramide ns;squalane;phytosphingosine;beta glucan;ectoin;betaine;sodium pca|Helps skin hold water or stay strong.
plant|C|Good|0|0|L|shea butter;butyrospermum parkii butter;butyrospermum parkii;cocoa butter;theobroma cacao seed butter;coconut oil;cocos nucifera oil;jojoba oil;simmondsia chinensis seed oil;argan oil;argania spinosa kernel oil;olive oil;olea europaea fruit oil;sunflower oil;helianthus annuus seed oil;sweet almond oil;prunus amygdalus dulcis oil;castor oil;ricinus communis seed oil;rosehip oil;rubus idaeus seed oil;raspberry seed oil;rubus chamaemorus seed oil;avocado oil;persea gratissima oil;grapeseed oil;vitis vinifera seed oil;hemp seed oil;mango butter;mangifera indica seed butter;lanolin;palm kernel oil|Skin-softening oil or butter.
plant|C|Good|0|0|L|aloe vera;aloe barbadensis leaf juice;aloe barbadensis leaf extract;aloe vera gel;colloidal oatmeal;avena sativa kernel flour;avena sativa kernel extract;chamomile;chamomilla recutita flower extract;green tea extract;camellia sinensis leaf extract;centella asiatica extract;calendula officinalis flower extract;calendula extract;rosemary extract;rosmarinus officinalis leaf extract;chamomile extract;green tea;honey;witch hazel;cucumis sativus fruit extract|Plant ingredient that can calm skin.
antioxidant|C|Good|0|0|S|tocopherol;tocopheryl acetate;vitamin e;ascorbyl palmitate;ascorbic acid;ascorbyl glucoside;tetrahexyldecyl ascorbate;ubiquinone;ferulic acid;resveratrol|Antioxidant. Helps protect skin or keeps the formula fresh.
wax|C|Fine|0|0.1||beeswax;cera alba;candelilla wax;euphorbia cerifera cera;euphorbia cerifera wax;carnauba wax;copernicia cerifera cera;rice bran wax;sunflower wax;helianthus annuus seed wax|Natural wax that gives it shape.
petroleum|C|Fine|0.2|0.8|L|petrolatum;mineral oil;paraffinum liquidum;paraffin;microcrystalline wax;cera microcristallina;ozokerite;ceresin;polyisobutene;hydrogenated polyisobutene;polybutene;polyethylene;isododecane;isohexadecane;hydrogenated polydecene;white petrolatum;synthetic wax;hydrogenated styrene isoprene copolymer;c13 14 isoparaffin|Petroleum-based or synthetic. Seals in moisture and is considered safe when refined, but it doesn't nourish skin.
silicone|C|Fine|0|0.6|H|dimethicone;dimethiconol;amodimethicone;phenyl trimethicone;cyclohexasiloxane;dimethicone crosspolymer;trimethylsiloxysilicate;silica dimethyl silylate;cetyl peg ppg 10 1 dimethicone;caprylyl methicone;dimethicone vinyl dimethicone crosspolymer|Silicone. Gives slip and is gentle on skin. The clogged pores talk is mostly hype.
silicone|C|Watch|0.8|1|L|cyclopentasiloxane;cyclotetrasiloxane;cyclomethicone;d4;d5|Silicone the EU restricts, mainly because it lingers in the environment.
emollient|C|Fine|0|0.3||diisostearyl malate;triethylhexanoin;polyglyceryl 2 triisostearate;bis diglyceryl polyacyladipate 2;bis behenyl isostearyl phytosteryl dimer dilinoleyl dimer dilinoleate;caprylic capric triglyceride;isopropyl palmitate;isopropyl myristate;cetearyl alcohol;cetyl alcohol;stearyl alcohol;behenyl alcohol;octyldodecanol;ethylhexyl palmitate;c12 15 alkyl benzoate;glyceryl stearate;glyceryl stearate se;stearic acid;palmitic acid;myristic acid;cetyl palmitate;pentaerythrityl tetraisostearate;isononyl isononanoate;coco caprylate;coco caprylate caprate;dicaprylyl carbonate;dicaprylyl ether;isopropyl isostearate;lauric acid;ethylhexyl stearate;tridecyl trimellitate;isostearyl isostearate;glyceryl behenate;hydrogenated castor oil;hydrogenated vegetable oil;propanediol;pentylene glycol;1 2 hexanediol;sorbitan stearate;sorbitan oleate;sorbitan olivate;cetearyl olivate;cholesterol;lecithin;hydrogenated lecithin;glyceryl stearate citrate;glyceryl undecylenate;glyceryl oleate;polyglyceryl 3 stearate;polyglyceryl 10 laurate;cetearyl glucoside;sodium cetearyl sulfate|Skin softener or mixer. Low concern.
solvent|C|Fine|0.1|0.4|L|propylene glycol;butylene glycol;dipropylene glycol;hexylene glycol;ethylhexylglycerin;caprylyl glycol;isododecyl glycol|Helps the formula spread. Bothers a small number of people.
peg|C|Fine|0.4|0.8|L|peg 100 stearate;peg 40 hydrogenated castor oil;polysorbate 20;polysorbate 60;polysorbate 80;ceteareth 20;ceteareth 25;steareth 21;steareth 2;peg 8;peg 7 glyceryl cocoate;laureth 4;laureth 23;peg 150 distearate;peg 120 methyl glucose dioleate;peg 4;peg 12;ceteth 20|Synthetic mixer. The concern is trace leftovers from how it's made.
thickener|C|Fine|0|0.3||carbomer;xanthan gum;hydroxyethylcellulose;acrylates c10 30 alkyl acrylate crosspolymer;cellulose gum;hydroxypropyl methylcellulose;sclerotium gum;acrylates copolymer;polyacrylamide;sodium polyacrylate;hydroxypropyl guar;guar hydroxypropyltrimonium chloride;polyquaternium 10;polyquaternium 7;sodium acrylates copolymer;ammonium acryloyldimethyltaurate vp copolymer;sodium chloride;corn starch;zea mays starch;tapioca starch;pvp;nylon 12;polymethyl methacrylate;cellulose;sodium stearoyl glutamate|Thickener or texture helper.
ph|C|Fine|0|0.1||sodium hydroxide;potassium hydroxide;triethanolamine;tromethamine;sodium phosphate;disodium phosphate;aminomethyl propanol;arginine;sodium bicarbonate;dipotassium phosphate;potassium phosphate|Used in tiny amounts to set the pH.
chelator|C|Fine|0|0.4|L|disodium edta;tetrasodium edta;trisodium ethylenediamine disuccinate;sodium phytate;phytic acid;tetrasodium glutamate diacetate;tetrasodium etidronate;etidronic acid;pentasodium pentetate|Keeps the formula stable. Barely gets into skin.
preservative|C|Fine|0.4|0.6|H|phenoxyethanol|Common preservative, considered safe at up to 1%.
preservative|C|Fine|0.1|0.4|L|potassium sorbate;sodium benzoate;benzoic acid;sorbic acid;dehydroacetic acid;sodium dehydroacetate;benzyl alcohol;chlorphenesin;hydroxyacetophenone;pentaerythrityl tetra di t butyl hydroxyhydrocinnamate;leuconostoc radish root ferment filtrate|Keeps mold and bacteria out. Low concern for most people.
paraben|C|Fine|0.5|1|L|methylparaben;ethylparaben|Preservative. Regulators consider this type safe at allowed levels.
paraben|*|Watch|1.8|1.5|L|propylparaben;butylparaben;isobutylparaben;isopropylparaben|Preservative with possible hormone effects. The EU limits or bans this group.
formaldehyde|*|Avoid|4|3|S|formaldehyde;formalin;methylene glycol;dmdm hydantoin;quaternium 15;imidazolidinyl urea;diazolidinyl urea;bronopol;2 bromo 2 nitropropane 1 3 diol;sodium hydroxymethylglycinate;tosylamide formaldehyde resin|Is or releases formaldehyde, a known allergen. Breathing a lot of it is a cancer risk.
preservative|C|Avoid|3|2.5|S|methylisothiazolinone;methylchloroisothiazolinone;methylchloroisothiazolinone methylisothiazolinone|A well-known cause of skin allergies. The EU bans it in leave-on products.
preservative|K|Watch|1.8|1.3|S|methylisothiazolinone;methylchloroisothiazolinone;benzisothiazolinone;octylisothiazolinone|Preservative that's a well-known cause of skin allergies.
preservative|C|Watch|0.8|1.2|L|bht;bha;butylated hydroxytoluene;butylated hydroxyanisole;iodopropynyl butylcarbamate|Synthetic preservative with mixed safety data.
antibacterial|*|Avoid|3.5|3|S|triclosan;triclocarban|The FDA pulled it from hand and body washes. No proof it beats plain soap.
fragrance|C|Watch|1.3|2|S|fragrance;parfum;perfume;fragrance parfum;parfum fragrance|A mix the label doesn't break down, and one of the top causes of skin allergies.
fragrance|K|Watch|1|2|S|fragrance;parfum;perfume;fragrances;scent;fragrance oil|A mix the label doesn't break down. Can bother skin and lungs.
fragrance|C|Fine|0.4|0.4|S|limonene;linalool;citronellol;geraniol;citral;coumarin;eugenol;hexyl cinnamal;benzyl salicylate;benzyl benzoate;alpha isomethyl ionone;hydroxycitronellal;amyl cinnamal;farnesol;cinnamal;isoeugenol|Scent ingredient that can cause allergies in some people.
fragrance|*|Fine|0.5|0.4|L|lavender oil;lavandula angustifolia oil;peppermint oil;mentha piperita oil;tea tree oil;melaleuca alternifolia leaf oil;eucalyptus oil;eucalyptus globulus leaf oil;lemon oil;citrus limon peel oil;orange oil;citrus aurantium dulcis peel oil;citrus sinensis peel oil;menthol;essential oils;essential oil;bergamot oil;camphor|Essential oil or plant scent. Natural, but can still irritate skin.
fragrance|K|Fine|0.4|0.4|L|limonene;linalool;d limonene;citronellol;geraniol|Scent ingredient that can bother sensitive skin.
phthalate|*|Avoid|4|3|S|dibutyl phthalate;dehp;di 2 ethylhexyl phthalate;benzyl butyl phthalate|Linked to hormone and reproductive harm. Banned in EU cosmetics.
phthalate|*|Watch|1|1.5|L|diethyl phthalate|Used to make scent last. Safer than its cousins, but still being studied.
sulfate|C|Watch|1.2|1.2|S|sodium lauryl sulfate;ammonium lauryl sulfate;sodium dodecyl sulfate;sls|Strong foaming cleaner that dries out and irritates skin.
sulfate|C|Fine|0.6|1|L|sodium laureth sulfate;ammonium laureth sulfate;sodium myreth sulfate;sodium trideceth sulfate;sles|Milder foaming cleaner. Can carry traces of 1,4-dioxane from how it's made.
soap|C|Fine|0.1|0.2||cocamidopropyl betaine;coco betaine;decyl glucoside;coco glucoside;lauryl glucoside;caprylyl capryl glucoside;sodium cocoyl isethionate;sodium lauroyl sarcosinate;sodium cocoyl glutamate;disodium cocoyl glutamate;sodium cocoate;sodium palmate;sodium palm kernelate;sodium tallowate;sodium methyl cocoyl taurate;sodium lauroyl methyl isethionate;disodium laureth sulfosuccinate;sodium stearate;sodium isethionate;cocamidopropyl hydroxysultaine;sodium lauroyl lactylate;sodium olivate;potassium cocoate;potassium olivate;sodium cocoamphoacetate;saponified coconut oil;saponified olive oil;cocamide mea|Gentle to moderate cleanser.
soap|C|Watch|1|1.2|L|cocamide dea;lauramide dea;diethanolamine|Foam booster tied to cancer in animal studies. California lists it.
conditioner|C|Fine|0.2|0.4||behentrimonium chloride;behentrimonium methosulfate;cetrimonium chloride;stearamidopropyl dimethylamine;cetrimonium bromide;hydrolyzed keratin;hydrolyzed wheat protein;hydrolyzed silk|Hair conditioner. Low concern.
sunscreen|C|Watch|1.8|1.6|L|oxybenzone;benzophenone 3|Soaks into skin and shows up in blood. Possible hormone effects, and Hawaii banned it to protect reefs.
sunscreen|C|Watch|1|1.2|L|octinoxate;ethylhexyl methoxycinnamate;homosalate|Chemical UV filter that soaks into skin. The FDA wants more safety data.
sunscreen|C|Fine|0.5|0.9|L|avobenzone;butyl methoxydibenzoylmethane;octocrylene;octisalate;ethylhexyl salicylate;octyl salicylate|Chemical UV filter. Sun protection is worth it, but the FDA wants more safety data.
active|C|Fine|0.3|0.1|S|salicylic acid;glycolic acid;retinol;retinyl palmitate;azelaic acid;mandelic acid;benzoyl peroxide;retinal;bakuchiol;gluconolactone|Active that works. Can sting or peel, so start slow. Skip retinol if you're pregnant.
active|C|Avoid|3.5|2|S|hydroquinone;mercury;mercurous chloride;calomel|Risky skin lightener. In the US this needs a doctor, or isn't allowed at all.
talc|C|Watch|1.8|1|L|talc|Can be contaminated with asbestos if it isn't well tested. Avoid breathing the powder.
aluminum|C|Fine|0.4|1|H|aluminum chlorohydrate;aluminum zirconium tetrachlorohydrex gly;aluminum zirconium tetrachlorohydrex glycine;aluminum chloride;aluminum sesquichlorohydrate|Stops sweat. The breast cancer and Alzheimer's claims aren't backed by good evidence.
alcohol|C|Watch|0.5|0.6|S|alcohol denat;alcohol;sd alcohol 40;ethanol;denatured alcohol;isopropyl alcohol;sd alcohol 40 b|Drying alcohol. Can irritate skin when it's high on the list.
pfas|*|Avoid|3|3|L|ptfe;polytetrafluoroethylene;perfluorodecalin;perfluorooctyl triethoxysilane;polyperfluoromethylisopropyl ether;perfluorononyl dimethicone;c9 15 fluoroalcohol phosphate|A forever chemical (PFAS). It lingers in the environment and some types harm health.
hairdye|C|Watch|2.5|2.5|S|p phenylenediamine;ppd;resorcinol;toluene 2 5 diamine;m aminophenol;p aminophenol|Hair dye chemical that can cause bad allergic reactions. Patch test it.
solvent|C|Avoid|3|3|S|toluene;benzene;coal tar|Harmful to breathe or a cancer risk.
fluoride|C|Good|0|0|S|sodium fluoride;stannous fluoride;sodium monofluorophosphate;hydroxyapatite;nano hydroxyapatite|Fights cavities. Spit it out, don't swallow.
bleach|K|Watch|4.5|4|S|sodium hypochlorite;bleach;calcium hypochlorite;chlorine|Kills germs, but the fumes and splashes can burn eyes, skin and lungs.
ammonia|K|Watch|4|3|S|ammonia;ammonium hydroxide|Strong fumes that irritate eyes and lungs.
corrosive|K|Avoid|7|4|S|hydrochloric acid;sulfuric acid;hydrogen chloride;hydrofluoric acid;ammonium bifluoride|Can cause serious burns. Wear gloves and eye protection.
corrosive|K|Watch|2|1.6|S|sodium hydroxide;potassium hydroxide;lye;monoethanolamine;ethanolamine;sodium metasilicate|Caustic in strong cleaners. Can burn skin and eyes.
solvent|K|Watch|2.5|2.5|S|2 butoxyethanol;ethylene glycol monobutyl ether;butoxyethanol;glycol ethers|Solvent that irritates eyes and lungs. Open a window.
quat|K|Watch|2.2|2.2|S|benzalkonium chloride;alkyl dimethyl benzyl ammonium chloride;alkyl c12 16 dimethylbenzyl ammonium chloride;didecyldimethylammonium chloride;alkyl dimethyl ethylbenzyl ammonium chloride;quaternary ammonium compounds;alkyl dimethylbenzyl ammonium saccharinate|Disinfectant that can irritate skin and is tied to asthma in people who clean a lot.
quat|C|Watch|0.8|1|L|benzalkonium chloride;benzethonium chloride|Germ killer that can irritate skin.
surfactant|K|Fine|0.4|0.7|S|sodium lauryl sulfate;sodium laureth sulfate;lauramine oxide;sodium dodecylbenzenesulfonate;linear alkylbenzene sulfonate;alcohol ethoxylate;c12 15 pareth;sodium c10 16 alkyl sulfate;c10 16 alkyldimethylamine oxide;alcohol ethoxy sulfate;c12 16 pareth;c12 13 pareth;sodium c14 17 alkyl sec sulfonate;laureth 7;laureth 9;deceth 8;phenoxyethanol;propylene glycol;peg 8|Cleaning agent or solvent. Rinse it off well.
surfactant|K|Good|0.1|0.1||decyl glucoside;coco glucoside;caprylyl capryl glucoside;lauryl glucoside;alkyl polyglucoside;soap;castile soap;potassium cocoate;sodium cocoate;potassium oleate|Gentle plant-based cleaner.
mild|K|Good|0.1|0|S|vinegar;baking soda;sodium bicarbonate;sodium citrate;lemon juice;water softener;salt;sodium chloride;washing soda;sodium carbonate;enzymes;protease;amylase;subtilisin;cellulase;lipase;mannanase|Simple cleaner that rinses away easily.
mild|K|Fine|0.8|0.4|S|hydrogen peroxide;sodium percarbonate;sodium carbonate peroxide;ethanol;alcohol;isopropyl alcohol;isopropanol;oxygen bleach;alcohol denat|Works well and breaks down or evaporates. Can still sting eyes and skin.
mild|K|Watch|1.8|1|L|borax;sodium borate;boric acid;sodium tetraborate|Harmful if swallowed, and high doses hurt fertility in animals. The EU restricts it.
mild|K|Fine|0.1|0.3||sodium sulfate;sodium silicate;calcium chloride;sodium gluconate;tetrasodium edta;tetrasodium glutamate diacetate;polyacrylate;sodium polyacrylate;glycerin;xanthan gum;magnesium chloride;sodium formate;magnesium sulfate;potassium sorbate;sodium benzoate;disodium edta;sodium polycarboxylate;silica;pvp|Water softener, filler or stabilizer. Low concern.
brightener|K|Fine|0.3|1|L|optical brighteners;fluorescent brightener;disodium distyrylbiphenyl disulfonate;tinopal;disodium diaminostilbene disulfonate|Dye that makes clothes look whiter. Stays on fabric.
plant|C|Good|0|0|L|bisabolol;alpha bisabolol;petroselinum crispum extract;petroselinum extract;parsley extract;petroselinum sativum extract;stevia leaf extract;stevia rebaudiana leaf extract;arrowroot powder;maranta arundinacea root powder;saccharomyces ferment;lactobacillus ferment;lactobacillus acidophilus;charcoal;activated charcoal;charcoal powder;diatomaceous earth|Plant or natural ingredient, usually gentle on skin.
plant|C|Good|0|0|L|theobroma cacao potash;cocoa pod potash;cocoa pod ash;african black soap;african black soap extract;glycine soja oil;soybean oil;elaeis guineensis kernel oil;elaeis guineensis oil;palm oil;sodium shea butterate;black seed oil;nigella sativa seed oil;moringa oil;baobab oil;adansonia digitata seed oil;neem oil;tamarind extract;plantain extract;apricot kernel oil;prunus armeniaca kernel oil;black castor oil;coconut milk;manuka honey;raw honey|Plant ingredient that cleans or softens skin.
odor|C|Fine|0.1|0.2|L|zinc ricinoleate;zinc;triethyl citrate;caprylic acid;capric acid;magnesium hydroxide;polyglyceryl 3 caprylate;zinc citrate;zinc neodecanoate;potassium alum;ammonium alum;glyceryl caprylate;propylene carbonate;glyceryl laurate;stearyl glycyrrhetinate|Helps control odor or hold the formula together. Low concern.
capsule|S|Fine|0|0.2||magnesium stearate;stearic acid;silicon dioxide;silica;microcrystalline cellulose;cellulose;hypromellose;hydroxypropyl methylcellulose;vegetable capsule;vegetarian capsule;gelatin;gelatin capsule;dicalcium phosphate;croscarmellose sodium;rice flour;rice hulls;vegetable cellulose;pullulan;medium chain triglycerides;glycerin;vegetable glycerin;mct oil;pectin|Capsule, filler or binder. Low concern.
active|S|Good|0|0|S|vitamin d3;vitamin d;cholecalciferol;vitamin b12;methylcobalamin;cyanocobalamin;folate;methylfolate;folic acid;vitamin c;ascorbic acid;vitamin k2;vitamin k;menaquinone 7;magnesium;magnesium glycinate;magnesium bisglycinate;magnesium citrate;zinc;zinc picolinate;omega 3;fish oil;epa;dha;algal oil;creatine;creatine monohydrate;psyllium husk;probiotic;lactobacillus acidophilus;bifidobacterium lactis;iodine;selenium;calcium;vitamin b6;biotin;riboflavin;niacin;thiamin;pantothenic acid;whey protein isolate|Well-studied nutrient. More isn't always better, so check the dose.
active|S|Fine|0.2|0.2|L|magnesium oxide;iron;vitamin a;vitamin e;vitamin a palmitate;collagen;collagen peptides;turmeric;turmeric extract;curcumin;l theanine;coq10;ubiquinol;elderberry;echinacea;ginger;ginger extract;rhodiola;reishi;lion s mane;chaga;spirulina;chlorella;moringa;beet root;beet root powder;melatonin;glucosamine;l glutamine;bcaa;caffeine;valerian root;maca;ginseng;garlic extract;milk thistle|Common supplement. Benefits vary, and the dose matters.
herb|S|Watch|1|0.3|L|ashwagandha;ashwagandha extract;ashwagandha root extract;green tea extract;egcg;garcinia cambogia;black cohosh;red yeast rice;berberine;turmeric with piperine;licorice root|Rare liver problems or medicine interactions have been reported.
herb|S|Watch|1.8|0.3|S|st john s wort;st johns wort;ginkgo;ginkgo biloba|Interacts with many medicines, including birth control or blood thinners.
herb|S|Avoid|5|2|S|kratom;ephedra;ma huang;comfrey;kava;kava kava;yohimbe;yohimbine;aristolochia;dmaa;1 3 dimethylamylamine;dmha;phenibut;tianeptine|Linked to serious harm to the heart, liver, kidneys or nerves.
blend|S|Watch|1.2|2.2|S|proprietary blend;proprietary formula;propriety blend|Hides how much of each ingredient you're getting.
fiber|W|Good|0|0|S|organic cotton;linen;flax;hemp;organic linen;organic hemp;organic wool;ramie;jute|Natural fiber that breathes and breaks down.
fiber|W|Good|0|0.6|S|cotton;pima cotton;supima cotton;egyptian cotton;recycled cotton;combed cotton;combed ringspun cotton;ring spun cotton;denim;wool;merino wool;merino;lambswool;virgin wool;cashmere;alpaca;mohair;silk;down;goose down;duck down;yak;camel hair|Natural fiber that breathes. Conventional cotton uses a lot of pesticides, though little ends up in the finished fabric.
leather|W|Fine|0.8|1.8|L|leather;suede;nubuck;sheepskin;cowhide;calfskin;genuine leather|Natural, but often tanned with chromium, which bothers some people's skin.
semi|W|Fine|0.1|1.4|L|lyocell;tencel;tencel lyocell;tencel modal;modal;micromodal;lenzing modal;cupro;ecovero|Made from wood pulp in a cleaner process. Soft and plastic-free.
semi|W|Fine|0.3|3|L|viscose;rayon;bamboo viscose;viscose from bamboo;rayon from bamboo;bamboo rayon;bamboo;acetate;triacetate|Starts as a plant but takes heavy chemicals to make. That's mostly a risk for workers, not wearers. Bamboo fabric is usually this.
plastic|W|Watch|1|7|L|polyester;recycled polyester;polyamide;nylon;recycled nylon;recycled polyamide;polypropylene;microfiber;fleece;elastodiene;olefin;pet|Plastic fiber. Sheds microplastics and holds heat and odor. Whether wearing it harms you isn't settled.
plastic|W|Watch|1|6|L|elastane;spandex;lycra;elasthane|Plastic stretch fiber. A few percent is common and hard to avoid.
plastic|W|Watch|2|8|L|acrylic;modacrylic|Plastic fiber that sheds a lot and traps heat.
plastic|W|Watch|1.6|7.5|L|polyurethane;pu;pu leather;vegan leather;faux leather;tpu;eva;neoprene;polychloroprene|Plastic or synthetic rubber. Usually made with harsher chemicals.
plastic|W|Avoid|4|9|S|pvc;vinyl;polyvinyl chloride|The dirtiest common plastic. Soft versions can carry phthalates.
rubber|W|Fine|0.6|0.8|S|natural rubber;latex;rubber|Natural stretch, but skip it if you have a latex allergy.
finish|W|Watch|2|2.8|L|water repellent;water resistant;waterproof;stain resistant;stain repellent;dwr;durable water repellent;gore tex;teflon;scotchgard|Often done with forever chemicals (PFAS). Look for PFAS-free.
finish|W|Good|0|0.2||pfas free;pfc free;pfas free water repellent;pfc free water repellent;pfas free dwr|Repels water without forever chemicals.
finish|W|Watch|2|2.5|S|wrinkle free;wrinkle resistant;non iron;easy care;no iron;permanent press|Usually done with formaldehyde resins, a known skin allergen. Wash before wearing.
finish|W|Watch|0.8|2|L|antimicrobial;antibacterial;odor resistant;anti odor;silver;silver ions;polygiene|Germ-killing treatment that isn't needed in most clothes.
finish|W|Watch|2.2|2.2|L|flame retardant;flame resistant;fire resistant|Some flame retardants are linked to hormone effects.
whole|F|Good|0|0|S|amaranth;teff;sorghum;spelt;farro;kamut;rye;whole rye;wild rice;black rice;red rice;jasmine rice;basmati rice;white rice;long grain rice;steel cut oats;oat;wheat berries;bulgur;wheat bran;wheat germ;corn grits;stone ground corn;yellow corn;white corn;blue corn;red quinoa;white quinoa;graham flour;whole spelt flour|Real grain, minimally processed.
whole|F|Good|0|0|S|sunflower;sunflower kernels;pumpkin seed;pepitas;watermelon seeds;flax;chia;hemp hearts;poppy seeds;caraway seeds;brazil nuts;macadamia nuts;macadamias;pine nuts;filberts;chestnuts;mixed nuts;sunflower butter;sunflower seed butter;tahini;sesame seed paste;cashew butter;coconut flakes;shredded coconut;coconut milk;coconut cream;coconut water|Whole nuts or seeds.
whole|F|Good|0|0|S|orange;tangerines;mandarin oranges;grapefruit;clementines;blackberries;elderberries;tart cherries;currants;goji berries;aronia berries;nectarines;honeydew;melon;lychee;jackfruit;star fruit;plantains;rhubarb;olives;green olives;black olives;capers;artichokes;asparagus;beets;beet;bok choy;brussels sprouts;cauliflower;collard greens;eggplant;fennel;leeks;lettuce;romaine lettuce;arugula;okra;parsnips;radishes;red onions;green onions;scallions;shallots;chives;squash;butternut squash;zucchini;swiss chard;turnips;corn kernels;sweet corn;red bell peppers;green bell peppers;red peppers;green chiles;chipotle peppers;poblano peppers;habanero peppers;serrano peppers;chili peppers;chiles;navy beans;white beans;cannellini beans;great northern beans;lima beans;mung beans;adzuki beans;split peas;green peas;black eyed peas;red lentils;green lentils;yellow peas;crushed tomatoes;diced tomatoes;sun dried tomatoes;vine ripened tomatoes;cassava;yuca;yams;taro;seaweed;nori;kelp;tomatillos;pickles;sauerkraut;kimchi;ginger root;horseradish;lemongrass|Real fruit, vegetable or bean.
whole|F|Fine|0|0||nonfat milk;reduced fat milk;cultured cream;heavy cream;light cream;half and half;goat milk;sheep milk;mozzarella cheese;cream cheese;cottage cheese;feta cheese;romano cheese;swiss cheese;monterey jack cheese;pepper jack cheese;provolone cheese;blue cheese;ricotta cheese;egg yolks;whole eggs;dried egg whites;ground beef;chicken broth;beef broth;vegetable broth;bone broth;chicken stock;ground turkey;lamb;bacon;ham;cod;pollock;tilapia;sardines;anchovies;mackerel;trout;crab;lobster;scallops;clams;mussels;oysters;cocoa beans;cacao beans;cacao nibs;cocoa nibs;cacao powder;cocoa mass;chocolate;dark chocolate;tempeh;miso;espresso;matcha;rooibos;hibiscus|A real food.
juice|F|Fine|0|0.3|S|orange juice;apple juice;grape juice;pineapple juice;fruit juice;cranberry juice;pomegranate juice;cherry juice;carrot juice;tomato juice;beet juice;vegetable juice|Real juice. Most of the fiber is gone, so the sugar hits faster than whole fruit.
juice|F|Fine|0|0.8|S|orange juice concentrate;grape juice concentrate;pear juice concentrate;white grape juice concentrate;pineapple juice concentrate;cherry juice concentrate;cranberry juice concentrate;concentrated orange juice;concentrated apple juice|Juice boiled down, so it works a lot like added sugar.
culture|F|Good|0|0|S|probiotics;live probiotic cultures;lactic cultures;starter culture;kefir cultures;lactic acid bacteria|Live cultures.
basic|F|Fine|0|0||cloves;clove;nutmeg;allspice;cardamom;coriander;cilantro;dill;sage;tarragon;bay leaves;bay leaf;marjoram;saffron;cayenne;cayenne pepper;red pepper;crushed red pepper;white pepper;smoked paprika;fennel seed;celery seed;anise;star anise;mace;sumac;curry powder;garlic;ginger powder;lemon peel;orange peel;lemon zest;lemon juice powder;vinegar powder;red wine vinegar;white wine vinegar;rice vinegar;balsamic vinegar;malt vinegar;white vinegar;nutritional yeast;yeast flakes;monk fruit juice;vanilla bean;vanilla beans;vanilla powder;ground vanilla beans;peppermint;peppermint extract;lemon extract;almond extract;orange extract;cinnamon extract;honey extract;clove oil;ginger oil;lime oil;grapefruit oil;tangerine oil;cassia oil;rosemary oil;microbial enzymes;vegetable rennet;animal rennet;ammonium bicarbonate;ammonium carbonate;potassium bicarbonate;sodium carbonate;lime;calcium hydroxide;activated charcoal;tamari;soy sauce;tamari soy sauce;coconut aminos;worcestershire sauce;mustard powder;dijon mustard;hot sauce;tea leaves;cultured dextrose;cultured wheat flour;cultured cane sugar;cultured sugar;lactase;lactase enzyme;amylase;malted barley flour;malted barley|Everyday kitchen ingredient.
oil|F|Fine|0|0.2|S|sesame oil;sesame seed oil;toasted sesame oil;peanut oil;walnut oil;almond oil;flaxseed oil;flax oil;hemp seed oil;pumpkin seed oil;macadamia oil;rice bran oil|A decent oil in normal amounts.
starch|F|Fine|0|0.6|L|tapioca maltodextrin;corn maltodextrin;rice maltodextrin;corn dextrin;resistant dextrin;resistant tapioca starch;modified potato starch;modified food starch corn;rice syrup solids;tapioca syrup solids|Processed starch. Digests fast.
starch|F|Fine|0|0.2||rice starch;wheat starch;pea starch;arrowroot powder;arrowroot starch;arrowroot flour;brown rice flour;cassava flour;tapioca;white rice flour;degermed yellow corn meal;yellow corn flour;corn meal;cornmeal;potato flour;potato flakes|Plain starch or flour.
sugar|F|Fine|0|0.8|S|coconut nectar;coconut palm sugar;palm sugar;demerara sugar;muscovado sugar;confectioners sugar;fruit sugar;lactose;maltose;tapioca syrup solids;oat syrup;sorghum syrup;golden syrup;rice syrup;barley malt syrup;malt extract;barley malt extract;cane juice;dried cane syrup;organic dried cane syrup;corn sugar;blackstrap molasses;honey powder;maple sugar;date sugar;chicory syrup;clover honey;wildflower honey|Added sugar.
gum|F|Fine|0|0.3||carob bean gum;carob gum;gum ghatti;karaya gum;cassia gum;methylcellulose;hydroxypropyl methylcellulose;microcrystalline cellulose;sodium alginate;alginate;curdlan;carob|Plant-based thickener or fiber.
stimulant|F|Watch|0.3|0.8|S|caffeine;natural caffeine;caffeine anhydrous;green coffee extract;guarana;guarana extract;taurine|Added stimulant. The FDA says up to 400 mg of caffeine a day is OK for most adults. Not for kids.
preservative|F|Fine|0|0.1||rosemary extract;green tea extract;acerola extract;acerola cherry powder;acerola cherry extract;cultured vinegar;buffered vinegar;ascorbyl palmitate|Keeps food fresh. Comes from plants or vitamins.
acid|F|Fine|0|0.1||sodium acid sulfate;adipic acid;calcium ascorbate;potassium tartrate;sodium malate;potassium malate;magnesium citrate|Adjusts sourness or pH. Low concern.
whole|F|Fine|0|0||cocoa processed with alkali;dutch processed cocoa;alkalized cocoa;cultured nonfat milk;cultured whole milk;cultured pasteurized whole milk;cultured pasteurized reduced fat milk;cultured pasteurized lowfat milk;cultured pasteurized nonfat milk;brewed coffee;cold brew coffee;coffee extract;brewed tea;cherry powder;spirulina;chlorella;mechanically separated chicken|A real food.
whole|F|Good|0|0|S|jalapeno;jalapenos;medjool dates;whole wheat pastry flour;rice bran;stabilized rice bran;durum wheat;whole durum wheat;ground corn;masa harina|Real food, minimally processed.
refined|F|Fine|0|0.8|S|enriched unbleached flour;enriched bleached flour;unbleached flour;unbleached unbromated wheat flour;unbromated wheat flour;wheat flour bleached;enriched durum flour;enriched semolina;durum flour;bread flour;pastry flour|Refined flour, so most of the fiber is gone.
water|F|Fine|0|0||spring water;reverse osmosis water;mineral water;sparkling water;tap water;carbon dioxide|Just water.
salt|F|Fine|0|0.2|S|himalayan pink salt;pink himalayan salt;celtic sea salt;iodized salt;pink salt;mineral salt;celtic salt|Salt. The sodium number on the label is what matters.
basic|F|Fine|0|0||granulated garlic;granulated onion;torula yeast;spice extractives;spice extract;extractives of paprika;extractives of rosemary;white distilled vinegar;l theanine;vitamin d2;ferrous fumarate|Everyday kitchen ingredient.
sugar|F|Watch|0|1.8|S|light corn syrup;high maltose corn syrup;dark corn syrup;corn syrup high fructose|Added sugar. It acts a lot like table sugar in the body, and it's a marker of heavy processing.
oil|F|Fine|0|0.6|S|palm fruit oil;palm olein;palm stearin;lard;beef tallow;tallow;mct oil;medium chain triglycerides|High in saturated fat.
seed oil|F|Fine|0|0.6|H|high oleic canola oil;high oleic safflower oil;high oleic soybean oil|Seed oils get a bad rap online. Human studies mostly don't back that up, though it's a refined oil.
oil|F|Fine|0.3|1|L|fully hydrogenated cottonseed oil;fully hydrogenated soybean oil;fully hydrogenated palm oil;margarine;vegetable shortening palm|Highly processed fat.
flavor|F|Fine|0|0.8|L|smoke flavor;hydrolyzed vegetable protein;hydrolyzed wheat gluten;autolyzed yeast;natural flavors and spices|Flavoring that doesn't tell you exactly what's in it.
protein|F|Fine|0|0.4||textured vegetable protein;textured soy protein;textured wheat protein;egg white protein;rice protein;brown rice protein;hemp protein;soy flour|Processed protein, fine for most people.
additive|F|Fine|0|0.3||glycerin;vegetable glycerin;glycerol;beeswax;carnauba wax;candelilla wax;confectioners glaze;confectioner s glaze;shellac;gum base;nisin preparation|Coating or softener used in small amounts.
sweetener|F|Fine|0.2|0.6|S|phenylalanine;phenylketonurics contains phenylalanine|Part of aspartame. Only a problem for people with PKU, who must avoid it.
surfactant|C|Fine|0.1|0.3||sodium methyl 2 sulfolaurate;disodium 2 sulfolaurate;sodium lauryl sulfoacetate;sucrose stearate;sucrose cocoate|Gentler cleanser or mixer.
thickener|C|Fine|0|0.2||carrageenan;oryza sativa starch;rice starch;magnesium stearate;jojoba esters;candelilla cera|Gives it body.
active|C|Good|0|0|L|biotin;saccharide isomerate;adenosine;peptides;palmitoyl tripeptide 1;palmitoyl tetrapeptide 7;copper tripeptide 1;snail secretion filtrate;madecassoside;asiaticoside;tranexamic acid;alpha arbutin;aloe barbadensis leaf juice powder;caffeine|Skin care ingredient with a decent record.
active|C|Watch|0.6|0.4|L|kojic acid|Lightens dark spots, but it can irritate. The EU limits how much can be used.
dye|C|Fine|0.3|0.3|S|carmine;ci 75470|Red color made from insects. Safe for most people, but a few are allergic. Not vegan.
fragrance|C|Fine|0.4|0.6|L|essential oil blend;natural fragrance;natural essential oils;natural essential oil blend|Natural scent. It can still bother sensitive skin.
nail|C|Fine|0.3|0.8|L|butyl acetate;ethyl acetate;nitrocellulose;acetone|Nail polish solvent or film. Strong fumes, so use it with fresh air.
conditioner|C|Fine|0.3|0.5|L|stearalkonium chloride|Softens hair. Can bother sensitive skin.
basic|F|Fine|0|0||dry mustard;ground mustard;mustard flour;powdered mustard;chicory extract;koji;malt;barley malt flour;licorice;licorice root;licorice extract;hops;chamomile;chamomile flower;catalase;invertase;lipase;protease;bromelain;pepsin;cellulase;pectinase;lysozyme;egg white lysozyme;capsicum;oleoresin capsicum;celery seed oil;onion oil;garlic oil;garlic extract;ginger extract;basil oil;thyme oil;black pepper oil;nutmeg oil;star anise oil;mustard oil;yerba mate;mate leaves|Everyday kitchen ingredient.
whole|F|Good|0|0|S|pimento;pimentos;pimiento;pimientos;carob flour;carob powder;carob|Real fruit, vegetable or bean.
whole|F|Good|0|0|S|peach;peaches;yellow peaches;white peaches;honeydew melon;cantaloupe;pomegranate;pomegranate seeds;pomegranate arils;persimmon;persimmons;quince;kumquat;kumquats;tangelo;pomelo;ugli fruit;mulberries;boysenberries;loganberries;gooseberries;huckleberries;lingonberries;cloudberries;acai;acai puree;acerola;acerola cherry;camu camu;soursop;cherimoya;longan;rambutan;mangosteen;breadfruit;tamarind;tamarind pulp;tamarind paste;prickly pear;prunes;pitted prunes;dried plums;dried figs;dried mango;dried apricots;golden raisins;gala apples;fuji apples;granny smith apples;honeycrisp apples;concord grapes;red grapes;green grapes;navel oranges;blood orange;meyer lemon;key lime;iceberg lettuce;butter lettuce;red leaf lettuce;green leaf lettuce;red cabbage;green cabbage;napa cabbage;savoy cabbage;snow peas;sugar snap peas;snap peas;acorn squash;spaghetti squash;delicata squash;kabocha squash;yellow squash;summer squash;winter squash;portabella mushroom;portabella mushrooms;portobello mushrooms;shiitake mushroom;shiitake mushrooms;cremini mushrooms;crimini mushrooms;oyster mushrooms;maitake mushrooms;enoki mushrooms;king oyster mushrooms;lion's mane mushroom;porcini mushrooms;chanterelle mushrooms;button mushrooms;white mushrooms;russet potato;russet potatoes;red potatoes;yukon gold potatoes;gold potatoes;fingerling potatoes;purple potatoes;sweet potato;yam;yams;taro;taro root;yuca;cassava;jicama;sunchokes;jerusalem artichoke;celeriac;celery root;rutabaga;kohlrabi;daikon;daikon radish;watercress;endive;escarole;radicchio;dandelion greens;mustard greens;turnip greens;beet greens;broccolini;broccoli rabe;romanesco;rainbow carrots;baby carrots;shallots;scallions;chives;ramps;nopales;chayote;bitter melon;okra;lemongrass;galangal;horseradish root;fresh ginger;poblano peppers;serrano peppers;habanero peppers;cubanelle peppers;shishito peppers;banana peppers;roma tomatoes;cherry tomatoes;grape tomatoes;heirloom tomatoes;fire roasted tomatoes;hearts of palm;bamboo shoots;water chestnuts;bean sprouts;mung bean sprouts;alfalfa sprouts;broccoli sprouts;microgreens;nori;wakame;kombu;dulse;kelp;great northern beans;cannellini beans;adzuki beans;aduki beans;mung beans;fava beans;butter beans;pink beans;small red beans;cranberry beans;pigeon peas;black eyed peas;yellow peas;yellow split peas;green split peas;red lentils;green lentils;brown lentils;black lentils;french lentils;beluga lentils;lupini beans;soybeans;edamame;tempeh;pearled barley;hulled barley;barley;freekeh;fonio;einkorn;emmer;whole grain sorghum;whole grain millet;forbidden rice;brown basmati rice;brown jasmine rice;arborio rice;sushi rice;sticky rice;hominy;posole;polenta;popcorn;popping corn;raw almonds;raw cashews;raw walnuts;tiger nuts;sacha inchi seeds;melon seeds;lotus seeds;black sesame seeds;chia seed;ground flaxseed;flaxseed meal|Real fruit, vegetable, bean, grain or seed.
whole|F|Fine|0|0||chicken thigh;chicken thighs;chicken leg;chicken legs;chicken wings;chicken drumsticks;whole chicken;ground chicken;turkey breast;turkey thigh;ground turkey;whole turkey;duck;goose;cornish hen;pork tenderloin;pork loin;pork chop;pork chops;pork shoulder;pork belly;ground pork;beef liver;chicken liver;chicken livers;beef heart;ground beef;ground bison;bison;elk;venison;rabbit;goat;ground lamb;lamb chops;leg of lamb;veal;beef chuck;beef sirloin;sirloin;ribeye;flank steak;skirt steak;brisket;beef brisket;short ribs;stew beef;grass fed beef;angus beef;wagyu beef;wild salmon;farmed salmon;atlantic salmon;sockeye salmon;coho salmon;king salmon;chinook salmon;pink salmon;keta salmon;wild alaskan salmon;wild caught salmon;halibut;rainbow trout;trout;yellowfin tuna;ahi tuna;skipjack tuna;light tuna;white tuna;albacore tuna;tilapia;catfish;haddock;pollock;alaska pollock;flounder;sole;grouper;snapper;red snapper;mahi mahi;sea bass;barramundi;branzino;perch;walleye;whitefish;swai;arctic char;monkfish;swordfish;sturgeon;herring;sprats;squid;calamari;octopus;scallops;sea scallops;bay scallops;mussels;blue mussels;oysters;smoked oysters;clams;chopped clams;lobster;crawfish;king crab;snow crab;fish roe;salmon roe|Plain meat or seafood.
sugar|F|Fine|0|0.8|S|invert syrup;invert sugar syrup;hydrolyzed lactose|Added sugar.
fiber|F|Fine|0|0.3|S|polydextrose;resistant starch;resistant corn starch;oat gum;arabinogalactan|Added fiber. A lot at once can cause gas.
preservative|F|Watch|0.7|0.6|S|potassium sulfite;potassium bisulfite;ammonium sulfite|Sulfites. Fine for most people, but they can trigger asthma in some.
preservative|F|Fine|0.1|0.7|L|sodium lactate and sodium diacetate;peracetic acid;dehydroacetic acid;propionic acid;sodium acetate;potassium acetate|Keeps food from spoiling. Considered safe at food levels.
petroleum|F|Watch|0.6|1.2|L|mineral oil;white mineral oil;petrolatum;petroleum jelly;paraffin;paraffin wax;petroleum wax|Made from petroleum. Used as a coating or to stop sticking.
seed oil|F|Fine|0|0.8|S|olestra|Fat substitute. It can cause stomach trouble and block some vitamins.
protein|F|Fine|0|0.2||albumin;lactalbumin;corn gluten;corn gluten meal;l lysine;lysine;l leucine;leucine;l isoleucine;isoleucine;l valine;valine;glycine;l glutamine;glutamine;l cysteine;cysteine;l methionine;methionine|Protein or one of its building blocks.
emulsifier|F|Fine|0|0.5|L|ester gum;glycerol ester of wood rosin;glycerol ester of rosin;glyceryl abietate;sucrose acetate isobutyrate;saib;sorbitan tristearate;sucrose fatty acid esters;sucroglycerides;quillaia extract;quillaja extract;yucca extract;yucca schidigera extract;ammonium alginate;calcium alginate;potassium alginate;propylene glycol alginate;calcium stearate|Keeps flavors or oils mixed in. Low concern in small amounts.
preservative|F|Fine|0.1|0.7|L|lauric arginate;ethyl lauroyl arginate;sodium hexametaphosphate;polylysine;epsilon polylysine|Keeps food from spoiling. Considered safe at food levels.
sweetener|F|Fine|0|0.3|L|thaumatin;neohesperidin;neohesperidin dihydrochalcone;tagatose;isomaltulose;brazzein|Low-calorie or plant-based sweetener.
`;
const EV={S:'Strong',L:'Limited',H:'Mostly hype'},L={Food:'F',Supplements:'S',Cosmetics:'C','Body care':'C',Cleaning:'K',Clothing:'W',Other:'O'},map=new Map();
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bno\.?\s*(?=\d)/g,'').replace(/\bcolou?r index\b/g,'ci').replace(/\bf\.?d\.?\s*&\s*c\.?\s*|\bd\s*&\s*c\s*/g,'').replace(/[^a-z0-9&]+/g,' ').trim();
let size=0;
for(const l of BOOK.trim().split('\n')){const[tag,where,rating,s,c,ev,names,why]=l.split('|'),r={tag,rating,s:+s,c:+c,evidence:EV[ev]||'',why};
  for(const n of names.split(';'))for(const w of where==='*'?'FCKO':where){const k=w+norm(n);if(!map.has(k)){map.set(k,r);size++}}}
const PRE=/^(certified |organic |\d+ strains of |live |active |pasteurized |grade a |blanched |unsweetened |salted |unsalted |sprouted |milled |stone ground |puffed |whole grain |pasture raised |cage free |free range |grass fed |uncured |dry roasted |raw |natural |pure |non gmo |unrefined |refined |fresh |dried |dehydrated |ground |roasted |toasted |freeze dried |diced |chopped |crushed |sliced |frozen |cooked |cold pressed |expeller pressed |virgin |contains 2 or less of |less than 2 of |enriched )+/;
// Garment lines carry a share: "60% Cotton", "100% Polyester (lining)".
const pct=n=>{const m=/(\d+(?:\.\d+)?)\s*%/.exec(n);return m?+m[1]:null},bare=n=>String(n).replace(/\d+(?:\.\d+)?\s*%/g,' ').replace(/\([^)]*\)/g,' ').replace(/^\s*[\w ]{2,20}:\s*/,'').trim();
function forms(raw){
  const s=String(raw),out=s.replace(/\([^)]*\)/g,' ').replace(/[()]/g,' '),ins=[...s.matchAll(/\(([^()]*)\)/g)].map(m=>m[1]),a=[s.replace(/[()]/g,' '),out,...ins,...out.split('/')].map(norm);
  // "Butyrospermum Parkii (Shea) Butter" -> "shea butter"; "Euphorbia Cerifera (Candelilla) Wax" -> "candelilla wax"
  for(const m of s.matchAll(/\(([^()]*)\)\s*([^()]*)/g))a.push(norm(m[1]+' '+m[2]));
  return[...new Set(a.flatMap(x=>[x,x.replace(/^(certified )?organic /,''),x.replace(PRE,''),x.replace(PRE,'').replace(/s$/,''),x+'s']))].filter(x=>x.length>1);
}
// Families, for names the list doesn't spell out.
const BUG=/\b(lactobacillus|bifidobacterium|streptococcus|lactococcus|lacticaseibacillus|lactiplantibacillus|limosilactobacillus|leuconostoc|acidophilus|casei|paracasei|rhamnosus|plantarum|bulgaricus|bifidum|longum|reuteri|thermophilus|coagulans|subtilis)\b|\b(cultures|probiotics?)$/;
const famF=n=>{
  // "Yellow 5 aluminum lake" is just Yellow 5 in another form.
  const lake=/^(.+?)( aluminum| calcium)? lake$/.exec(n);if(lake){const r=map.get('F'+lake[1])||(fdaTag([lake[1]])[0]==='='?map.get('F'+fdaTag([lake[1]]).slice(1)):null);if(r?.tag==='dye')return r}
  if(/\bcolou?r(ed)?\b/.test(n)&&/juice|beet|carrot|cabbage|turmeric|paprika|annatto|spirulina|radish|potato/.test(n)&&!/artificial/.test(n))return map.get('Fbeet juice');
  if(/ (flavor|flavors|flavoring|flavorings)$/.test(n))return map.get(/artificial/.test(n)?'Fartificial flavor':/natural|organic|smoke|extract/.test(n)?'Fnatural flavor':'Fflavor');
  if(/^sunflower and or |(canola|sunflower|safflower|soybean|corn) (and )?or .*\boil$/.test(n))return map.get('Fcanola oil');
  if(/^[a-z]+ and [a-z]+$/.test(n)&&map.get('F'+n.split(' and ')[0])&&map.get('F'+n.split(' and ')[1]))return map.get('F'+n.split(' and ')[0]);
  const two=/^(.{4,}?) and (.{4,})$/.exec(n);if(two){const a=find('Food',two[1]),b=find('Food',two[2]);if(a&&b)return a.s+a.c>=b.s+b.c?a:b}
  if(BUG.test(n))return map.get('Fcultures');
  if(/ organic /.test(n)){const r=find('Food',n.replace(/ organic /g,' '));if(r)return r}
  if(/(juice|puree) (from )?concentrate$|^concentrated .+ juice$/.test(n))return map.get('Fpear juice concentrate');
  if(/ juice( not from concentrate)?$/.test(n))return map.get('Forange juice');
  const b=/^(.+?)( seed| nut)? (puree|pulp|powder|flour|flakes|pieces|paste|meal|bits|kernels|juice|segments)$/.exec(n);
  if(b)for(const w of[b[1],b[1].replace(/y$/,'ies'),b[1]+'s',b[1]+(b[2]||'')+'s',b[1]+'es']){const r=map.get('F'+w);if(r?.tag==='whole'||(r?.tag==='basic'&&b[3]!=='flour'))return r}
  return null};
const fam=(k,n)=>k==='F'&&famF(n)||famO(k,n);
const famO=(k,n)=>/partially hydrogenated/.test(n)?map.get('Fpartially hydrogenated oil'):/paraben$/.test(n)?map.get('Cpropylparaben'):/phthalate$/.test(n)&&!/diethyl|naphthalate|terephthalate/.test(n)?map.get('Cdibutyl phthalate'):/perfluoro|polyfluoro/.test(n)?map.get('Cptfe'):
  k==='C'&&/ (leaf|flower|root|fruit|seed|bark|stem|herb) (extract|water|juice|powder)$/.test(n)?map.get('Caloe vera'):k!=='F'&&/ (seed|fruit|kernel|nut|germ) (oil|butter)$/.test(n)&&!/citrus|peel/.test(n)?map.get('Cjojoba oil'):k==='F'&&/^(red|yellow|blue|green) \d+( lake| aluminum lake)?$/.test(n)?map.get('Fred 40'):k==='C'&&/^(red|yellow|blue|green|orange|violet) \d+( lake| aluminum lake)?$/.test(n)?map.get('Cblue 1'):null;
const key=(cat,n)=>(L[cat]||'O')+norm(cat==='Clothing'?bare(n):n);
// ---------- US food rules (fda.js) ----------
let fdm,fdu;const fdaLoad=()=>{if(fdm||!globalThis.FDA)return;fdm=new Map();fdu=new Map();
  for(const k of['ban','exc','del'])for(const n of FDA[k].split(';'))fdm.set(n,k);
  for(const l of FDA.same.split('\n')){const[h,v]=l.split('=');for(const n of v.split(';'))if(!fdm.has(n))fdm.set(n,'='+h)}
  for(const[t,v]of Object.entries(FDA.known))for(const n of v.split(';'))fdu.set(n,t)};
const fdaTag=f=>{fdaLoad();if(fdm)for(const n of f){const k=fdm.get(n);if(k)return k}return''};
// On the FDA's list, but we haven't rated it. Gives what it's used for.
const unrated=(cat,raw)=>{if(L[cat]!=='F')return'';fdaLoad();if(fdu)for(const n of forms(raw)){const t=fdu.get(n);if(t)return t}return''};
const FDR={ban:()=>er('Avoid',5,5,"The FDA doesn't allow this in food."),exc:()=>er('Watch',2,2,'The FDA bans this in food, with a few exceptions.'),del:()=>er('Avoid',3,3,'The FDA took this color off its approved list for food.')};
const fda=x=>x.category==='Food'?(x.list||[]).filter(n=>/^(ban|exc|del)$/.test(find('Food',n)?.tag==='eu'?fdaTag(forms(n)):'')).map(nice):[];
// ---------- European cosmetics rules (eu.js) ----------
let eum;const euMap=()=>{if(!eum&&globalThis.EU){eum=new Map();for(const[k,v]of Object.entries(EU))for(const n of v.split(';'))eum.set(n,k)}return eum};
const euTag=f=>{const m=euMap();if(m)for(const n of f){const k=m.get(n);if(k)return k}return''};
const er=(rating,s,c,why,tag='eu')=>({tag,rating,s,c,evidence:'',why});
const EUR={B:()=>er('Avoid',4,3,'The EU bans this in cosmetics.'),H:()=>er('Avoid',2.5,2.5,'The EU bans this in hair dye.'),F:()=>er('Watch',1,1,'The EU bans this as a scent.'),D:()=>map.get('Cresorcinol'),A:()=>map.get('Climonene'),
  S:()=>er('Fine',.3,.3,'Plant or scent oil. The EU sets purity limits, since old oils can bother skin.'),R:()=>er('Fine',.2,.2,'The EU allows this, but limits how much or where.')};
// What Europe says about a body care or cosmetics product: names it bans, limits, or makes labels spell out.
function eu(x){const o={ban:[],hair:[],lim:[],all:[]};if(L[x.category]!=='C')return o;
  for(const n of x.list||[]){const k=euTag(forms(n)),t=nice(n);if(k==='B'||k==='F')o.ban.push(t);else if(k==='H')o.hair.push(t);else if(k==='R'||k==='D'||k==='S')o.lim.push(t);else if(k==='A')o.all.push(t)}return o}
function find(cat,raw,learned){
  const k=L[cat]||'O';
  if(k==='W'){const n=norm(bare(raw)),y=n.replace(/^(certified|genuine|real|soft|100) /,'').replace(/ (fabric|fiber|fibre|fibers|yarn|finish|coating|treatment)$/,'');return map.get('W'+n)||map.get('W'+y)||learned?.get(key(cat,raw))||(/^organic /.test(y)&&map.get('W'+y.slice(8)))||null}
  const f=forms(raw);
  for(const w of k==='O'?'OCKF':k==='S'?'SF':k)for(const n of f){const r=map.get(w+n);if(r)return r}
  const t=learned?.get(key(cat,raw));if(t)return t;
  if(k==='F'){const g=fdaTag(f);if(FDR[g])return FDR[g]();if(g){const r=map.get('F'+g.slice(1));if(r)return r}}
  // A European ban beats our "plant extracts are fine" shortcut. Some plants are poisonous.
  const e=k==='C'?euTag(f):'';if('BHFDA'.includes(e)&&e)return EUR[e]();
  for(const n of f){const r=fam(k==='S'?'F':k,n);if(r)return r}
  return e?EUR[e]():null;
}
const cl=(v,a=0,b=10)=>Math.max(a,Math.min(b,v)),sum=(l,d)=>l.filter(x=>x>0).sort((a,b)=>b-a).reduce((t,v,i)=>t+v*d**i,0);
const nice=n=>{n=String(n).trim();return n===n.toUpperCase()&&/[A-Z]{4}/.test(n)?n[0]+n.slice(1).toLowerCase().replace(/\bci (?=\d)/g,'CI ').replace(/\b(peg|edta|bht|bha|msg|ppg)\b/g,m=>m.toUpperCase()):n};
const overall=(s,c)=>{const o=Math.round(s*.4+c*.6);return s<=3?Math.min(o,s):o};
const and=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1);
const low=m=>{const n=m.replace(/ *\([^)]*\)/g,'').replace(/^[\d.]+\s*% */,'');return /^(FD|D&C|CI|PEG|MSG|BH|Red|Yellow|Blue|Green|[A-Z]{2})/.test(n)?n:n.toLowerCase()};
// Online lists are sometimes cut short. Added sugar on the label but nothing sweet in the list means part of it is missing.
const SWEET=/sugar|syrup|honey|nectar|juice|cane|molasses|\bdate|glucose|fructose|dextrose|sucrose|maltose|malt|caramel|chocolate|candy|jam|jelly|agave|maple|sweet|fruit|puree|cookie|filling|icing|marshmallow/i;
const cut=x=>x.category==='Food'&&(x.list||[]).length>0&&x.facts?.sugar>=2&&!x.list.some(n=>SWEET.test(n));
// x: {name, category, list:[names], facts:{sugar,sodium,satfat}}
function score(x,{learned,avoid='',organic=false}={}){
  const food=x.category==='Food',supp=x.category==='Supplements',wear=x.category==='Clothing',certs=(x.certs||[]).join(' '),f=x.facts||{},has=(food||supp)&&['sugar','sodium','satfat'].some(k=>f[k]!=null),todo=[],unr=[],items=[];let known=0;const seen=new Set();
  const terms=avoid.split(/[,\n]/).map(t=>norm(t).replace(/s$/,'')).filter(t=>t.length>2);
  const total=wear?(x.list||[]).reduce((t,n)=>t+(pct(n)||0),0):0,safe=/oeko|gots|bluesign/i.test(certs);
  for(const raw of x.list||[]){
    const n=norm(raw);if(!n||seen.has(n))continue;seen.add(n);
    const r=find(x.category,raw,learned),name=nice(raw);if(!r){const u=unrated(x.category,raw);if(u)unr.push(name+' ('+u.toLowerCase()+')');else todo.push(String(raw))}
    let rating=r?.rating||'Fine',why=r?.why||'',s=r?.s||0,c=r?.c||0;
    // Banned in Europe can't be a "fine" here, even if our own rule was easy on it.
    if(r&&r.tag!=='eu'&&L[x.category]==='C'&&euTag(forms(raw))==='B'){s=Math.max(s,1.5);c=Math.max(c,1.5);if(rating!=='Avoid')rating='Watch';why='The EU bans this in cosmetics. '+why}
    // Clean is about what an ingredient is. How much sugar, salt or fat you get belongs to the Health score.
    if(food&&r){if(r.tag==='sugar'&&r.rating==='Fine')c*=.6;else if(r.tag==='salt')c=0;else if(r.tag==='refined'||(r.tag==='oil'&&/saturated/.test(r.why)))c*=.6;c*=1.25}
    if(wear&&r&&r.tag!=='finish'){const q=pct(raw),k=total?(q?(q/total)**.8:.1):(1/Math.max(1,x.list.length))**.8;s*=k;c*=k;if(rating==='Watch'&&total&&(q||0)/total<=.1)rating='Fine'}
    if(wear&&safe)s*=.5;
    const hit=terms.some(t=>n.includes(t)||(r&&r.tag&&t.split(' ').includes(r.tag)));
    if(hit){why='On your avoid list. '+why;if(rating==='Good'||rating==='Fine')rating='Watch'}
    if(r)known++,items.push({name,rating,why,evidence:r.evidence||'',s,c,hit,tag:r.tag});
  }
  if(supp){
    if(/usp|nsf|informed|consumerlab|third|3rd|ifos/i.test(certs))items.push({name:'Third-party tested',rating:'Good',why:'Someone outside the company checked what\'s in it.',evidence:'Strong',s:0,c:0});
    else items.push({name:'No testing seal seen',rating:'Watch',why:'The FDA doesn\'t approve supplements before they\'re sold, so a USP or NSF seal matters. Add it below if it has one.',evidence:'Strong',s:.8,c:1.2});
  }
  if(wear&&safe)items.push({name:/gots/i.test(certs)?'GOTS certified':/oeko/i.test(certs)?'OEKO-TEX tested':'bluesign approved',rating:'Good',why:'Checked against limits for harmful chemicals, which the fabric tag alone can\'t show.',evidence:'Strong',s:0,c:0});
  // Organic: labels must name each organic ingredient, so a full list with none named isn't organic.
  const names=(wear?(x.list||[]).filter(n=>pct(n)||find('Clothing',n)?.tag!=='finish'):x.list||[]).filter(n=>!/^(water|aqua|salt|sea salt|filtered water|purified water)$/.test(norm(n).replace(PRE,''))),org=names.filter(n=>/\borganic\b/i.test(n)).length;
  const level=x.seal===true||/gots/i.test(certs)?'certified':x.seal===false&&!org?'none':org?'some':names.length?'none':'unknown';
  const orgText=x.fresh&&level!=='certified'?(x.fresh===2?'No USDA organic seal exists for this':'Organic is your pick: look for the seal'):{certified:'Certified organic',some:`${org} of ${names.length} ${wear?'materials':'ingredients'} organic, no seal seen`,none:'Not organic',unknown:"Can't tell if it's organic"}[level];
  // Organic is a badge, not points. It's how something was grown, not what's in it.
  const safety=cl(Math.round(10-sum(items.map(i=>i.s),.85))),clean=cl(Math.round(10-sum(items.map(i=>i.c),.87))),banned=eu(x).ban.length>0,usban=food&&(x.list||[]).some(n=>fdaTag(forms(n))==='ban'&&find('Food',n)?.tag==='eu'),
    // Something banned in Europe can't come out better than "now and then".
    raw0=food?Math.min(safety<=3?safety:10,Math.round(safety*.2+clean*.8)):overall(safety,clean),avoidIt=food&&items.some(i=>i.rating==='Avoid'),
    sc=usban?Math.min(3,raw0):banned||avoidIt?Math.min(5,raw0):raw0;
  const w=i=>i.s*.4+i.c*.6,groups=new Map(),order={Avoid:0,Watch:1,Fine:2,Good:3};
  for(const i of items){if(i.rating==='Fine'&&w(i)<.25)continue;const k=i.rating+i.why,g=groups.get(k);if(g){g.name+=', '+i.name;g.w+=w(i)}else groups.set(k,{name:i.name,rating:i.rating,why:i.why,evidence:i.evidence,w:w(i),hit:i.hit})}
  const ingredients=[...groups.values()].sort((a,b)=>(b.hit?1:0)-(a.hit?1:0)||order[a.rating]-order[b.rating]||b.w-a.w).map(({name,rating,why,evidence})=>({name,rating,why,evidence}));
  const seenWhy=new Set(),drag=items.filter(i=>w(i)>=.35).sort((a,b)=>w(b)-w(a)).filter(i=>!seenWhy.has(i.why)&&seenWhy.add(i.why)).slice(0,3).map(i=>low(i.name.replace(/ per serving$/,'').replace(/, [\d.]+ m?g$/,'')));
  const d=and(drag),verdict=!known?'Nothing scored yet.':sc>=9&&supp?'Clean formula. Stick to the dose on the label.':sc>=9?(items.some(i=>i.why.startsWith('On your avoid'))?'It has something you avoid. The rest looks good.':'Nothing in here to worry about.'):sc>=7?`Small knocks for ${d||'a few small things'}.`:sc>=4?`Held back by ${d||'a few things'}.`:`Mostly because of ${d||'what is in it'}.`;
  const meds=supp&&items.some(i=>i.tag==='herb'),all=(x.list||[]).map(norm),any=re=>x.category==='Cleaning'&&all.some(n=>re.test(n)),warning=any(/hypochlorite|bleach$|^chlorine/)&&!any(/^oxygen bleach/)?'Never mix with ammonia, vinegar, other acids or any other cleaner. It can make toxic gas.':any(/ammonia|ammonium hydroxide/)?'Never mix with bleach. It makes toxic gas.':any(/hydrochloric|sulfuric|hydrofluoric|hydrogen chloride|bifluoride/)?'Never mix with bleach. Use gloves, eye protection and fresh air.':any(/hydrogen peroxide/)?"Don't mix with vinegar or bleach.":meds?'If you take any medicine, ask a pharmacist before using this.':wear&&items.some(i=>i.tag==='finish'&&/formaldehyde/.test(i.why))?'Wash it before you wear it.':'';
  const bd=drag.filter(t=>t!=='not organic'),better=drag.length?`${bd.length<drag.length?'A certified organic one':'One'}${bd.length?' without ':''}${and(bd.map(t=>/^(added sugar|sodium|saturated fat)$/.test(t)?'high '+t.replace('added ',''):t))}.`:'';
  const hl=health(x);
  return{...x,safety,clean:sc,score:sc,health:hl?hl.score:null,hwhy:hl?hl.why:'',ingredients,verdict,warning,better,todo,noFacts:food&&!hl,blank:!known||cut(x)||(todo.length+unr.length)*3>=(todo.length+unr.length+known),unr,short:cut(x),known,level,orgText,v:2};
}
// ---------- Health score (food only) ----------
// Uses the FDA's daily values for a 2,000 calorie day, per serving. 5% of a day is low, 20% is high.
// key: [name, unit, daily value, kind]. down: less is better. up: more is better. info: shown, not scored on its own.
const DAY={calories:['Calories','',2000,'down'],fat:['Total fat','g',78,'down'],satfat:['Saturated fat','g',20,'down'],trans:['Trans fat','g',0,'down'],chol:['Cholesterol','mg',300,'down'],sodium:['Sodium','mg',2300,'down'],carbs:['Total carbs','g',275,'info'],fiber:['Fiber','g',28,'up'],total:['Total sugar','g',0,'info'],sugar:['Added sugar','g',50,'down'],protein:['Protein','g',50,'up']};
const SPARE=['vitd','calcium','iron','potassium','vitc','magnesium','folate','b12','zinc'];
// Points off or on for a share of the day, read off a line drawn through these spots.
const line=(p,l)=>{if(p<=l[0][0])return 0;for(let i=1;i<l.length;i++)if(p<=l[i][0]){const[a,b]=[l[i-1],l[i]];return a[1]+(b[1]-a[1])*(p-a[0])/(b[0]-a[0])}return l.at(-1)[1]};
function health(x){
  if(x.category!=='Food')return null;const f=x.facts||{},v=k=>f[k]??null,sw=v('sugar')??v('total');
  if([sw,v('sodium'),v('satfat'),v('calories')].filter(n=>n!=null).length<3)return null;
  const L0=(x.list||[]).filter(n=>find('Food',n)?.why!=='Just water.'),tags=L0.map(n=>find('Food',n)?.tag),lead=L0[0]||'',lt=tags[0],nl=norm(lead);
  if(!L0.length&&x.list?.length)return{score:10,why:'It\'s water.'};
  // Alcohol has no safe "healthy" number, so it doesn't get one.
  if(/^(red |white |rose |sparkling )?(wine|beer|vodka|gin|rum|whiskey|whisky|tequila|brandy|sake|liqueur)$/.test(nl)||(x.cats||[]).includes('en:alcoholic-beverages'))return null;
  const sugary=tags.includes('sugar'),juice=/\bjuice\b/.test(nl)&&!/lemon|lime/.test(nl),oil=/\b(olive|avocado) oil\b/.test(nl);
  // Nuts, seeds, plain meat, eggs, fruit and good oils are filling and come with a lot else, so their calories and fat count less.
  const plain=oil||(['whole'].includes(lt)&&!sugary&&!tags.some(t=>['refined','seed oil','transfat','starch','flavor'].includes(t))&&!juice);
  // The FDA doesn't count the saturated fat that comes naturally in seafood, nuts, seeds, soy and good oils. Anything else that's high in it loses the lighter touch.
  const kind=plain&&(oil||/\b(almond|cashew|walnut|pecan|pistachio|hazelnut|macadamia|peanut|nut|seed|chia|flax|hemp|sesame|tahini|salmon|tuna|sardine|trout|mackerel|herring|anchov(y|ie)|cod|fish|shrimp|crab|soy|soybean|tofu|edamame|avocado)s?\b/.test(nl)),red=/\b(beef|pork|lamb|veal|goat|bacon|ham|sausage)\b/.test(nl),whole=plain&&(kind||(v('satfat')||0)<4);
  // Older labels only list total sugar. If there's sugar in the ingredients, count it all as added.
  let add=v('sugar');if(add==null&&sugary)add=v('total');
  const nat=Math.max(0,(v('total')??add??0)-(add||0)),free=(add||0)+(juice?nat*.7:0),D=k=>(v(k)||0)/DAY[k][2]*100,down=[],up=[],cured=tags.includes('preservative')&&L0.some(n=>/nitrite|nitrate|celery (powder|juice)/i.test(n));
  const off=(n,p)=>p>0&&down.push([n,p]),on=(n,p,d)=>p>0&&up.push([n,p,d]);
  off(juice&&nat>(add||0)?'sugar':'added sugar',line(free/50*100,[[4,0],[10,.9],[20,2.3],[50,5],[100,7.5]]));
  if(!juice)off('natural sugar',line(nat,[[12,0],[20,1.1],[35,2]])*(whole&&!/dried|dates|raisins/.test(nl)&&nat<20?1:1));
  off('saturated fat',line(D('satfat'),[[5,0],[10,.5],[20,1.9],[50,4.5],[100,6]])*(kind?.4:whole&&D('satfat')<13?.6:1));
  off('sodium',line(D('sodium'),[[6,0],[10,.5],[20,1.9],[50,4.5],[100,6.5]]));
  off('trans fat',Math.max(line(v('trans')||0,[[0,0],[.5,1.2],[1,2.4],[2.2,4.5]]),tags.includes('transfat')?3:0)); // WHO: under 1% of calories, about 2.2 g a day, from any source.
  off('cholesterol',line(D('chol'),[[20,0],[60,.6],[120,1.5]]));
  off('total fat',line(D('fat'),whole?[[20,0],[50,.3]]:[[10,0],[20,.6],[50,1.6]]));
  off('calories',line(D('calories'),[[5,0],[10,.5],[20,1.6],[40,3.5],[60,5]])*(whole?.3:1));
  // Lots of carbs with almost no fiber.
  if(v('carbs')!=null&&!sugary&&!juice&&v('carbs')>15&&(v('fiber')||0)<v('carbs')/15)off('low fiber for the carbs',line(D('carbs'),[[5,0],[15,.8],[30,1.6]])*(whole?.4:1));
  on('fiber',line(D('fiber'),[[3,0],[10,.8],[20,1.6]]),D('fiber'));on('protein',line(D('protein'),[[4,0],[10,.6],[20,1.3],[40,1.8]])*(red||cured?.5:1),D('protein'));
  const mins=SPARE.map(k=>[k,v(k)?v(k)/NUT[k][2]*100:0]).filter(m=>m[1]>=10).sort((a,b)=>b[1]-a[1]);for(const[k,p]of mins.slice(0,3))on(NUT[k][0],p>=20?.5:.3,p);
  // Diet drinks and the like: nothing bad on the label, but nothing in it for you either.
  const empty=(v('calories')??50)<15&&!up.length&&tags.some(t=>t==='sweetener'||t==='dye');
  off('being a processed meat',cured?2.5:0);
  let sc=(whole?8.6:7.5)-sum(down.map(d=>d[1]),.92)+Math.min(2.4,sum(up.map(u=>u[1]),.85));
  if(empty)sc=Math.min(sc,6);
  // The FDA calls 20% of a day "high". High in added sugar, sodium or saturated fat means it can't be green.
  const high=[(add||0)>=10&&'added sugar',D('sodium')>=20&&'sodium',!kind&&D('satfat')>=20&&'saturated fat'].filter(Boolean);if(high.length)sc=Math.min(sc,6.4);
  // Candy with a tiny serving can look fine on paper. If it's mostly sugar, it tops out at 5.
  const candy=lt==='sugar'&&L0.length>1;if(candy)sc=Math.min(5,sc-1);
  // Bottom end is squeezed, so 0 is saved for the worst of the worst.
  if(sc<3)sc=3*Math.exp((sc-3)/4);
  const score=cl(Math.round(sc)),bad=down.filter(d=>d[1]>=.45).sort((a,b)=>b[1]-a[1]).slice(0,3).map(d=>d[0]),gd=score<4?[]:up.filter(u=>u[2]>=10).sort((a,b)=>b[1]-a[1]).slice(0,2).map(u=>/^Vit/.test(u[0])?u[0]:u[0].toLowerCase());
  const why=[candy?free<10?'Mostly sugar, even if the serving is small.':'Mostly sugar.':empty?'Nothing much in it either way.':bad.length?`Held back by ${and(bad)}.`:'',gd.length?`Good source of ${and(gd)}.`:''].filter(Boolean).join(' ')||'Nothing high on the label.',gap=[[sw,'sugar'],[v('sodium'),'sodium'],[v('satfat')??((v('fat')??1)<.5?0:null),'saturated fat'],[v('calories'),'calories']].filter(g=>g[0]==null).map(g=>g[1]);
  // A missing number isn't a zero. Say so.
  return{score,why:why+(gap.length?` We didn't see ${gap.join(' or ')}, so the real score could be lower.`:''),whole,high};
}
// Do the label's own numbers agree? Fat has 9 calories a gram, carbs and protein 4. Catches misreads and bad database entries.
function odd(x){
  const f=x.facts||{},v=k=>f[k]??null,out=[],over=(a,b,t,slack=1)=>v(a)!=null&&v(b)!=null&&v(a)>v(b)+slack&&out.push(t);if(x.category!=='Food')return out;
  over('sugar','total','added sugar is more than total sugar');over('total','carbs','sugar is more than total carbs',1.5);over('fiber','carbs','fiber is more than total carbs',1.5);
  if(v('satfat')!=null&&v('fat')!=null&&v('satfat')+(v('trans')||0)>v('fat')+1)out.push('saturated fat is more than total fat');
  if(['calories','fat','carbs','protein'].every(k=>v(k)!=null)){const hi=v('fat')*9+v('carbs')*4+v('protein')*4,lo=hi-(v('fiber')||0)*4,c=v('calories'),room=Math.max(35,hi*.25);
    if(c>hi+room||c<lo-room)out.push(`the fat, carbs and protein add up to about ${Math.round(hi/10)*10} calories, not ${c}`)}
  return out;
}
// Rows for the nutrition section: how much of a day one serving gives you.
const day=x=>{const f=x.facts||{};if(x.category!=='Food')return[];return Object.entries(DAY).filter(([k])=>f[k]!=null).map(([k,[name,unit,dv,kind]])=>{const p=dv?Math.round(f[k]/dv*100):null;
  const lv=k==='trans'?(f[k]>0?'bad':'good'):p==null||kind==='info'?'':kind==='up'?(p>=10?'good':''):p>=20?'bad':p>5?'mid':'good';return{k,name,unit,v:f[k],p,lv,kind}})};
// Which score leads, from what the person said matters most.
const lead=g=>(g||[]).find(k=>k==='clean'||k==='health')||'clean',main=(x,g)=>x.category==='Food'&&x.health!=null&&lead(g)==='health'?x.health:x.score;
// Contaminants a label can't show. A heads-up only: it never changes the score.
// [categories, words, how many of the first ingredients to check, note]
const HEADS=[
  ['FS',/\b(dark chocolate|cocoa|cacao(?! ?(fruit|pulp|superfruit))|chocolate liquor|unsweetened chocolate|cocoa mass|cocoa solids)\b(?! butter)/,3,'Dark chocolate and cocoa can carry lead and cadmium.'],
  ['F',/\brice\b(?! (vinegar|wine))|\brice cakes?\b/,2,'Rice can carry arsenic, brown rice more than white. Rinsing it and cooking it in extra water helps.'],
  ['FS',/\b(protein powder|(pea|rice|soy|hemp|whey|plant|brown rice) protein( isolate| concentrate)?)\b/,1,'Protein powders can carry lead and cadmium, plant-based ones most of all.'],
  ['FS',/\b(cinnamon|turmeric|curcumin)\b/,1,'Cinnamon and turmeric can carry lead.'],
  ['F',/\b(swordfish|shark|king mackerel|marlin|tilefish|orange roughy|bigeye tuna)\b/,2,'This fish is high in mercury. Kids and anyone pregnant should skip it.'],
  ['F',/\btuna\b/,2,'Tuna carries some mercury. Light tuna usually has less than albacore.'],
  ['FS',/\b(seaweed|kelp|hijiki|spirulina|chlorella)\b/,2,'Seaweed and algae can carry arsenic and other metals.'],
  ['F',/\b(cassava|tapioca) flour\b|\bcassava\b/,2,'Cassava can carry lead.'],
  ['C',/\btalc\b/,99,'Talc can carry asbestos if it was not well tested.']];
function heads(x){
  const k=L[x.category]||'O',l=(x.list||[]).map(norm),nm=norm(x.name||''),out=[];
  if(k==='S'&&/usp|nsf|informed|consumerlab|third|3rd/i.test((x.certs||[]).join(' ')))return out;
  for(const[c,re,n,t]of HEADS)if(c.includes(k)&&(l.slice(0,n).some(i=>re.test(i))||(k!=='C'&&/dark chocolate|protein powder|tuna|swordfish|rice cake/.test(nm)&&re.test(nm)))&&!(/^Tuna/.test(t)&&out.length))out.push(t);
  return out.slice(0,2);
}
// "I want more of": FDA daily values, adult upper limits, and foods that have a lot. Never changes the score.
// key: [name, unit, daily value, adult upper limit per day (0 = none set), foods, tip]
const NUT={
  protein:['Protein','g',50,0,'Chicken, eggs, Greek yogurt, fish, beef, lentils, tofu, cottage cheese',''],
  carbs:['Carbs','g',275,0,'Oats, rice, potatoes, sweet potatoes, bananas, beans, whole grain bread, dates',''],
  calories:['Calories','cal',2000,0,'Nuts, nut butter, avocado, olive oil, whole milk, granola, dried fruit, rice',''],
  fiber:['Fiber','g',28,0,'Beans, lentils, raspberries, chia seeds, oats, avocado, broccoli, pears','Add it slowly and drink more water.'],
  iron:['Iron','mg',18,45,'Beef, lentils, white beans, spinach, tofu, pumpkin seeds, fortified cereal','Vitamin C helps you absorb iron from plants. Get a blood test before taking iron pills, and keep them away from kids.'],
  calcium:['Calcium','mg',1300,2500,'Yogurt, milk, cheese, sardines with bones, tofu made with calcium, kale, fortified plant milk',''],
  potassium:['Potassium','mg',4700,0,'Potatoes, beans, bananas, spinach, yogurt, avocado, dried apricots','Ask your doctor first if you have kidney or heart problems.'],
  magnesium:['Magnesium','mg',420,350,'Pumpkin seeds, almonds, cashews, spinach, black beans, whole grains',''],
  zinc:['Zinc','mg',11,40,'Beef, oysters, crab, pumpkin seeds, chickpeas, cashews',''],
  vitd:['Vitamin D','mcg',20,100,'Salmon, trout, egg yolks, fortified milk, mushrooms exposed to UV light','Hard to get from food alone. A blood test shows if you are low.'],
  vitc:['Vitamin C','mg',90,2000,'Bell peppers, oranges, kiwi, strawberries, broccoli',''],
  b12:['Vitamin B12','mcg',2.4,0,'Clams, salmon, beef, milk, eggs, fortified nutritional yeast','Mostly in animal foods, so vegans usually need a supplement.'],
  folate:['Folate','mcg',400,0,'Lentils, spinach, asparagus, black beans, avocado, fortified grains','']};
function more(x,wants){
  if(x.category!=='Food'&&x.category!=='Supplements')return[];
  return(wants||[]).filter(k=>NUT[k]).map(k=>{const[name,unit,dv,ul]=NUT[k],v=x.facts?.[k]??null;if(v==null)return{k,name,unit,v,p:0,level:'Not seen'};
    const p=Math.round(v/dv*100);return{k,name,unit,v,p,level:p>=20?'High':p>=10?'Good':p>=5?'Some':'Low',over:ul>0&&v>ul&&(k!=='magnesium'||x.category==='Supplements')}});
}
const list=cat=>{const k=L[cat]||'O',w=k==='S'?'SF':k==='O'?'OCKF':k;return[...map.keys()].filter(n=>w.includes(n[0])).map(n=>n.slice(1))};
// True when the name itself is in the rulebook, not just close to it.
const exact=(cat,raw)=>{const s=String(raw),w=L[cat]||'O';return[s,s.replace(/\([^)]*\)/g,' ')].map(n=>norm(n).replace(PRE,'')).find(n=>(w==='O'?'OCKF':w==='S'?'SF':w).split('').some(k=>map.has(k+n)))||''};
globalThis.LC={odd,DAY,day,main,lead,health,eu,fda,unrated,cut,exact,list,PRE,score,heads,more,NUT,find,norm,key,overall,size:new Set([...map.keys()].map(k=>k.slice(1))).size};
}
