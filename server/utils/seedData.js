import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import User from '../models/User.js';
import Family from '../models/Family.js';
import FamilyMember from '../models/FamilyMember.js';
import FamilyUnion from '../models/FamilyUnion.js';
import Relationship from '../models/Relationship.js';
import FamilyMembership from '../models/FamilyMembership.js';
import ActivityLog from '../models/ActivityLog.js';
import { connectDB } from '../config/db.js';

export function isDestructiveSeedBlocked(env = process.env) {
  if (env.NODE_ENV === 'production') return true;
  if ((env.MONGO_URI || '').includes('mongodb+srv://')) return true;
  return env.ALLOW_DESTRUCTIVE_SEED !== 'true';
}

export async function seedBenchmarkData() {
  if (isDestructiveSeedBlocked(process.env)) {
    console.error('❌ Refusing to run destructive seedData.js without explicit ALLOW_DESTRUCTIVE_SEED=true on a local/non-Atlas database.');
    process.exit(1);
  }

  const isConnected = await connectDB();
  if (!isConnected) {
    console.warn("⚠️ Skipping seed: No active MongoDB connection.");
    return;
  }

  try {
    console.log("🌱 Cleaning existing database collections and indexes...");
    try {
      await mongoose.connection.collection('familymembers').dropIndexes();
    } catch (e) {}

    await Promise.all([
      User.deleteMany({}),
      Family.deleteMany({}),
      FamilyMember.deleteMany({}),
      FamilyUnion.deleteMany({}),
      Relationship.deleteMany({}),
      FamilyMembership.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);

    console.log("👤 Creating test user...");
    const user = await User.create({
      name: "Bhanu Varma",
      email: "bhanu@example.com",
      password: "password123",
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80",
    });

    console.log("🌳 Creating family tree...");
    const family = await Family.create({
      familyName: "Varma Dynasty",
      description: "Four generations of heritage, branching through historic roots and modern branches.",
      createdBy: user._id,
      defaultLayout: "vertical",
    });

    await FamilyMembership.create({
      familyId: family._id,
      userId: user._id,
      role: "owner",
      status: "active",
    });

    console.log("👥 Inserting 4-generation benchmark members...");
    // Gen 1
    const ramesh = await FamilyMember.create({
      familyId: family._id,
      firstName: "Ramesh",
      lastName: "Varma",
      gender: "male",
      isAlive: false,
      dateOfBirth: { year: 1925, month: null, day: null, isApproximated: true },
      dateOfDeath: { year: 1998, month: 11, day: 14, isApproximated: false },
      generation: 1,
      occupation: "Textile Merchant & Landowner",
      location: "Varanasi, India",
      bio: "Founding patriarch of the modern Varma textile trade.",
      profileImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80",
    });

    const sita = await FamilyMember.create({
      familyId: family._id,
      firstName: "Sita",
      lastName: "Devi",
      gender: "female",
      isAlive: false,
      dateOfBirth: { year: 1928, month: 4, day: 10, isApproximated: false },
      dateOfDeath: { year: 2005, month: 8, day: 22, isApproximated: false },
      generation: 1,
      occupation: "Classical Vocalist",
      location: "Varanasi, India",
      bio: "Matriarch celebrated for Hindustani classical music.",
      profileImage: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80",
    });

    // Gen 2
    const suresh = await FamilyMember.create({
      familyId: family._id,
      firstName: "Suresh",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1950, month: 7, day: 15, isApproximated: false },
      generation: 2,
      occupation: "Senior Civil Engineer (Retired)",
      location: "New Delhi, India",
      bio: "Served 35 years in railway infrastructure.",
      profileImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
    });

    const sunita = await FamilyMember.create({
      familyId: family._id,
      firstName: "Sunita",
      lastName: "Rao",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1952, month: 2, day: 18, isApproximated: false },
      generation: 2,
      occupation: "Professor of Literature",
      location: "Bengaluru, India",
      bio: "First spouse of Suresh.",
      profileImage: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80",
    });

    const anita = await FamilyMember.create({
      familyId: family._id,
      firstName: "Anita",
      lastName: "Sharma",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1958, month: 10, day: 5, isApproximated: false },
      generation: 2,
      occupation: "Botanist & Landscape Designer",
      location: "New Delhi, India",
      bio: "Second spouse of Suresh; married in 1982 in Shimla.",
      profileImage: "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=300&q=80",
    });

    const kavita = await FamilyMember.create({
      familyId: family._id,
      firstName: "Kavita",
      lastName: "Varma",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1955, month: 12, day: 3, isApproximated: false },
      generation: 2,
      occupation: "Investigative Journalist",
      location: "Mumbai, India",
      bio: "Proud single mother who raised Rahul.",
      profileImage: "https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=300&q=80",
    });

    // Gen 3
    const priya = await FamilyMember.create({
      familyId: family._id,
      firstName: "Priya",
      lastName: "Varma-Nair",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1975, month: 6, day: 20, isApproximated: false },
      generation: 3,
      occupation: "Cardiologist",
      location: "London, UK",
      profileImage: "https://images.unsplash.com/photo-1594824813628-9842c67d3077?auto=format&fit=crop&w=300&q=80",
    });

    const rajesh = await FamilyMember.create({
      familyId: family._id,
      firstName: "Rajesh",
      lastName: "Nair",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1973, month: 3, day: 12, isApproximated: false },
      generation: 3,
      occupation: "Fintech Architect",
      location: "London, UK",
      profileImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80",
    });

    const vikram = await FamilyMember.create({
      familyId: family._id,
      firstName: "Vikram",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1983, month: 9, day: 8, isApproximated: false },
      generation: 3,
      occupation: "Engineering Director",
      location: "San Francisco, USA",
      profileImage: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80",
    });

    const meera = await FamilyMember.create({
      familyId: family._id,
      firstName: "Meera",
      lastName: "Patel",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 1985, month: 5, day: 19, isApproximated: false },
      generation: 3,
      occupation: "Architect",
      location: "San Francisco, USA",
      profileImage: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
    });

    const rahul = await FamilyMember.create({
      familyId: family._id,
      firstName: "Rahul",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 1980, month: 11, day: 29, isApproximated: false },
      generation: 3,
      occupation: "Documentary Filmmaker",
      location: "Berlin, Germany",
      profileImage: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=300&q=80",
    });

    // Gen 4
    const maya = await FamilyMember.create({
      familyId: family._id,
      firstName: "Maya",
      lastName: "Nair",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 2005, month: 8, day: 14, isApproximated: false },
      generation: 4,
      occupation: "Biomedical Student",
      location: "Oxford, UK",
      profileImage: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80",
    });

    const arjun = await FamilyMember.create({
      familyId: family._id,
      firstName: "Arjun",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 2014, month: 1, day: 25, isApproximated: false },
      generation: 4,
      occupation: "Student",
      location: "San Francisco, USA",
      profileImage: "https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?auto=format&fit=crop&w=300&q=80",
    });

    const aanya = await FamilyMember.create({
      familyId: family._id,
      firstName: "Aanya",
      lastName: "Varma",
      gender: "female",
      isAlive: true,
      dateOfBirth: { year: 2016, month: 6, day: 10, isApproximated: false },
      generation: 4,
      occupation: "Student",
      location: "San Francisco, USA",
      profileImage: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=300&q=80",
    });

    const kian = await FamilyMember.create({
      familyId: family._id,
      userId: user._id, // Claimed profile!
      firstName: "Kian",
      lastName: "Varma",
      gender: "male",
      isAlive: true,
      dateOfBirth: { year: 2022, month: 10, day: 4, isApproximated: false },
      generation: 4,
      occupation: "Toddler",
      location: "San Francisco, USA",
      profileImage: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=300&q=80",
    });

    console.log("💍 Creating unions...");
    const u1 = await FamilyUnion.create({
      familyId: family._id,
      partner1Id: ramesh._id,
      partner2Id: sita._id,
      status: "married",
      marriageDate: { year: 1946, month: 5, day: 2, isApproximated: false },
    });

    const u2 = await FamilyUnion.create({
      familyId: family._id,
      partner1Id: suresh._id,
      partner2Id: sunita._id,
      status: "divorced",
      marriageDate: { year: 1974, month: 1, day: 18, isApproximated: false },
      divorceDate: { year: 1979, month: 11, day: 4, isApproximated: false },
    });

    const u3 = await FamilyUnion.create({
      familyId: family._id,
      partner1Id: suresh._id,
      partner2Id: anita._id,
      status: "married",
      marriageDate: { year: 1982, month: 4, day: 22, isApproximated: false },
    });

    const u4 = await FamilyUnion.create({
      familyId: family._id,
      partner1Id: priya._id,
      partner2Id: rajesh._id,
      status: "married",
      marriageDate: { year: 2003, month: 12, day: 15, isApproximated: false },
    });

    const u5 = await FamilyUnion.create({
      familyId: family._id,
      partner1Id: vikram._id,
      partner2Id: meera._id,
      status: "married",
      marriageDate: { year: 2012, month: 11, day: 10, isApproximated: false },
    });

    console.log("🔗 Creating parent-child relationships...");
    await Relationship.create([
      { familyId: family._id, unionId: u1._id, childId: suresh._id, relationshipType: "biological" },
      { familyId: family._id, unionId: u1._id, childId: kavita._id, relationshipType: "biological" },
      { familyId: family._id, unionId: u2._id, childId: priya._id, relationshipType: "biological" },
      { familyId: family._id, unionId: u3._id, childId: vikram._id, relationshipType: "biological" },
      { familyId: family._id, singleParentId: kavita._id, childId: rahul._id, relationshipType: "biological" },
      { familyId: family._id, unionId: u4._id, childId: maya._id, relationshipType: "biological" },
      { familyId: family._id, unionId: u5._id, childId: arjun._id, relationshipType: "adoptive" },
      { familyId: family._id, unionId: u5._id, childId: aanya._id, relationshipType: "biological" },
      { familyId: family._id, unionId: u5._id, childId: kian._id, relationshipType: "biological" },
    ]);

    console.log("✅ Benchmark Seed Successful!");
    console.log(`🔑 Login Email: ${user.email} | Password: password123`);
    console.log(`🆔 Family ID: ${family._id}`);

    process.exit(0);
  } catch (err) {
    console.error("❌ Seed Error:", err);
    process.exit(1);
  }
}

// Execute if run directly from CLI
if (process.argv[1]?.endsWith('seedData.js')) {
  seedBenchmarkData();
}
