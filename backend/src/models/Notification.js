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
    const { userModel, submissionModel } = values;
    delete values.userModel;
    delete values.submissionModel;

    if (submissionModel) values.submission = submissionModel.toJSON();

    return withIds(values);
  }
}

Notification.init({
  ...idField,
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notNull: { msg: 'User ID is required' }
    }
  },
  type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notNull: { msg: 'Notification type is required' },
      isIn: {
        args: [['submission_reviewed', 'submission_approved', 'submission_rejected']],
        msg: 'Invalid notification type'
      }
    }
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
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notNull: { msg: 'Message is required' },
      notEmpty: { msg: 'Message is required' }
    }
  },
  submissionId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  ...timestampFields
}, {
  sequelize,
  modelName: 'Notification',
  tableName: 'notifications',
  indexes: [
    { fields: ['userId'] },
    { fields: ['userId', 'isRead'] },
    { fields: ['createdAt'] }
  ]
});

Notification.belongsTo(User, { as: 'userModel', foreignKey: 'userId', constraints: false });
Notification.belongsTo(Submission, { as: 'submissionModel', foreignKey: 'submissionId', constraints: false });

/** `include` entry for loading submission with notification */
export const includeSubmission = (fields = ['title', 'status', 'url']) => ({
  model: Submission,
  as: 'submissionModel',
  attributes: ['id', ...fields]
});

export default Notification;
