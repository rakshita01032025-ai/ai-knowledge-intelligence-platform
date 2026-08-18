const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');
const userRepository = require('../repositories/userRepository');

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

async function register(req, res) {
  const { email, password, name } = req.body;
  const existing = await userRepository.findByEmail(email.toLowerCase());
  if (existing) throw new HttpError(409, 'Email already registered');
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userRepository.create({ email: email.toLowerCase(), passwordHash, name: name || null });
  res.status(201).json({ user, token: signToken(user) });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await userRepository.findByEmail(email.toLowerCase());
  if (!user) throw new HttpError(401, 'Invalid credentials');
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new HttpError(401, 'Invalid credentials');
  res.json({
    user: { id: user.id, email: user.email, name: user.name },
    token: signToken(user)
  });
}

module.exports = { register, login };
