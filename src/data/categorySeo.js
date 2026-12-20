// Shop category groups and their search-engine text. Shared by the shop page
// (src/pages/Shop.jsx) and the server (server/seo.js), so a category page gets the same title
// and description in the first HTML response as it shows once the app has loaded.
export const parentGroups = {
  'All': { name: 'All Products', emoji: '✨', categories: [] },
  'Lollies': { 
    name: 'Lollies', 
    emoji: '🍬', 
    categories: ['NZ Lollies', 'Soft Lollies', 'Hard Lollies', 'Sour Lollies', 'Sweet Lollies', 'Sugar Coated', 'Mayceys', 'Finni', 'Pascals', 'Sugar Free', 'Vegan', 'Jellybeans', 'Imported Lollies', 'Airheads', 'Cotton Candy', 'Theatre Boxes', 'Popping Candy', 'Novelty', 'Lollipops', 'Bulk'] 
  },
  'Chocolates': { 
    name: 'Chocolates', 
    emoji: '🍫', 
    categories: ['Chocolates', 'Bars', 'Cadbury', 'Nestle', 'Whitakers', 'Imported Chocolates', 'Share bags'] 
  },
  'Drinks': { 
    name: 'Drinks & Snacks', 
    emoji: '🥤', 
    categories: ['Drinks', 'Hydration', 'Cans', 'Bottles', 'Multi Pack', 'Snacks', 'Chips', 'Tackies', 'Cheetos', 'Kool Aid'] 
  },
  'Viral': { 
    name: 'TikTok Viral', 
    emoji: '🔥', 
    categories: ['TikTok Viral', 'Peel me lollies', 'Freeze Dried Candies'] 
  },
  'Colour': { 
    name: 'Pick by Colour', 
    emoji: '🎨', 
    categories: ['Pick by Colour', 'Red Colour', 'Blue Colour', 'Yellow Colour', 'Pink Colour', 'Black Colour'] 
  },
  'Other': { 
    name: 'Specials & Toys', 
    emoji: '🎁', 
    categories: ['Confectionery', 'Toys', 'Toys with lolly', 'Special / Clearance'] 
  }
};

