const mongoose = require("mongoose");

mongoose.set("strictQuery", true);

async function stop() {
  await mongoose.connect("mongodb://127.0.0.1:27119/admin", { serverSelectionTimeoutMS: 3000 });
  const admin = mongoose.connection.db.admin();
  const { parsed } = await admin.command({ getCmdLineOpts: 1 });
  const path = require("path");
  if (path.resolve(parsed.storage.dbPath) !== path.resolve(__dirname, "../.local/db")) {
    throw new Error("Unexpected MongoDB data folder");
  }
  try {
    await admin.command({ shutdown: 1 });
  } catch (err) {
    if (err.name !== "MongoNetworkError") throw err;
  }
}

stop().catch(err => {
  console.error(err);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
