// src/routes/passwords.js
const express = require('express');
const { body } = require('express-validator');
const {
  getPasswords, revealPassword, createPassword, updatePassword, deletePassword
} = require('../controllers/passwordsController');
const auth = require('../middleware/auth');
const router = express.Router();

router.use(auth);

const createValidations = [
  body('name').trim().notEmpty().withMessage('El nombre es requerido'),
  body('password').notEmpty().withMessage('La contraseña es requerida')
];

const updateValidations = [
  body('name').optional().trim().notEmpty().withMessage('El nombre no puede estar vacío')
];

router.get('/',            getPasswords);
router.post('/reveal/:id', revealPassword);
router.post('/',           createValidations,  createPassword);
router.put('/:id',         updateValidations,  updatePassword);
router.delete('/:id',      deletePassword);

module.exports = router;
