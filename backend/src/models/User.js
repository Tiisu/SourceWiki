import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username must be at most 30 characters']
    },
    email: {
      type: String,
      unique: true,
      sparse: true, // Allows multiple null values (for Wikimedia accounts)
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false // Don't include password in queries by default
    },
    country: {
      type: String,
      maxlength: 100
    },
    wikimediaId: {
      type: String,
      unique: true,
      sparse: true
    },
    wikimediaUsername: {
      type: String,
      maxlength: 255
    },
    role: {
      type: String,
      enum: ['contributor', 'verifier', 'admin'],
      default: 'contributor'
    },
    points: {
      type: Number,
      default: 0
    },
    badges: [
      {
        name: { type: String, required: true },
        description: String,
        icon: String,
        earnedAt: { type: Date, default: Date.now }
      }
    ],
    isActive: {
      type: Boolean,
      default: true
    },
    refreshTokens: [
      {
        token: String,
        expiresAt: Date
      }
    ]
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret._id.toString();
        delete ret.password;
        delete ret.refreshTokens;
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
userSchema.index({ country: 1 });
userSchema.index({ points: -1 });
userSchema.index({ wikimediaId: 1 });

// Custom validation for local accounts
userSchema.pre('validate', function () {
  // Local accounts need email, password, and country
  if (!this.wikimediaId && this.isNew) {
    if (!this.email) {
      throw new Error('Email is required for local accounts');
    }
    if (!this.password) {
      throw new Error('Password is required for local accounts');
    }
    if (!this.country) {
      throw new Error('Country is required for local accounts');
    }
  }
});

// Hash password before saving
userSchema.pre('save', async function () {
  // Only hash if password is modified
  if (!this.isModified('password') || !this.password) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword) return false;
  
  // If password is not in the document, fetch it
  let password = this.password;
  if (!password) {
    const user = await mongoose.model('User').findById(this._id).select('+password');
    password = user?.password;
  }
  
  if (!password) return false;
  
  return bcrypt.compare(candidatePassword, password);
};

// Instance method to get public profile
userSchema.methods.getPublicProfile = function () {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    country: this.country,
    wikimediaUsername: this.wikimediaUsername,
    role: this.role,
    points: this.points,
    badges: this.badges,
    joinDate: this.createdAt,
    isActive: this.isActive
  };
};

const User = mongoose.model('User', userSchema);

export default User;
