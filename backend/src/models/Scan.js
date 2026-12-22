const mongoose = require('mongoose');
const { Schema } = mongoose;

const scanSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    language: { type: String, default: 'javascript', trim: true },
    code: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    qualityScore: { type: Number, default: 0 },
    codeAnalysisResult: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

scanSchema.index({ user: 1, createdAt: -1 });

// JSON mein `id` virtual (MongoDB _id ka string version) shamil karein
// taaki frontend scan.id use kar sake (delete, navigate, etc.)
scanSchema.set('toJSON', { virtuals: true });
scanSchema.set('toObject', { virtuals: true });

const Scan = mongoose.model('Scan', scanSchema);

module.exports = { Scan };
