import bcrypt from "bcryptjs";
import { User } from "../models/User.js";

const demoUsers = [
  {
    firstName: "Demo",
    middleName: "",
    lastName: "User",
    name: "Demo User",
    email: "demo@smartauth.com",
    phone: "9876543210",
    password: "demo123",
    role: "user",
  },
  {
    firstName: "Admin",
    middleName: "",
    lastName: "User",
    name: "Admin User",
    email: "zoe.k@example.net",
    phone: "9000000001",
    password: "admin123",
    role: "admin",
  },
];

export async function seedUsers() {
  for (const demoUser of demoUsers) {
    const existing = await User.findOne({ email: demoUser.email });
    if (existing) {
      continue;
    }

    await User.create({
      firstName: demoUser.firstName,
      middleName: demoUser.middleName,
      lastName: demoUser.lastName,
      name: demoUser.name,
      email: demoUser.email,
      phone: demoUser.phone,
      passwordHash: await bcrypt.hash(demoUser.password, 10),
      role: demoUser.role,
    });
  }
}
