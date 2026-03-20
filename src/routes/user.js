// src/routes/user.js
const express = require('express');
const { body } = require('express-validator');
const { getProfile, updateProfile } = require('../controllers/userController');
const auth = require('../middleware/auth');
const router = express.Router();

router.use(auth);

const updateValidations = [
  body('first_name').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío'),
  body('last_name').optional().trim().notEmpty().withMessage('El apellido no puede estar vacío'),
  body('birthdate').optional().isDate().withMessage('Fecha inválida'),
  body('email').optional().isEmail().withMessage('Correo inválido'),
  body('phone').optional().matches(/^[+]?[\d\s\-().]{7,20}$/).withMessage('Teléfono inválido'),
  body('new_password').optional().isLength({ min: 8 }).withMessage('Mínimo 8 caracteres')
];

router.get('/me', getProfile);
router.put('/me', updateValidations, updateProfile);

module.exports = router;
