import express from 'express';
import { userData } from '../controller/userController.js';
import authMiddleware from '../middleware/authmiddleware.js';
const userRouter = express.Router();
userRouter.get('/data', authMiddleware, userData);
export default userRouter;
