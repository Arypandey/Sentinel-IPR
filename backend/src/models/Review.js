const mongoose = require('mongoose');
const { Schema } = mongoose;

const reviewSchema = new Schema(
  {
    scan: { type: Schema.Types.ObjectId, ref: 'Scan', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    issues: [
      {
        type: { type: String, enum: ['bug', 'security', 'performance', 'quality', 'style'], required: true },
        severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
        title: { type: String, required: true },
        description: { type: String },
        line: { type: Number },
        suggestion: { type: String },
      },
    ],
    qualityScore: { type: Number, default: 0 },
    summary: { type: String },
    aiExplanation: { type: String },
    aiFixSuggestions: [{ type: String }],
  },
  { timestamps: true }
);

reviewSchema.index({ scan: 1, user: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);

module.exports = { Review };
