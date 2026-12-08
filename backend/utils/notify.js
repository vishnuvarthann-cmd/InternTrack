const { v4: uuidv4 } = require('uuid');
const { queryAll, execute } = require('../config/db');

function createNotification({ userId, title, message, category = 'general', link = null }) {
  if (!userId) return;
  Promise.resolve(
    execute(
      `INSERT INTO notifications (id, user_id, title, message, category, is_read, link)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [uuidv4(), userId, title, message, category, link]
    )
  ).catch((err) => {
    console.error('Notification error:', err.message);
  });
}

async function notifyAdmins({ title, message, category = 'general', link = null, excludeUserId = null }) {
  try {
    const admins = await queryAll("SELECT id FROM profiles WHERE role = 'admin' AND account_status = 'active'");
    for (const admin of admins) {
      if (excludeUserId && admin.id === excludeUserId) continue;
      createNotification({ userId: admin.id, title, message, category, link });
    }
  } catch (err) {
    console.error('Notify admins error:', err.message);
  }
}

module.exports = { createNotification, notifyAdmins };
