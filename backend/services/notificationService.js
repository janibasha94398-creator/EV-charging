const Notification = require('../models/Notification');

const createNotification = async ({ userId, title, message, type = 'system', relatedId = null }) => {
  if (!userId) return null;
  try {
    return await Notification.create({
      userId,
      title,
      message,
      type,
      relatedId,
    });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
};

module.exports = { createNotification };
