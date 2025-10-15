import mongoose from 'mongoose';

const connectDb = async () => {
  try {
    await mongoose.connect(`${process.env.DB_URL}/mern-auth`);
    console.log(' your database is connected');
  } catch (error) {
    console.error(' database connection failed:', error.message);
    process.exit(1);
  }
};

export default connectDb;
