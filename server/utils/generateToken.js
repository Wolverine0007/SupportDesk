const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || /^your_|placeholder/i.test(secret.trim())) {
    throw new Error(
      'JWT_SECRET is missing or still set to a placeholder. Configure a strong random secret in server/.env.'
    );
  }
  return secret;
};

const generateToken = (userId, role) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: userId, role }, getJwtSecret(), { expiresIn });
};

const verifyToken = (token) => jwt.verify(token, getJwtSecret());

module.exports = { generateToken, verifyToken, getJwtSecret };
