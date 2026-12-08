const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/db');

function createNotification({ userId, title, message, category = 'general', link = null }) {
  try {
    if (!userId) return;
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, category, is_read, link)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(uuidv4(), userId, title, message, category, link);
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}

module.exports = { createNotification };
