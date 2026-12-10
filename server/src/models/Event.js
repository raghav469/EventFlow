const mongoose = require('mongoose');

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact'],
      required: true,
    },
    title: { type: String, required: true },
    visible: { type: Boolean, default: true },
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: [
        'short_text',
        'long_text',
        'email',
        'phone',
        'number',
        'dropdown',
        'radio',
        'checkbox',
        'date',
      ],
      required: true,
    },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
    options: [{ type: String }],
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    mode: { type: String, enum: ['online', 'offline'], default: 'offline' },
    venue: { type: String, required: true },
    organizerDetails: { type: String, default: '' },
    contactInfo: { type: String, default: '' },
    bannerUrl: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'published', 'closed', 'cancelled'],
      default: 'draft',
    },
    maxCapacity: { type: Number, default: 500, min: 1 },
    registrationStart: { type: Date, default: null },
    registrationEnd: { type: Date, default: null },
    landingPage: {
      template: { type: String, enum: ['modern', 'classic'], default: 'modern' },
      theme: {
        primaryColor: { type: String, default: '#4f46e5' },
        fontFamily: { type: String, default: 'Inter' },
      },
      hero: {
        heading: { type: String, default: '' },
        subheading: { type: String, default: '' },
        highlights: [{ type: String }],
      },
      sections: { type: [landingSectionSchema], default: [] },
    },
    formFields: {
      type: [formFieldSchema],
      default: [
        { id: 'full_name', label: 'Full Name', type: 'short_text', required: true, placeholder: 'Jane Doe', options: [] },
        { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'jane@example.com', options: [] },
        { id: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 9876543210', options: [] },
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
