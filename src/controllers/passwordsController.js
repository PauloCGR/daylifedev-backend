// src/controllers/passwordsController.js
// Gestor de contraseñas con Supabase + cifrado AES

const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const supabase = require('../config/supabase');
const { encrypt, decrypt } = require('../utils/encryption');

// ============================================
// GET /passwords — Lista sin mostrar contraseñas
// ============================================
async function getPasswords(req, res) {
  try {
    const { data: passwords, error } = await supabase
      .from('passwords')
      .select('id, name, link, created_at, updated_at')  // excluye encrypted_pass
      .eq('user_id', req.user.id)
      .order('name', { ascending: true });

    if (error) throw error;

    return res.json({ passwords });
  } catch (err) {
    console.error('Error obteniendo contraseñas:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// POST /passwords/reveal/:id
// Descifra y devuelve la contraseña — requiere contraseña de cuenta
// ============================================
async function revealPassword(req, res) {
  const { id } = req.params;
  const { account_password } = req.body;

  if (!account_password) {
    return res.status(400).json({ error: 'Se requiere tu contraseña de cuenta' });
  }

  try {
    // Verificar contraseña de la cuenta
    const { data: user } = await supabase
      .from('users')
      .select('password')
      .eq('id', req.user.id)
      .single();

    const match = await bcrypt.compare(account_password, user.password);
    if (!match) {
      return res.status(401).json({ error: 'Contraseña de cuenta incorrecta' });
    }

    // Obtener la entrada del gestor (con encrypted_pass)
    const { data: entry, error } = await supabase
      .from('passwords')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!entry) return res.status(404).json({ error: 'Entrada no encontrada' });

    // Descifrar y devolver
    const plainPassword = decrypt(entry.encrypted_pass);
    return res.json({ password: plainPassword });
  } catch (err) {
    console.error('Error revelando contraseña:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// POST /passwords
// ============================================
async function createPassword(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { name, link, password } = req.body;

  try {
    const encryptedPass = encrypt(password);

    const { data: entry, error } = await supabase
      .from('passwords')
      .insert({
        user_id: req.user.id,
        name: name.trim(),
        link: link?.trim() || null,
        encrypted_pass: encryptedPass
      })
      .select('id, name, link, created_at')
      .single();

    if (error) throw error;

    return res.status(201).json({ message: 'Contraseña guardada', entry });
  } catch (err) {
    console.error('Error creando contraseña:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// PUT /passwords/:id
// ============================================
async function updatePassword(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { name, link, password } = req.body;

  try {
    // Verificar ownership
    const { data: existing, error: findError } = await supabase
      .from('passwords')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (findError) throw findError;
    if (!existing) return res.status(404).json({ error: 'Entrada no encontrada' });

    const updates = {};
    if (name     !== undefined) updates.name           = name.trim();
    if (link     !== undefined) updates.link           = link?.trim() || null;
    if (password)               updates.encrypted_pass = encrypt(password);

    const { data: updated, error: updateError } = await supabase
      .from('passwords')
      .update(updates)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select('id, name, link, created_at, updated_at')
      .single();

    if (updateError) throw updateError;

    return res.json({ message: 'Contraseña actualizada', entry: updated });
  } catch (err) {
    console.error('Error actualizando contraseña:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// DELETE /passwords/:id
// ============================================
async function deletePassword(req, res) {
  const { id } = req.params;

  try {
    const { data: existing } = await supabase
      .from('passwords')
      .select('id')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (!existing) return res.status(404).json({ error: 'Entrada no encontrada' });

    const { error } = await supabase
      .from('passwords')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) throw error;

    return res.json({ message: 'Entrada eliminada' });
  } catch (err) {
    console.error('Error eliminando contraseña:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

module.exports = { getPasswords, revealPassword, createPassword, updatePassword, deletePassword };
