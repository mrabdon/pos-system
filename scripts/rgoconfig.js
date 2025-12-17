// Enhanced database setup script with additional sample data
const { MongoClient } = require("mongodb")

const MONGODB_URI = process.env.MONGODB_URI

async function setupDatabase() {
  const client = new MongoClient(MONGODB_URI)

  try {
    await client.connect()
    console.log("Connected to MongoDB")

    const db = client.db()


    // Insert comprehensive sample data
    await insertSampleData(db)

    console.log("Enhanced database setup completed successfully!")
  } catch (error) {
    console.error("Error setting up database:", error)
  } finally {
    await client.close()
  }
}


async function insertSampleData(db) {
  // Insert sample store
  const store = {
    name: "RGO BatState-U",
    address: {
      street: "GCH",
      city: "Batangas",
      state: "BC",
      zipCode: "4200",
      country: "Philippines",
    },
    phone: "+63-1234-1234-12",
    email: "rgo@example.com",
    currency: "PHP",
    timezone: "Asia/SGP",
    printers: [
      {
        name: "Receipt Printer 1",
        type: "receipt",
        connection: "USB001",
        isDefault: true,
      },
    ],
    settings: {
      autoBackup: true,
      lowStockAlerts: true,
      loyaltyProgram: true,
      multiCurrency: false,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const storeResult = await db.collection("stores").insertOne(store)
  console.log("Inserted sample store")

  
  // Insert admin and sample users
  const bcrypt = require("bcryptjs")
  const adminPassword = await bcrypt.hash("admin123", 12)
  const managerPassword = await bcrypt.hash("manager123", 12)
  const cashierPassword = await bcrypt.hash("cashier123", 12)

  const users = [
    {
      name: "System Administrator",
      email: "admin@pos.com",
      password: adminPassword,
      role: "admin",
      storeId: storeResult.insertedId,
      permissions: [{ module: "all", actions: ["create", "read", "update", "delete"] }],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      name: "Store Manager",
      email: "manager@pos.com",
      password: managerPassword,
      role: "manager",
      storeId: storeResult.insertedId,
      permissions: [
        { module: "sales", actions: ["create", "read", "update"] },
        { module: "inventory", actions: ["create", "read", "update"] },
        { module: "customers", actions: ["create", "read", "update"] },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      name: "John Cashier",
      email: "cashier@pos.com",
      password: cashierPassword,
      role: "cashier",
      storeId: storeResult.insertedId,
      permissions: [
        { module: "sales", actions: ["create", "read"] },
        { module: "customers", actions: ["read"] },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]

  await db.collection("users").insertMany(users)
  console.log("Inserted sample users:")
  console.log("- Admin: admin@pos.com / admin123")
  console.log("- Manager: manager@pos.com / manager123")
  console.log("- Cashier: cashier@pos.com / cashier123")

  
  

 

  console.log("\n=== ENHANCED SETUP COMPLETE ===")
  console.log("Login Credentials:")
  console.log("Admin: admin@pos.com / admin123")
  console.log("Manager: manager@pos.com / manager123")
  console.log("Cashier: cashier@pos.com / cashier123")
  console.log("\nDatabase includes:")
  console.log("- 3 user accounts with different roles")
  console.log("- 1 store configuration")
  console.log("\nSystem is ready for use!")
}

// Run the enhanced setup
setupDatabase().catch(console.error)
