// src/controllers/userController.js
// Perfil de usuario — consulta y actualización vía Supabase

const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const supabase = require('../config/supabase');

// ============================================
// GET /user/me
// ============================================
async function getProfile(req, res) {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, first_name, last_name, birthdate, email, phone, username, created_at')
      .eq('id', req.user.id)
      .single();

    if (error || !user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    return res.json({ user });
  } catch (err) {
    console.error('Error obteniendo perfil:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// ============================================
// PUT /user/me
// ============================================
async function updateProfile(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { first_name, last_name, birthdate, email, phone, new_password, current_password } = req.body;

  try {
    // Obtener usuario actual (necesitamos el hash para verificar contraseña)
    const { data: user, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (fetchError || !user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Verificar contraseña actual si se quiere cambiar
    let hashedPassword = user.password;
    if (new_password) {
      if (!current_password) {
        return res.status(400).json({ error: 'Se requiere la contraseña actual para cambiarla' });
      }
      const match = await bcrypt.compare(current_password, user.password);
      if (!match) {
        return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
      }
      hashedPassword = await bcrypt.hash(new_password, 12);
    }

    // Verificar que el nuevo email no esté en uso por otro usuario
    if (email && email.toLowerCase() !== user.email) {
      const { data: emailTaken } = await supabase
        .from('users')
        .select('id')
        .eq('email', email.toLowerCase())
        .neq('id', req.user.id)
        .maybeSingle();

      if (emailTaken) {
        return res.status(409).json({ error: 'El correo electrónico ya está en uso' });
      }
    }

    // Construir objeto de actualización solo con campos enviados
    const updates = {
      first_name: first_name?.trim() || user.first_name,
      last_name:  last_name?.trim()  || user.last_name,
      birthdate:  birthdate          || user.birthdate,
      email:      email?.toLowerCase().trim() || user.email,
      phone:      phone?.trim()      || user.phone,
      password:   hashedPassword
    };

    const { data: updated, error: updateError } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, first_name, last_name, birthdate, email, phone, username')
      .single();

    if (updateError) throw updateError;

    return res.json({ message: 'Perfil actualizado correctamente', user: updated });
  } catch (err) {
    console.error('Error actualizando perfil:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

module.exports = { getProfile, updateProfile };
