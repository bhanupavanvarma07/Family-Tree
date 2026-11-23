import mongoose from 'mongoose';

export async function connectDB() {
  try {
    const uri = process.env.MONGO_URI;

    if (!uri) {
      throw new Error('MONGO_URI is missing from server/.env');
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log('MongoDB Connected Successfully!');
    console.log(`Host: ${conn.connection.host}`);
    console.log(`Database: ${conn.connection.name}`);

    return true;
  } catch (error) {
    // Redact credentials from error message if present in URI
    const safeError = (error.message || '').replace(/:([^@]+)@/, ':***@');
    console.error(`MongoDB Connection Failed: ${safeError}`);
    throw error;
  }
}
