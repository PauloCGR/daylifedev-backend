// src/controllers/authController.js
// Registro e inicio de sesión — usa Supabase como base de datos

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const supabase = require('../config/supabase');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Helper: generar JWT propio (independiente de Supabase Auth)
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// ============================================
// POST /auth/register
// ============================================
async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { first_name, last_name, birthdate, email, phone, username, password } = req.body;

  try {
    // Verificar que email y username no existan
    const { data: existing } = await supabase
      .from('users')
      .select('id, email, username')
      .or(`email.eq.${email.toLowerCase()},username.eq.${username.toLowerCase()}`)
      .maybeSingle();

    if (existing) {
      if (existing.email === email.toLowerCase()) {
        return res.status(409).json({ error: 'El correo electrónico ya está registrado' });
      }
      return res.status(409).json({ error: 'El nombre de usuario ya está en uso' });
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 12);

    // Insertar usuario en Supabase
    const { data: newUser, error } = await supabase
      .from('users')
      .insert({
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        birthdate,
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        username: username.toLowerCase().trim(),
        password: hashedPassword
      })
      .select('id, first_name, last_name, email, username')
      .single();

    if (error) throw error;

    const token = signToken({ id: newUser.id, username: newUser.username, email: newUser.email });

    return res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: newUser
    });
  } catch (err) {
    console.error('Error en registro:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// POST /auth/login
// ============================================
async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { identifier, password } = req.body;

  try {
    // Buscar por email O username
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .or(`email.eq.${identifier.toLowerCase()},username.eq.${identifier.toLowerCase()}`)
      .maybeSingle();

    if (error) throw error;

    if (!user) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const token = signToken({ id: user.id, username: user.username, email: user.email });

    return res.json({
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        birthdate: user.birthdate
      }
    });
  } catch (err) {
    console.error('Error en login:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

module.exports = { register, login };
