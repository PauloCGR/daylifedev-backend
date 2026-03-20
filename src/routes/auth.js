// src/routes/auth.js
const express = require('express');
const { body } = require('express-validator');
const { register, login } = require('../controllers/authController');
const router = express.Router();

const registerValidations = [
  body('first_name').trim().notEmpty().withMessage('El nombre es requerido'),
  body('last_name').trim().notEmpty().withMessage('El apellido es requerido'),
  body('birthdate').isDate().withMessage('Fecha de nacimiento inválida'),
  body('email').isEmail().withMessage('Correo electrónico inválido'),
  body('phone').trim().matches(/^[+]?[\d\s\-().]{7,20}$/).withMessage('Teléfono inválido'),
  body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Usuario: 3-30 caracteres')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Solo letras, números y guiones bajos'),
  body('password').isLength({ min: 8 }).withMessage('Contraseña: mínimo 8 caracteres')
];

const loginValidations = [
  body('identifier').trim().notEmpty().withMessage('Usuario o correo requerido'),
  body('password').notEmpty().withMessage('Contraseña requerida')
];

router.post('/register', registerValidations, register);
router.post('/login', loginValidations, login);

module.exports = router;
