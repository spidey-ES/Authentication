import express from 'express';
import {
  register,
  login,
  logout,
  userOtpGeneration,
  verifyUser,
  isAthunticated,
  forgetOtp,
  verifyForgetOtp,
} from '../controller/authController.js';
import authMiddleware from '../middleware/authmiddleware.js';

const authrouter = express.Router();

authrouter.post('/register', register);
authrouter.post('/login', login);
authrouter.post('/logout', logout);
authrouter.post('/send-verify-otp', authMiddleware, userOtpGeneration);
authrouter.post('/verify-email', authMiddleware, verifyUser);
authrouter.post('/is-auth', authMiddleware, isAthunticated);
authrouter.post('/forgetPass', forgetOtp);
authrouter.post('/verify-forget-otp', verifyForgetOtp);

export default authrouter;
