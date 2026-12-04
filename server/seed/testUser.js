import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";

const testUser = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");

  // Clean slate before creating the test user
  await User.deleteMany({ email: "test@kadak.com" });

  // 1. Create a user → password gets hashed by pre("save") hook, email becomes lowercase
  const user = await User.create({
    name: "Test User",
    email: "Test@Kadak.com",
    password: "chai123456",
  });
  console.log("1. Created user:", user.name, "|", user.email, "| role:", user.role);

  // 2. Normal find → password should be hidden (select: false)
  const found = await User.findById(user._id);
  console.log("2. Password visible in normal find?", found.password); // undefined

  // 3. Explicit select("+password") → returns bcrypt hash
  const withPass = await User.findById(user._id).select("+password");
  console.log("3. Stored password hash:", withPass.password);

  // 4. Test comparePassword with right and wrong passwords
  console.log("4a. Correct password match?", await withPass.comparePassword("chai1234")); // true
  console.log("4b. Wrong password match?", await withPass.comparePassword("coffee999")); // false

  // 5. Update only name → pre("save") must NOT re-hash the password
  const oldHash = withPass.password;
  withPass.name = "Renamed User";
  await withPass.save();
  console.log("5. Hash unchanged after name update?", withPass.password === oldHash); // true

  // 6. Duplicate email → should fail with MongoDB error code 11000
  try {
    await User.create({
      name: "Copy User",
      email: "test@kadak.com",
      password: "abc12345",
    });
    console.log("6. Duplicate was allowed (unexpected)");
  } catch (err) {
    console.log("6. Duplicate blocked with code:", err.code); // 11000
  }

  await mongoose.disconnect();
};

testUser();
