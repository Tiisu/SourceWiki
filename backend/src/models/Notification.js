import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import User from './User.js';
import Submission from './Submission.js';
import { idField, timestampFields, withIds } from './helpers.js';

class Notification extends Model {
  // Mongo-style alias used throughout the codebase
  get _id() {
    return this.id;
  }

  toJSON() {
    const values = { ...this.get() };
    const { recipientUser, submissionRecord } = values;
    delete values.recipientUser;
    delete values.submissionRecord;

    if (recipientUser) values.recipient = recipientUser.toJSON();
    if (submissionRecord) values.submission = submissionRecord.toJSON();

    return withIds(values);
  }
}

Notification.init({
  ...idField,
  type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notNull: { msg: 'Notification type is required' },
      isIn: { 
        args: [['new_submission', 'submission_verified', 'badge_earned']], 
        msg: 'Invalid notification type' 
      }
    }
  },
  recipient: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notNull: { msg: 'Recipient is required' }
    }
  },
  submission: {
    type: DataTypes.UUID,
    allowNull: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
    validate: {
      notNull: { msg: 'Title is required' },
      notEmpty: { msg: 'Title is required' }
    }
  },
  message: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: {
      notNull: { msg: 'Message is required' },
      notEmpty: { msg: 'Message is required' }
    }
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  readAt: {
    type: DataTypes.DATE(3),
    allowNull: true
  },
  ...timestampFields
}, {
  sequelize,
  modelName: 'Notification',
  tableName: 'notifications',
  indexes: [
    { fields: ['recipient', 'isRead'] },
    { fields: ['recipient', 'createdAt'] },
    { fields: ['submission'] }
  ]
});

Notification.belongsTo(User, { as: 'recipientUser', foreignKey: 'recipient', constraints: false });
Notification.belongsTo(Submission, { as: 'submissionRecord', foreignKey: 'submission', constraints: false });

export const includeRecipient = (fields) => ({
  model: User,
  as: 'recipientUser',
  attributes: ['id', ...fields]
});

export const includeSubmission = () => ({
  model: Submission,
  as: 'submissionRecord',
  attributes: ['id', 'title', 'country', 'status']
});

export default Notification;
