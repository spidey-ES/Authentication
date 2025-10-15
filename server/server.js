import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDb from './config/mongodb.js';
import authRouter from './routes/authroutes.js';
import userRouter from './routes/userroute.js';
// import userRouter from './routes/userroutes.js';

const app = express();
const port = process.env.PORT || 4000;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// CORS setup
app.use(
  cors({
    credentials: true,
    origin:
      process.env.NODE_ENV === 'production'
        ? process.env.CLIENT_URL
        : 'http://localhost:3000',
  })
);

// Connect DB
connectDb();

// Routes
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);

// app.use('/api/user', userRouter);

// Start Server
app.listen(port, () => {
  console.log(` your port is running on ${port}`);
});