export const categorySeoData = {
  'All Products': {
    title: "Best Lolly Shop in NZ | Complete Online Lollyshop & Chocolates in NZ",
    description: "Browse the best lolly shop in NZ! Buy lollies online new zealand, imported american candy, uk sweets, freeze dried lollies, pick and mix bulk bags, and chocolate in NZ.",
    h1: "Shop All Lollies, Sweets & Chocolate in NZ",
    intro: "Welcome to New Zealand's favourite online lollyshop! Explore our complete candy store catalog featuring classic kiwi lollies, sour rainbow belts, 1kg lolly bags, and premium chocolates in NZ."
  },
  'All': {
    title: "Best Lolly Shop in NZ | Complete Online Lollyshop & Chocolates in NZ",
    description: "Browse the best lolly shop in NZ! Buy lollies online new zealand, imported american candy, uk sweets, freeze dried lollies, pick and mix bulk bags, and chocolate in NZ.",
    h1: "Shop All Lollies, Sweets & Chocolate in NZ",
    intro: "Welcome to New Zealand's favourite online lollyshop! Explore our complete candy store catalog featuring classic kiwi lollies, sour rainbow belts, 1kg lolly bags, and premium chocolates in NZ."
  },
  'Gummies': {
    title: "Gummy Bears NZ & Gummy Worms Online | Best Lolly Shop",
    description: "Buy delicious gummy bears nz, gummy worms, jelly babies, and fruit gummies online. Fresh stock, great prices, and fast sweets delivery NZ nationwide.",
    h1: "Gummy Bears NZ & Fruit Gummy Sweets",
    intro: "Discover our massive range of chewy gummy bears nz, gummy worms, and jelly sweets! From classic fruit gummies to exotic flavours, we stock the freshest range of lollies in NZ."
  },
  'Sour Lollies': {
    title: "Sour Lollies NZ & Sour Rainbow Belts | Best Lolly Shop",
    description: "Supercharge your tastebuds with sour lollies nz, sour straps nz, fizzy sour lollies, and sour rainbow belts. Order candy online nz with fast delivery.",
    h1: "Fizzy Sour Lollies, Sour Straps & Rainbow Belts",
    intro: "Craving an intense sour kick? Browse sour lollies nz, fizzy sour straps, and sour rainbow belts. Perfect for candy lovers looking for a mouth-puckering rush!"
  },
  'Chocolates': {
    title: "Buy Chocolate Online NZ | Milk, Dark & Belgian Chocolates NZ",
    description: "Buy chocolate online nz! Indulge in milk chocolate bars nz, dark chocolate nz, belgian chocolates nz, cadbury lollies, and whitakers chocolate nz with fast shipping.",
    h1: "Buy Chocolate Online NZ | Milk & Dark Chocolates",
    intro: "Treat yourself to the finest chocolate in NZ! Shop imported chocolates nz, milk chocolate bars, dark chocolate, belgian chocolates, cadbury lollies, and chocolate gift boxes online."
  },
  'Licorice': {
    title: "Licorice Lollies NZ & Black Licorice NZ | Best Lolly Shop",
    description: "Shop licorice lollies nz and traditional black licorice nz online. Soft eating black and red licorice logs delivered fast across New Zealand.",
    h1: "Licorice Lollies NZ & Black Licorice Collection",
    intro: "Enjoy the bold flavor of traditional soft-eating black licorice nz, red licorice, and gourmet filled logs. Fresh, chewy, and highly satisfying."
  },
  'Hard Lollies': {
    title: "Hard Boiled Candies NZ & Lollipops NZ | Best Lolly Shop",
    description: "Buy hard boiled candies nz, lollipops nz, and traditional rock candy online. Perfect for party bag lollies nz and wedding candy buffets.",
    h1: "Hard Boiled Candies NZ & Lollipops Collection",
    intro: "Discover nostalgic hard boiled candies nz, travel drops, and gourmet lollipops nz. Perfect for slow-sucking sweetness that lasts."
  },
  'Marshmallows': {
    title: "Marshmallows NZ & Fluffy Sweets | Best Lolly Shop",
    description: "Buy fluffy pink & white marshmallows nz, toasted mallows, and chocolate-coated marshmallows online. Quick sweets delivery NZ nationwide.",
    h1: "Fluffy Marshmallows NZ & Soft Sweets",
    intro: "Light, pillowy, and meltingly soft! Shop our classic pink and white marshmallows nz, ideal for hot chocolates, baking, campfire toasting, or party bowls."
  },
  'Pick and Mix': {
    title: "Pick and Mix Bulk Bags & Custom Lollies NZ | Best Lolly Shop",
    description: "Build your custom pick and mix bulk bags online! Choose from 100+ gummies, sour straps, chocolates, and chewy lollies. Fast courier shipping.",
    h1: "Build Your Custom Pick and Mix Bulk Bags",
    intro: "Mix and match your absolute favourite sweets! Select your bag size and fill it with our premium selection of gummies, sour lollies nz, and imported chocolates."
  },
  'American': {
    title: "American Candy NZ & Imported American Lollies | Best Lolly Shop",
    description: "Shop famous american candy nz: Reese's, Hershey's, Jolly Ranchers, and Nerds. Order imported american lollies online for fast delivery in NZ.",
    h1: "American Candy NZ & Imported American Lollies",
    intro: "Experience the famous flavors of the USA! We stock american candy nz, imported american lollies, peanut butter cups, and rare imported candy."
  },
  'British': {
    title: "UK Sweets NZ & British Lollies NZ | Best Lolly Shop",
    description: "Buy authentic uk sweets nz, british lollies nz, and english sherbet sweets online in New Zealand. Fast dispatch and secure delivery.",
    h1: "Authentic UK Sweets NZ & British Lollies NZ",
    intro: "Bring back sweet memories of the UK with our range of traditional uk sweets nz, british lollies nz, english sherbet sweets, and UK chocolate bars."
  },
  'Bulk': {
    title: "Bulk Lollies NZ, Wholesale Candy & 1kg Lolly Bags | Best Lolly Shop",
    description: "Save money with bulk lollies nz, wholesale candy nz, 1kg lolly bags nz, and cheap bulk sweets. Perfect for party bag lollies and weddings.",
    h1: "Bulk Lollies NZ, Wholesale Candy & 1kg Bags",
    intro: "Stock up and save with bulk lollies nz and 1kg lolly bags! Ideal for wedding candy buffet lollies, corporate lolly boxes, or birthday party bag lollies."
  },
  'Sugar Free': {
    title: "Sugar Free Lollies NZ & Diabetic Candy | Best Lolly Shop",
    description: "Shop sugar free lollies nz and diabetic candy online. Delicious taste with zero added sugar. Fast sweets delivery NZ nationwide.",
    h1: "Sugar Free Lollies NZ & Diabetic Candy",
    intro: "Enjoy all the sweetness with none of the sugar! Perfect for diabetics watching their sugar intake. Shop sugar free lollies nz with zero compromise."
  },
  'Vegan': {
    title: "Vegan Lollies NZ & Gelatine Free Sweets | Best Lolly Shop",
    description: "Shop plant-based vegan lollies nz and gelatine free sweets online. Delicious organic and natural fruit gummies delivered fast across New Zealand.",
    h1: "Vegan Lollies NZ & Gelatine Free Sweets",
    intro: "Deliciously plant-based! Browse vegan lollies nz and gelatine free sweets, crafted without animal products, artificial colors, or dairy."
  },
  'Lollies': {
    title: "Buy Lollies Online New Zealand | Premium Sweet Confectionery",
    description: "Buy lollies online new zealand! Shop chewy lollies nz, gummies, hard candies, and nostalgic sweets. Fast delivery throughout New Zealand.",
    h1: "Buy Lollies Online New Zealand",
    intro: "Browse New Zealand's finest lollies! From traditional Kiwi classics to international favourites, find cheap lollies online nz to satisfy your sweet tooth."
  },
  'NZ Lollies': {
    title: "Kiwi Lollies & Classic Kiwi Lollies NZ | Best Lolly Shop",
    description: "Shop iconic kiwi lollies and classic kiwi lollies online: jet plane lollies, milk bottle lollies, pineapple lumps, and Mayceys. Fast delivery in NZ.",
    h1: "Kiwi Lollies & Classic Kiwi Lollies NZ",
    intro: "Take a trip down memory lane! Our Kiwi Lollies collection features your all-time favourite classic kiwi lollies, jet plane lollies, and milk bottle lollies."
  },
  'Soft Lollies': {
    title: "Chewy Soft Lollies & Gummies NZ | Best Lolly Shop",
    description: "Buy soft chewy sweets, gummy fruits, and soft candies online. Fresh stock, delicious flavours, and quick delivery across New Zealand.",
    h1: "Soft & Chewy Lollies Collection",
    intro: "Indulge in our collection of soft, pillowy, and chewy lollies. From milk bottles to wine gums, find your perfect chew here."
  },
  'Mayceys': {
    title: "Mayceys Lollies NZ | Sour Peaches & Apples Online",
    description: "Shop premium Mayceys lollies online, including the famous Mayceys sour peaches, sour apples, and globs. Made in New Zealand.",
    h1: "Mayceys Confectionery Collection",
    intro: "Proudly crafted in New Zealand! Mayceys confections are legendary for their intense flavours and perfect chew. Taste the local pride today."
  },
  'Drinks & Snacks': {
    title: "Imported Drinks & American Snacks NZ | Best Lolly Shop",
    description: "Shop imported sodas, chips, and viral TikTok snacks online. Reese's, Cheetos, Kool-Aid, and more delivered fast across New Zealand.",
    h1: "Imported Soda, Drinks & Viral Snacks",
    intro: "Refresh yourself with our imported beverages and snacks. Discover unique soda flavors, viral chips, and international snack foods today."
  }
};

