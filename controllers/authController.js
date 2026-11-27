import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../config/config.js';
import { HttpError } from './httpError.js';
import { userModel } from '../models/userModel.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegistration(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 100) {
    errors.push('name deve conter entre 2 e 100 caracteres.');
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    errors.push('email deve ser válido.');
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    errors.push('password deve conter ao menos 8 caracteres e no máximo 72 bytes.');
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Dados de cadastro inválidos.', errors);
  }

  return { name, email, password };
}

function validateCredentials(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    throw new HttpError(400, 'email e password são obrigatórios.');
  }

  return { email, password };
}

export async function register(req, res) {
  const { name, email, password } = validateRegistration(req.body ?? {});
  const existingUser = await userModel.findByEmail(email);

  if (existingUser) {
    throw new HttpError(409, 'Já existe uma conta com este email.');
  }

  const user = {
    id: randomUUID(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    createdAt: new Date().toISOString(),
  };

  const createdUser = await userModel.create(user);
  if (!createdUser) {
    throw new HttpError(409, 'Já existe uma conta com este email.');
  }

  res.status(201).json({
    message: 'Usuário cadastrado com sucesso.',
    user: { id: user.id, name: user.name, email: user.email },
  });
}

export async function login(req, res) {
  const { email, password } = validateCredentials(req.body ?? {});
  const user = await userModel.findByEmail(email);

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email ou senha inválidos.');
  }

  const token = jwt.sign({ sub: user.id }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  res.status(200).json({
    token,
    tokenType: 'Bearer',
    expiresIn: config.jwtExpiresIn,
    user: { id: user.id, name: user.name, email: user.email },
  });
}
