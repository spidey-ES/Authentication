import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { promisify } from 'util';
import userModel from '../model/userModel.js';
import transporter from '../config/email.js';
import e from 'express';

const signAsync = promisify(jwt.sign);

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.json({ success: false, message: 'Please fill all details.' });

  try {
    const existingUser = await userModel.findOne({ email });
    if (existingUser)
      return res.json({ success: false, message: 'User already exists.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new userModel({ name, email, password: hashedPassword });
    await user.save();

    const token = await signAsync({ id: user._id }, process.env.SECRET_KEY, {
      expiresIn: '7d',
    });

    res.cookie('jwt_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    await transporter.sendMail({
      from: process.env.SENDER_EMAIL,
      to: email,
      subject: 'Welcome!',
      text: `Hi ${name}, your account has been created successfully.`,
    });

    console.log('Welcome email sent to', email);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ---------------- LOGIN ----------------
export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.json({ success: false, message: 'All fields are required' });

  try {
    const user = await userModel.findOne({ email });
    if (!user)
      return res.status(404).json({
        success: false,
        message: 'User not found please signup first',
      });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.json({ success: false, message: 'Invalid credentials' });

    const token = await signAsync({ id: user._id }, process.env.SECRET_KEY, {
      expiresIn: '1d',
    });

    res.cookie('jwt_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.status(200).json({ success: true, message: 'Login successful' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ---------------- LOGOUT ----------------
export const logout = (req, res) => {
  res.clearCookie('jwt_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
    path: '/',
  });

  return res.json({
    success: true,
    message: 'Logged out successfully',
  });
};
//---------------Otp Verification----------------

export const userOtpGeneration = async (req, res) => {
  const { id } = req.user;
  if (!id)
    return res
      .status(501)
      .json({ success: false, message: 'User isnt authenticated' });
  try {
    const user = await userModel.findById(id);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    const otp = String(Math.floor(100000 + Math.random() * 900000).toString());
    user.verifyOtp = otp;
    const otpExpiry = Date.now() + 10 * 60 * 1000;
    user.verifyOtpExpAt = otpExpiry;
    await user.save();
    const options = {
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: 'Otp for account verification',
      text: `the otp for account verification is ${otp}. It is valid for 10 minutes.`,
    };
    await transporter.sendMail(options);
    console.log('Otp email sent to', user.email);
    return res.status(200).json({
      success: true,
      message: 'Otp sent to your email',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

//--------------verify Otp ----------------

export const verifyUser = async (req, res) => {
  const { id } = req.user;
  const { otp } = req.body;
  if (!id)
    return res
      .status(501)
      .json({ success: false, message: 'User isnt authenticated' });
  if (!otp) {
    return res
      .status(400)
      .json({ success: false, message: 'please enter the otp' });
  }

  try {
    const user = await userModel.findById(id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }
    const match = user.verifyOtp === otp;
    if (!match) {
      return res.status(400).json({ success: false, message: 'Invalid Otp' });
    }
    const isOtpExpired = user.verifyOtpExpAt < Date.now();
    if (isOtpExpired) {
      return res.status(400).json({ success: false, message: 'Otp expired' });
    }
    user.isAccountVerified = true;
    user.verifyOtp = '';
    user.verifyOtpExpAt = 0;
    await user.save();
    return res
      .status(200)
      .json({ success: true, message: 'Account verified successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
//--------------- isAuthenticated ----------------

export const isAthunticated = (req, res) => {
  try {
    res.status(200).json({
      status: 200,
      succes: true,
      des: 'user is Authenticated',
    });
  } catch (error) {
    res.status(501).json({
      status: 500,
      message: error.message,
    });
  }
};

//--------------- Forgot Password ----------------

export const forgetOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(401).json({
      success: false,
      des: 'Please enter your email',
    });
  }

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        des: 'No user found. Please sign up first.',
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = Date.now() + 10 * 60 * 1000; // 10 min

    user.resetOtp = otp;
    user.resetOtpExpiryAt = expiry;
    await user.save();

    console.log('Sending OTP mail to:', user.email, 'OTP:', otp);

    const options = {
      from: process.env.SENDER_EMAIL,
      to: email,
      subject: 'Forgot Password OTP Verification',
      text: `Your password reset OTP is ${otp}. It will expire in 10 minutes.`,
    };

    await transporter.sendMail(options);

    return res.status(200).json({
      success: true,
      des: 'OTP sent successfully to your email.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      des: error.message,
    });
  }
};

// -------------- Verify Forget Password Otp & Reset Password ----------------

export const verifyForgetOtp = async (req, res) => {
  const { email, otp, password } = req.body;
  if (!email || !otp || !password) {
    return res.status(400).json({
      success: false,
      des: 'Please enter all required details',
    });
  }

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        des: 'No user found. Please sign up first.',
      });
    }

    const isOtpMatch = user.resetOtp === otp;
    const isExpired = user.resetOtpExpiryAt < Date.now();

    if (!isOtpMatch) {
      return res.status(400).json({
        success: false,
        des: 'Invalid OTP.',
      });
    }

    if (isExpired) {
      return res.status(400).json({
        success: false,
        des: 'OTP has expired.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;

    user.resetOtp = '';
    user.resetOtpExpiryAt = 0;
    await user.save();

    return res.status(200).json({
      success: true,
      des: 'Your password has been reset successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      des: error.message,
    });
  }
};
