// src/routes/agenda.js
const express = require('express');
const { body } = require('express-validator');
const { getItems, createItem, updateItem, deleteItem } = require('../controllers/agendaController');
const auth = require('../middleware/auth');
const router = express.Router();

router.use(auth);

const itemValidations = [
  body('title').trim().notEmpty().withMessage('El título es requerido'),
  body('date').isDate().withMessage('Fecha inválida (YYYY-MM-DD)')
];

router.get('/',     getItems);
router.post('/',    itemValidations, createItem);
router.put('/:id',  itemValidations, updateItem);
router.delete('/:id', deleteItem);

module.exports = router;
