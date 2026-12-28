window.BOBS_DATA = {
  meta: {
    status: "draft-unverified",
    note: "Verify monthly origins against current UK retailer supply chains before launch"
  },

  months: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ],

  aisles: [
    "Fresh Produce",
    "Chilled & Dairy",
    "Bakery",
    "Cupboard",
    "Other"
  ],

  staples: [
    { name: "Semi-skimmed milk", aisle: "Chilled & Dairy" },
    { name: "Free-range eggs", aisle: "Chilled & Dairy" },
    { name: "Greek yoghurt", aisle: "Chilled & Dairy" },
    { name: "Sourdough loaf", aisle: "Bakery" },
    { name: "Extra virgin olive oil", aisle: "Cupboard" },
    { name: "Tinned chopped tomatoes", aisle: "Cupboard" },
    { name: "Salted butter", aisle: "Chilled & Dairy" }
  ],

  produce: [
    {
      id: "forced-rhubarb",
      name: "Forced Rhubarb",
      category: "uk",
      months: {
        1: { status: "peak", origin: "🇬🇧 Yorkshire Triangle" },
        2: { status: "peak", origin: "🇬🇧 Yorkshire Triangle" },
        3: { status: "in-season", origin: "🇬🇧 Yorkshire / UK" }
      }
    },
    {
      id: "parsnips",
      name: "Parsnips",
      category: "uk",
      tags: ["everyday"],
      months: {
        1: { status: "peak", origin: "🇬🇧 UK — Frost-sweetened" },
        2: { status: "peak", origin: "🇬🇧 UK — Winter crop" },
        10: { status: "in-season", origin: "🇬🇧 UK" },
        11: { status: "peak", origin: "🇬🇧 UK — Frost-sweetened" },
        12: { status: "peak", origin: "🇬🇧 UK — Frost-sweetened" }
      }
    },
    {
      id: "purple-sprouting-broccoli",
      name: "Purple Sprouting Broccoli",
      category: "uk",
      tags: ["everyday"],
      months: {
        2: { status: "peak", origin: "🇬🇧 UK" },
        3: { status: "peak", origin: "🇬🇧 UK" },
        4: { status: "in-season", origin: "🇬🇧 UK" }
      }
    },
    {
      id: "asparagus",
      name: "British Asparagus",
      category: "uk",
      months: {
        4: { status: "in-season", origin: "🇬🇧 Wye Valley / UK" },
        5: { status: "peak", origin: "🇬🇧 UK — Short peak window" },
        6: { status: "peak", origin: "🇬🇧 UK — Last weeks" }
      }
    },
    {
      id: "strawberries",
      name: "Strawberries",
      category: "uk",
      months: {
        5: { status: "in-season", origin: "🇬🇧 Kent / Lancashire" },
        6: { status: "peak", origin: "🇬🇧 UK — Peak sweetness" },
        7: { status: "peak", origin: "🇬🇧 UK — Sweetest crop" },
        8: { status: "in-season", origin: "🇬🇧 UK" }
      }
    },
    {
      id: "raspberries",
      name: "Raspberries",
      category: "uk",
      months: {
        6: { status: "in-season", origin: "🇬🇧 UK" },
        7: { status: "peak", origin: "🇬🇧 Scotland / UK" },
        8: { status: "peak", origin: "🇬🇧 Scotland / UK" },
        9: { status: "in-season", origin: "🇬🇧 UK" }
      }
    },
    {
      id: "cox-gala-apples",
      name: "Cox & Gala Apples",
      category: "uk",
      months: {
        9: { status: "peak", origin: "🇬🇧 Kent / Herefordshire" },
        10: { status: "peak", origin: "🇬🇧 UK — Fresh harvest" },
        11: { status: "in-season", origin: "🇬🇧 UK" }
      }
    },
    {
      id: "brussels-sprouts",
      name: "Brussels Sprouts",
      category: "uk",
      tags: ["everyday"],
      months: {
        10: { status: "in-season", origin: "🇬🇧 UK" },
        11: { status: "peak", origin: "🇬🇧 UK" },
        12: { status: "peak", origin: "🇬🇧 UK — Sweetest after frost" },
        1: { status: "in-season", origin: "🇬🇧 UK" }
      }
    },
    {
      id: "kale",
      name: "Cavolo Nero & Kale",
      category: "uk",
      tags: ["everyday"],
      months: {
        1: { status: "peak", origin: "🇬🇧 UK" },
        2: { status: "in-season", origin: "🇬🇧 UK" },
        9: { status: "in-season", origin: "🇬🇧 UK" },
        10: { status: "peak", origin: "🇬🇧 UK" },
        11: { status: "peak", origin: "🇬🇧 UK" },
        12: { status: "peak", origin: "🇬🇧 UK" }
      }
    },
    {
      id: "mangoes",
      name: "Mangoes",
      category: "exotic",
      months: {
        1: { status: "peak", origin: "🇵🇪 Peru — Kent / Keitt" },
        2: { status: "peak", origin: "🇵🇪 Peru — Kent" },
        3: { status: "in-season", origin: "🇵🇪 Peru / 🇧🇷 Brazil" },
        4: { status: "peak", origin: "🇮🇳 India — Alphonso / Kesar" },
        5: { status: "peak", origin: "🇮🇳 India — Alphonso / Kesar" },
        6: { status: "peak", origin: "🇵🇰 Pakistan — Sindhri / Chaunsa" },
        7: { status: "peak", origin: "🇵🇰 Pakistan — Chaunsa" },
        8: { status: "in-season", origin: "🇲🇽 Mexico / 🇧🇷 Brazil" },
        9: { status: "in-season", origin: "🇪🇸 Spain — Osteen" },
        10: { status: "in-season", origin: "🇪🇸 Spain / 🇧🇷 Brazil" },
        11: { status: "in-season", origin: "🇧🇷 Brazil / 🇵🇪 Peru" },
        12: { status: "peak", origin: "🇵🇪 Peru — Kent / Keitt" }
      }
    },
    {
      id: "lychees",
      name: "Lychees",
      category: "exotic",
      months: {
        1: { status: "peak", origin: "🇿🇦 South Africa / 🇲🇬 Madagascar" },
        2: { status: "in-season", origin: "🇿🇦 South Africa" },
        6: { status: "in-season", origin: "🇨🇳 China / 🇹🇭 Thailand" },
        12: { status: "peak", origin: "🇿🇦 South Africa / 🇲🇬 Madagascar" }
      }
    },
    {
      id: "papaya",
      name: "Papaya",
      category: "exotic",
      months: {
        1: { status: "in-season", origin: "🇧🇷 Brazil" },
        2: { status: "peak", origin: "🇧🇷 Brazil" },
        3: { status: "peak", origin: "🇧🇷 Brazil" },
        11: { status: "in-season", origin: "🇧🇷 Brazil" },
        12: { status: "in-season", origin: "🇧🇷 Brazil" }
      }
    },
    {
      id: "pomegranates",
      name: "Pomegranates",
      category: "exotic",
      months: {
        1: { status: "in-season", origin: "🇪🇸 Spain / 🇹🇷 Turkey" },
        10: { status: "peak", origin: "🇹🇷 Turkey / 🇪🇸 Spain" },
        11: { status: "peak", origin: "🇹🇷 Turkey / 🇪🇸 Spain" },
        12: { status: "peak", origin: "🇪🇸 Spain / 🇹🇷 Turkey" }
      }
    },
    {
      id: "figs",
      name: "Fresh Figs",
      category: "exotic",
      months: {
        8: { status: "peak", origin: "🇹🇷 Turkey — Black Bursa" },
        9: { status: "peak", origin: "🇹🇷 Turkey — Black Bursa" },
        10: { status: "in-season", origin: "🇹🇷 Turkey / 🇬🇷 Greece" }
      }
    },
    {
      id: "passionfruit",
      name: "Passionfruit",
      category: "exotic",
      months: {
        1: { status: "in-season", origin: "🇨🇴 Colombia / 🇿🇦 South Africa" },
        2: { status: "peak", origin: "🇿🇦 South Africa / 🇰🇪 Kenya" },
        3: { status: "peak", origin: "🇿🇦 South Africa / 🇰🇪 Kenya" },
        7: { status: "in-season", origin: "🇨🇴 Colombia / 🇻🇳 Vietnam" },
        8: { status: "in-season", origin: "🇨🇴 Colombia / 🇻🇳 Vietnam" },
        12: { status: "in-season", origin: "🇨🇴 Colombia / 🇿🇦 South Africa" }
      }
    },
    {
      id: "blood-oranges",
      name: "Blood Oranges",
      category: "citrus",
      months: {
        1: { status: "peak", origin: "🇮🇹 Sicily — Tarocco / Moro" },
        2: { status: "peak", origin: "🇮🇹 Sicily — Tarocco / Moro" },
        3: { status: "peak", origin: "🇮🇹 Sicily — Sanguinello" },
        12: { status: "in-season", origin: "🇮🇹 Sicily — Early Moro" }
      }
    },
    {
      id: "clementines",
      name: "Clementines & Easy Peelers",
      category: "citrus",
      months: {
        1: { status: "peak", origin: "🇪🇸 Spain / 🇲🇦 Morocco" },
        2: { status: "in-season", origin: "🇪🇸 Spain — Nadorcott" },
        11: { status: "peak", origin: "🇪🇸 Spain — Leafy clementines" },
        12: { status: "peak", origin: "🇪🇸 Spain — Peak sweetness" }
      }
    },
    {
      id: "stone-fruit",
      name: "Peaches & Nectarines",
      category: "citrus",
      months: {
        6: { status: "in-season", origin: "🇪🇸 Spain" },
        7: { status: "peak", origin: "🇪🇸 Spain / 🇮🇹 Italy" },
        8: { status: "peak", origin: "🇪🇸 Spain / 🇮🇹 Italy" },
        9: { status: "in-season", origin: "🇪🇸 Spain" }
      }
    },
    {
      id: "grapes",
      name: "Grapes",
      category: "citrus",
      months: {
        1: { status: "peak", origin: "🇿🇦 South Africa / 🇵🇪 Peru" },
        2: { status: "peak", origin: "🇿🇦 South Africa / 🇵🇪 Peru" },
        8: { status: "in-season", origin: "🇪🇸 Spain / 🇮🇹 Italy" },
        9: { status: "peak", origin: "🇪🇸 Spain / 🇮🇹 Italy" },
        10: { status: "in-season", origin: "🇪🇸 Spain" },
        12: { status: "in-season", origin: "🇿🇦 South Africa / 🇵🇪 Peru" }
      }
    },
    {
      id: "cherries",
      name: "Cherries",
      category: "citrus",
      months: {
        6: { status: "peak", origin: "🇬🇧 UK / 🇪🇸 Spain" },
        7: { status: "peak", origin: "🇬🇧 UK — Peak window" },
        12: { status: "in-season", origin: "🇨🇱 Chile" }
      }
    },
    {
      id: "avocados",
      name: "Hass Avocados",
      category: "everyday",
      months: {
        1: { status: "peak", origin: "🇪🇸 Spain / 🇮🇱 Israel" },
        2: { status: "peak", origin: "🇪🇸 Spain / 🇲🇦 Morocco" },
        3: { status: "in-season", origin: "🇪🇸 Spain / 🇲🇦 Morocco" },
        4: { status: "in-season", origin: "🇵🇪 Peru" },
        5: { status: "peak", origin: "🇵🇪 Peru / 🇿🇦 South Africa" },
        6: { status: "peak", origin: "🇵🇪 Peru / 🇿🇦 South Africa" },
        7: { status: "peak", origin: "🇵🇪 Peru / 🇿🇦 South Africa" },
        8: { status: "in-season", origin: "🇵🇪 Peru / 🇿🇦 South Africa" },
        9: { status: "in-season", origin: "🇨🇱 Chile / 🇨🇴 Colombia" },
        10: { status: "in-season", origin: "🇨🇱 Chile / 🇲🇽 Mexico" },
        11: { status: "in-season", origin: "🇪🇸 Spain / 🇨🇱 Chile" },
        12: { status: "peak", origin: "🇪🇸 Spain / 🇮🇱 Israel" }
      }
    },
    {
      id: "vine-tomatoes",
      name: "Vine Tomatoes",
      category: "everyday",
      months: {
        1: { status: "in-season", origin: "🇪🇸 Spain / 🇲🇦 Morocco" },
        2: { status: "in-season", origin: "🇪🇸 Spain / 🇲🇦 Morocco" },
        3: { status: "in-season", origin: "🇪🇸 Spain" },
        4: { status: "in-season", origin: "🇳🇱 Netherlands / 🇬🇧 UK" },
        5: { status: "in-season", origin: "🇬🇧 Isle of Wight / UK" },
        6: { status: "peak", origin: "🇬🇧 UK" },
        7: { status: "peak", origin: "🇬🇧 UK" },
        8: { status: "peak", origin: "🇬🇧 UK" },
        9: { status: "peak", origin: "🇬🇧 UK" },
        10: { status: "in-season", origin: "🇬🇧 UK / 🇪🇸 Spain" },
        11: { status: "in-season", origin: "🇪🇸 Spain / 🇲🇦 Morocco" },
        12: { status: "in-season", origin: "🇪🇸 Spain / 🇲🇦 Morocco" }
      }
    },
    {
      id: "peppers",
      name: "Sweet Peppers",
      category: "everyday",
      months: {
        1: { status: "in-season", origin: "🇪🇸 Spain" },
        2: { status: "in-season", origin: "🇪🇸 Spain" },
        5: { status: "in-season", origin: "🇳🇱 Netherlands / 🇪🇸 Spain" },
        6: { status: "peak", origin: "🇳🇱 Netherlands / 🇬🇧 UK" },
        7: { status: "peak", origin: "🇳🇱 Netherlands / 🇬🇧 UK" },
        8: { status: "peak", origin: "🇳🇱 Netherlands / 🇬🇧 UK" },
        9: { status: "in-season", origin: "🇪🇸 Spain / 🇳🇱 Netherlands" },
        12: { status: "in-season", origin: "🇪🇸 Spain" }
      }
    },
    {
      id: "sweet-potatoes",
      name: "Sweet Potatoes",
      category: "everyday",
      months: {
        1: { status: "in-season", origin: "🇺🇸 USA / 🇪🇸 Spain" },
        2: { status: "in-season", origin: "🇺🇸 USA / 🇪🇸 Spain" },
        3: { status: "in-season", origin: "🇺🇸 USA / 🇪🇬 Egypt" },
        4: { status: "in-season", origin: "🇺🇸 USA" },
        5: { status: "in-season", origin: "🇺🇸 USA" },
        6: { status: "in-season", origin: "🇺🇸 USA" },
        7: { status: "in-season", origin: "🇪🇬 Egypt / 🇺🇸 USA" },
        8: { status: "peak", origin: "🇪🇬 Egypt" },
        9: { status: "peak", origin: "🇪🇬 Egypt / 🇪🇸 Spain" },
        10: { status: "peak", origin: "🇪🇸 Spain / 🇺🇸 USA" },
        11: { status: "peak", origin: "🇺🇸 USA / 🇪🇸 Spain" },
        12: { status: "peak", origin: "🇺🇸 USA / 🇪🇸 Spain" }
      }
    }
  ]
};