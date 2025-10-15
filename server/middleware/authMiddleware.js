import jwt from 'jsonwebtoken';

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies.jwt_token;
    if (!token) {
      return res.status(401).json({
        success: false,
        des: 'User not authorized. Please login.',
      });
    }

    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    req.user = { id: decoded.id };
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      des: error.message,
    });
  }
};

export default authMiddleware;
