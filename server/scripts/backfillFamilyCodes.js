/**
 * Explicit, idempotent migration script to backfill missing Family.familyCode values.
 * Run manually when upgrading legacy databases: `node scripts/backfillFamilyCodes.js`
 * Supports DRY_RUN=true to preview changes without modifying database records.
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Family from '../models/Family.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

async function run() {
  const dryRun = process.env.DRY_RUN === 'true';
  await connectDB();

  const unassigned = await Family.find({
    $or: [{ familyCode: null }, { familyCode: { $exists: false } }, { familyCode: '' }],
  });

  console.log(`Found ${unassigned.length} families without a familyCode.`);
  for (const fam of unassigned) {
    const prefix =
      (fam.familyName || 'FAM')
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 5) || 'FAM';
    const nextCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    if (dryRun) {
      console.log(`[DRY_RUN] Would assign ${nextCode} -> ${fam.familyName} (${fam._id})`);
    } else {
      fam.familyCode = nextCode;
      await fam.save();
      console.log(`Assigned ${nextCode} -> ${fam.familyName} (${fam._id})`);
    }
  }

  await mongoose.connection.close();
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
