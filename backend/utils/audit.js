const { v4: uuidv4 } = require('uuid');
const { execute } = require('../config/db');

function logAudit({ req, actor, action, entityType, entityId = null, details = null }) {
  const user = actor || req?.user || {};
  const ip = req?.ip || req?.headers?.['x-forwarded-for'] || '127.0.0.1';
  Promise.resolve(
    execute(
      `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        user.id || null,
        user.full_name || 'System',
        user.role || 'system',
        action,
        entityType,
        entityId ? String(entityId) : null,
        details ? JSON.stringify(details) : null,
        String(ip)
      ]
    )
  ).catch((err) => {
    console.error('Audit log error:', err.message);
  });
}

module.exports = { logAudit };
