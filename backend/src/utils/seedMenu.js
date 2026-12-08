require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const InventoryItem = require("../models/InventoryItem");
const PizzaVariety = require("../models/PizzaVariety");

// name, extra price, starting stock
const BASES = [
  ["Thin Crust", 50, 50],
  ["Classic Hand-Tossed", 0, 50],
  ["Wheat Thin Crust", 80, 40],
  ["Multigrain Thin Crust", 60, 35],
  ["Cheese Burst", 100, 40],
  ["Stuffed Crust", 70, 30],
  ["Gluten-Free", 60, 20],
  ["Neapolitan", 70, 30],
];

const SAUCES = [
  ["Classic Tomato", 0, 100],
  ["Pink Sauce", 0, 100],
  ["Peri Peri", 0, 100],
  ["BBQ", 10, 100],
  ["Schezwan", 15, 100],
  ["Pesto", 20, 50],
  ["Alfredo", 20, 50],
  ["Makhani", 20, 40],
];

const CHEESES = [
  ["Mozzarella", 0, 70],
  ["Cheddar Blend", 20, 60],
  ["Parmesan", 30, 40],
  ["Extra Mozzarella (Double Cheese)", 50, 50],
  ["Vegan Cheese", 40, 30],
  ["Four Cheese Blend", 55, 45],
];

const VEGETABLES = [
  ["Onion", 10, 80],
  ["Capsicum", 10, 80],
  ["Tomato", 10, 70],
  ["Corn", 15, 70],
  ["Mushroom", 20, 60],
  ["Jalapeno", 15, 60],
  ["Black Olives", 25, 50],
  ["Paneer", 35, 50],
  ["Red Paprika", 15, 65],
];

const DIPS = [
  ["Cheese Dip", 49, 100],
  ["Garlic Dip", 39, 100],
  ["Peri Peri Dip", 39, 100],
  ["Tandoori Mayo Dip", 45, 100],
  ["Jalapeno Cheese Dip", 55, 100],
  ["Test Dip", 2, 5],
];

