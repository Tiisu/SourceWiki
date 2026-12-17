import mongoose from 'mongoose';

const ACTIVITY_LIMIT = 50;

const countryStatsSchema = new mongoose.Schema(
  {
    countryCode: {
      type: String,
      required: [true, 'Country code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Country code must be 2 letters'],
      maxlength: [2, 'Country code must be 2 letters']
    },
    countryName: {
      type: String,
      required: [true, 'Country name is required'],
      trim: true,
      maxlength: 100
    },
    statistics: {
      totalSubmissions: { type: Number, default: 0 },
      verifiedSources: { type: Number, default: 0 },
      unreliableSources: { type: Number, default: 0 },
      pendingReview: { type: Number, default: 0 },
      activeContributors: { type: Number, default: 0 },
      activeVerifiers: { type: Number, default: 0 }
    },
    topContributors: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: String,
        contributions: Number,
        points: Number
      }
    ],
    topVerifiers: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: String,
        verifications: Number,
        points: Number
      }
    ],
    recentActivity: [
      {
        type: String,
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission' },
        description: String,
        timestamp: { type: Date, default: Date.now }
      }
    ],
    verifiers: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: String,
        email: String,
        assignedDate: { type: Date, default: Date.now }
      }
    ],
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret._id.toString();
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true
    }
  }
);

// Indexes
countryStatsSchema.index({ countryCode: 1 }, { unique: true });
countryStatsSchema.index({ 'statistics.totalSubmissions': -1 });
countryStatsSchema.index({ 'statistics.verifiedSources': -1 });

// Static method to get or create country stats
countryStatsSchema.statics.getOrCreate = async function (countryCode, countryName) {
  const code = countryCode.toUpperCase();
  let stats = await this.findOne({ countryCode: code });
  
  if (!stats) {
    stats = await this.create({ 
      countryCode: code, 
      countryName,
      statistics: {
        totalSubmissions: 0,
        verifiedSources: 0,
        unreliableSources: 0,
        pendingReview: 0,
        activeContributors: 0,
        activeVerifiers: 0
      }
    });
  }
  
  return stats;
};

// Instance method to update statistics
countryStatsSchema.methods.updateStats = async function () {
  const Submission = mongoose.model('Submission');
  const User = mongoose.model('User');

  // Aggregate submission statistics
  const submissionStats = await Submission.aggregate([
    { $match: { country: this.countryCode } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  const stats = {
    totalSubmissions: 0,
    verifiedSources: 0,
    unreliableSources: 0,
    pendingReview: 0
  };

  for (const { _id: status, count } of submissionStats) {
    if (status === 'approved') stats.verifiedSources = count;
    if (status === 'rejected') stats.unreliableSources = count;
    if (status === 'pending') stats.pendingReview = count;
    stats.totalSubmissions += count;
  }

  // Count active users
  const [activeContributors, activeVerifiers] = await Promise.all([
    User.countDocuments({ country: this.countryCode, role: 'contributor', isActive: true }),
    User.countDocuments({ country: this.countryCode, role: 'verifier', isActive: true })
  ]);

  stats.activeContributors = activeContributors;
  stats.activeVerifiers = activeVerifiers;

  this.statistics = stats;
  this.lastUpdated = new Date();
  
  return this.save();
};

// Instance method to add activity
countryStatsSchema.methods.addActivity = function (type, userId, description, submissionId = null) {
  this.recentActivity.unshift({
    type,
    userId,
    submissionId,
    description,
    timestamp: new Date()
  });

  // Keep only the most recent activities
  if (this.recentActivity.length > ACTIVITY_LIMIT) {
    this.recentActivity = this.recentActivity.slice(0, ACTIVITY_LIMIT);
  }

  return this.save();
};

const CountryStats = mongoose.model('CountryStats', countryStatsSchema);

export default CountryStats;
