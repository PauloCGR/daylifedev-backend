// src/controllers/agendaController.js
// CRUD de pendientes usando Supabase

const { validationResult } = require('express-validator');
const supabase = require('../config/supabase');
const { format, startOfMonth, endOfMonth } = require('date-fns');

// ============================================
// GET /agenda?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD
// Default: mes actual
// ============================================
async function getItems(req, res) {
  try {
    const userId = req.user.id;
    let { date_from, date_to } = req.query;

    // Default: mes actual
    if (!date_from || !date_to) {
      const now = new Date();
      date_from = format(startOfMonth(now), 'yyyy-MM-dd');
      date_to   = format(endOfMonth(now),   'yyyy-MM-dd');
    }

    const { data: items, error } = await supabase
      .from('agenda')
      .select('*')
      .eq('user_id', userId)
      .gte('date', date_from)
      .lte('date', date_to)
      .order('date', { ascending: true })
      .order('completed', { ascending: true });

    if (error) throw error;

    return res.json({ items, date_from, date_to });
  } catch (err) {
    console.error('Error obteniendo agenda:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// POST /agenda
// ============================================
async function createItem(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { title, description, date } = req.body;

  try {
    const { data: item, error } = await supabase
      .from('agenda')
      .insert({
        user_id: req.user.id,
        title: title.trim(),
        description: description?.trim() || null,
        date
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({ message: 'Pendiente creado', item });
  } catch (err) {
    console.error('Error creando pendiente:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// PUT /agenda/:id
// ============================================
async function updateItem(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { title, description, date, completed } = req.body;

  try {
    // Verificar que el pendiente pertenece al usuario autenticado
    const { data: existing, error: findError } = await supabase
      .from('agenda')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (findError) throw findError;
    if (!existing) return res.status(404).json({ error: 'Pendiente no encontrado' });

    // Solo actualizar campos enviados
    const updates = {};
    if (title       !== undefined) updates.title       = title.trim();
    if (description !== undefined) updates.description = description?.trim() || null;
    if (date        !== undefined) updates.date        = date;
    if (completed   !== undefined) updates.completed   = completed;

    const { data: updated, error: updateError } = await supabase
      .from('agenda')
      .update(updates)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (updateError) throw updateError;

    return res.json({ message: 'Pendiente actualizado', item: updated });
  } catch (err) {
    console.error('Error actualizando pendiente:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// DELETE /agenda/:id
// ============================================
async function deleteItem(req, res) {
  const { id } = req.params;

  try {
    // Verificar ownership antes de eliminar
    const { data: existing } = await supabase
      .from('agenda')
      .select('id')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (!existing) return res.status(404).json({ error: 'Pendiente no encontrado' });

    const { error } = await supabase
      .from('agenda')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) throw error;

    return res.json({ message: 'Pendiente eliminado' });
  } catch (err) {
    console.error('Error eliminando pendiente:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

module.exports = { getItems, createItem, updateItem, deleteItem };
