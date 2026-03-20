// src/index.js
// Punto de entrada del servidor Express + Supabase

require('dotenv').config();
const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const rateLimit = require('express-rate-limit');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Seguridad ──────────────────────────────────────────────
app.use(helmet());

app.set('trust proxy', 1); // confía solo en el primer proxy

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting — más estricto en auth
app.use('/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' }
}));

app.use(rateLimit({ windowMs: 60 * 1000, max: 100 }));

// ── Parsers ────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));

// ── Rutas ──────────────────────────────────────────────────
app.use('/auth',      require('./routes/auth'));
app.use('/user',      require('./routes/user'));
app.use('/agenda',    require('./routes/agenda'));
app.use('/passwords', require('./routes/passwords'));

app.get('/health', (req, res) => res.json({ status: 'ok', db: 'supabase' }));

// ── 404 & Error handler ────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

app.use((err, req, res, next) => {
  console.error('Error no manejado:', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`🚀 SecureHub backend corriendo en http://localhost:${PORT}`);
  console.log(`   Base de datos: Supabase (PostgreSQL)`);
  console.log(`   Entorno: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
