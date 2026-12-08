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

function notifyAdmins({ title, message, category = 'general', link = null, excludeUserId = null }) {
  try {
    const admins = db.prepare("SELECT id FROM profiles WHERE role = 'admin' AND account_status = 'active'").all();
    for (const admin of admins) {
      if (excludeUserId && admin.id === excludeUserId) continue;
      createNotification({ userId: admin.id, title, message, category, link });
    }
  } catch (err) {
    console.error('Notify admins error:', err.message);
  }
}

module.exports = { createNotification, notifyAdmins };
