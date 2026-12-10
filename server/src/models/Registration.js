const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    registrationCode: { type: String, required: true, unique: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    ticketCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TicketCategory',
      required: true,
    },
    ticketCategoryName: { type: String, required: true },
    participantName: { type: String, default: '', index: true },
    participantEmail: { type: String, default: '', lowercase: true, index: true },
    participantPhone: { type: String, default: '', index: true },
    responses: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Registration', registrationSchema);