async function upsertItem(category, name, price, stock) {
  return InventoryItem.findOneAndUpdate(
    { category, name },
    { $setOnInsert: { category, name, price, stock, lowStockThreshold: 20 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

async function run() {
  await connectDB();

  const baseDocs = await Promise.all(
    BASES.map(([n, p, s]) => upsertItem("base", n, p, s)),
  );
  const sauceDocs = await Promise.all(
    SAUCES.map(([n, p, s]) => upsertItem("sauce", n, p, s)),
  );
  const cheeseDocs = await Promise.all(
    CHEESES.map(([n, p, s]) => upsertItem("cheese", n, p, s)),
  );
  const vegDocs = await Promise.all(
    VEGETABLES.map(([n, p, s]) => upsertItem("vegetable", n, p, s)),
  );
  const dipDocs = await Promise.all(
    DIPS.map(([n, p, s]) => upsertItem("dip", n, p, s)),
  );

  console.log(
    `Seeded ${baseDocs.length} bases, ${sauceDocs.length} sauces, ${cheeseDocs.length} cheeses, ${vegDocs.length} vegetables, ${dipDocs.length} dips`,
  );

  const findByName = (docs, name) => docs.find((d) => d.name === name);

  const varieties = [
    {
      name: "Margherita",
      description:
        "Classic tomato, mozzarella and fresh basil - the one every pizza place has to get right.",
      imageUrl:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=70&auto=format&fit=crop",
      basePrice: 219,
      base: findByName(baseDocs, "Classic Hand-Tossed")._id,
      sauce: findByName(sauceDocs, "Classic Tomato")._id,
      cheese: findByName(cheeseDocs, "Mozzarella")._id,
      vegetables: [],
    },
    {
      name: "Farmhouse",
      description: "Loaded with onion, capsicum, mushroom and corn.",
      imageUrl:
        "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=600&q=70&auto=format&fit=crop",
      basePrice: 349,
      base: findByName(baseDocs, "Classic Hand-Tossed")._id,
      sauce: findByName(sauceDocs, "Classic Tomato")._id,
      cheese: findByName(cheeseDocs, "Mozzarella")._id,
      vegetables: [
        findByName(vegDocs, "Onion")._id,
        findByName(vegDocs, "Capsicum")._id,
        findByName(vegDocs, "Mushroom")._id,
        findByName(vegDocs, "Corn")._id,
      ],
    },
    {
      name: "Peri Peri Paneer",
      description:
        "Spicy peri peri sauce with paneer and jalapeno, on a cheese-burst base.",
      imageUrl:
        "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=600&q=70&auto=format&fit=crop",
      basePrice: 399,
      base: findByName(baseDocs, "Cheese Burst")._id,
      sauce: findByName(sauceDocs, "Peri Peri")._id,
      cheese: findByName(cheeseDocs, "Cheddar Blend")._id,
      vegetables: [
        findByName(vegDocs, "Paneer")._id,
        findByName(vegDocs, "Jalapeno")._id,
      ],
    },
    {
      name: "Cheese Lover's",
      description:
        "Double mozzarella on a cheese-burst base - for people who think the cheese pull is the whole point.",
      imageUrl:
        "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=70&auto=format&fit=crop",
      basePrice: 359,
      base: findByName(baseDocs, "Cheese Burst")._id,
      sauce: findByName(sauceDocs, "Classic Tomato")._id,
      cheese: findByName(cheeseDocs, "Extra Mozzarella (Double Cheese)")._id,
      vegetables: [],
    },
    {
      name: "Mexican Wave",
      description:
        "Schezwan sauce, cheddar, jalapeno, capsicum, onion and black olives on a stuffed crust.",
      imageUrl:
        "https://images.unsplash.com/photo-1552539618-7eec9b4d1796?w=600&q=70&auto=format&fit=crop",
      basePrice: 429,
      base: findByName(baseDocs, "Stuffed Crust")._id,
      sauce: findByName(sauceDocs, "Schezwan")._id,
      cheese: findByName(cheeseDocs, "Cheddar Blend")._id,
      vegetables: [
        findByName(vegDocs, "Jalapeno")._id,
        findByName(vegDocs, "Capsicum")._id,
        findByName(vegDocs, "Onion")._id,
        findByName(vegDocs, "Black Olives")._id,
      ],
    },
    {
      name: "Paneer Tikka",
      description:
        "BBQ sauce, cheddar, paneer, onion and capsicum - tandoori flavours on a pizza base.",
      imageUrl:
        "https://images.unsplash.com/photo-1548365328-9f547fb09530?w=600&q=70&auto=format&fit=crop",
      basePrice: 389,
      base: findByName(baseDocs, "Classic Hand-Tossed")._id,
      sauce: findByName(sauceDocs, "BBQ")._id,
      cheese: findByName(cheeseDocs, "Cheddar Blend")._id,
      vegetables: [
        findByName(vegDocs, "Paneer")._id,
        findByName(vegDocs, "Onion")._id,
        findByName(vegDocs, "Capsicum")._id,
      ],
    },
    {
      name: "Garden Fresh",
      description:
        "Pesto, mozzarella, tomato, onion, capsicum and black olives on a multigrain base - the lighter option.",
      imageUrl:
        "https://images.unsplash.com/photo-1511689660979-10d2b1aada49?w=600&q=70&auto=format&fit=crop",
      basePrice: 359,
      base: findByName(baseDocs, "Multigrain Thin Crust")._id,
      sauce: findByName(sauceDocs, "Pesto")._id,
      cheese: findByName(cheeseDocs, "Mozzarella")._id,
      vegetables: [
        findByName(vegDocs, "Tomato")._id,
        findByName(vegDocs, "Onion")._id,
        findByName(vegDocs, "Capsicum")._id,
        findByName(vegDocs, "Black Olives")._id,
      ],
    },
    {
      name: "Test",
      description:
        "Classic tomato, mozzarella and fresh basil - the one every pizza place has to get right.",
      imageUrl:
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=70&auto=format&fit=crop",
      basePrice: 5,
      base: findByName(baseDocs, "Classic Hand-Tossed")._id,
      sauce: findByName(sauceDocs, "Classic Tomato")._id,
      cheese: findByName(cheeseDocs, "Mozzarella")._id,
      vegetables: [],
    },
  ];

  for (const v of varieties) {
    await PizzaVariety.findOneAndUpdate({ name: v.name }, v, {
      upsert: true,
      new: true,
    });
  }
  console.log(`Seeded ${varieties.length} pizza varieties`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