// Which group a "?category=" value belongs to, and whether it is one of that group's
// sub-categories rather than the group itself.
export const resolveCategoryGroup = (category) => {
  let parentKey = 'All';
  let subcategory = null;
  if (category && category !== 'All') {
    const found = Object.entries(parentGroups).find(([key, group]) =>
      key === category || group.name === category || group.categories.includes(category)
    );
    if (found) {
      parentKey = found[0];
      if (found[1].categories.includes(category)) subcategory = category;
    }
  }
  return { parentKey, subcategory };
};

// Title, description, heading and intro text for the shop page showing one category
// ('All' or empty = the whole shop). shopOverride is the admin's own text for the main shop page.
export const getCategorySeoInfo = (category, shopOverride) => {
  const selected = category || 'All';
  const { parentKey, subcategory } = resolveCategoryGroup(selected);

  // The category comes from the URL, so only the table's own entries count (a name such as
  // "constructor" must not pick up something built into every JavaScript object).
  const own = (name) => (Object.hasOwn(categorySeoData, name) ? categorySeoData[name] : null);

  if (subcategory) {
    return own(subcategory) || {
      title: `Buy ${subcategory} Online NZ | Best Lolly Shop`,
      description: `Order fresh ${subcategory} online at Best Lolly Shop New Zealand. High-quality sweets, competitive prices, and fast courier delivery nationwide.`,
      h1: subcategory,
      intro: `Browse our delicious range of ${subcategory}. Hand-picked and packed fresh for our NZ customers.`
    };
  }

  if (selected !== 'All') {
    if (own(selected)) return own(selected);
    // A category outside every group gets its own text, never the whole-shop title.
    const parentName = parentKey !== 'All' ? parentGroups[parentKey]?.name : null;
    if (parentName && own(parentName)) return own(parentName);
    return {
      title: `Buy ${selected} Online NZ | Best Lolly Shop`,
      description: `Order ${selected} online at New Zealand's favourite candy store. Great prices and fast nationwide delivery.`,
      h1: selected,
      intro: `Explore our collection of ${selected}. Packed fresh and delivered across New Zealand.`
    };
  }

  return shopOverride || categorySeoData['All'];
};

// True when at least one product would show on the shop page for this category. Mirrors the
// category part of the shop page's own filter.
export const categoryHasProducts = (category, products) => {
  const { parentKey, subcategory } = resolveCategoryGroup(category);
  const group = parentKey !== 'All' && !subcategory ? parentGroups[parentKey] : null;
  return (products || []).some((product) => {
    const list = typeof product.category === 'string'
      ? product.category.split(',').map((c) => c.trim()).filter(Boolean)
      : (Array.isArray(product.category) ? product.category : [product.category].filter(Boolean));
    if (list.includes(category) || product.mainCategory === category) return true;
    if (!group) return false;
    return list.includes(group.name) ||
      product.mainCategory === group.name ||
      group.categories.some((c) => list.includes(c)) ||
      group.categories.includes(product.mainCategory);
  });
};

export const getShopPath = (category) =>
  category && category !== 'All' ? `/shop?category=${encodeURIComponent(category)}` : '/shop';
