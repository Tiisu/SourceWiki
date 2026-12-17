import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      maxlength: 2048
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    publisher: {
      type: String,
      required: [true, 'Publisher is required'],
      trim: true,
      maxlength: [100, 'Publisher cannot exceed 100 characters']
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      maxlength: 100
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['primary', 'secondary', 'unreliable'],
        message: 'Invalid category'
      }
    },
    status: {
      type: String,
      default: 'pending',
      enum: {
        values: ['pending', 'approved', 'rejected'],
        message: 'Invalid status'
      }
    },
    submittedDate: {
      type: Date,
      default: Date.now
    },
    credibility: {
      type: String,
      enum: {
        values: ['credible', 'unreliable'],
        message: 'Invalid credibility'
      }
    },
    submitter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Submitter is required']
    },
    verifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    wikipediaArticle: {
      type: String,
      trim: true,
      maxlength: 2048
    },
    verifierNotes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters']
    },
    verifiedAt: {
      type: Date
    },
    fileType: {
      type: String,
      default: 'url',
      enum: {
        values: ['url', 'pdf'],
        message: 'Invalid file type'
      }
    },
    fileName: {
      type: String,
      maxlength: 255
    },
    tags: [String]
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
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

// Indexes for performance
submissionSchema.index({ country: 1, status: 1 });
submissionSchema.index({ submitter: 1 });
submissionSchema.index({ category: 1 });
submissionSchema.index({ createdAt: -1 });
submissionSchema.index({ status: 1 });

// Custom validation: approved submissions must have credibility
submissionSchema.pre('validate', function (next) {
  if (this.status === 'approved' && !this.credibility) {
    return next(new Error('Credibility rating is required for approved submissions'));
  }
  next();
});

const Submission = mongoose.model('Submission', submissionSchema);

export default Submission;
