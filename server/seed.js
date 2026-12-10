require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./src/config/db');
const Organization = require('./src/models/Organization');
const Event = require('./src/models/Event');
const TicketCategory = require('./src/models/TicketCategory');
const Registration = require('./src/models/Registration');

async function seed() {
  await connectDB();

  await Promise.all([
    Organization.deleteMany({}),
    Event.deleteMany({}),
    TicketCategory.deleteMany({}),
    Registration.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const org = await Organization.create({
    name: 'Acme Tech Community',
    email: 'hello@acmeevents.org',
    phone: '+91 9876543210',
    passwordHash,
    description: 'Building developer conferences, hackathons, and campus workshops across India.',
  });

  const eventDate = new Date();
  eventDate.setDate(eventDate.getDate() + 21);

  const regEnd = new Date(eventDate);
  regEnd.setDate(regEnd.getDate() - 1);

  const event = await Event.create({
    organizationId: org._id,
    slug: 'techfest-2027',
    title: 'TechFest 2027: Full-Stack & AI Summit',
    description:
      'A full-day community summit bringing together student builders, engineers, and product designers for hands-on workshops and lightning talks.',
    category: 'Technology',
    date: eventDate,
    startTime: '09:30',
    endTime: '17:30',
    mode: 'offline',
    venue: 'Convention Center Hall B, Bengaluru',
    organizerDetails: 'Acme Tech Community',
    contactInfo: 'hello@acmeevents.org',
    status: 'published',
    maxCapacity: 250,
    registrationStart: new Date(),
    registrationEnd: regEnd,
    landingPage: {
      template: 'modern',
      theme: { primaryColor: '#4f46e5', fontFamily: 'Inter' },
      hero: {
        heading: 'TechFest 2027: Full-Stack & AI Summit',
        subheading: 'Learn, build, and network with 250+ engineers and student creators.',
        highlights: ['100% Free Entry', 'Hands-on MERN Workshop', 'Certificate & Swag'],
      },
      sections: [
        {
          id: 'sec-about',
          type: 'about',
          title: 'About the Event',
          visible: true,
          content: {
            text: 'TechFest 2027 is designed for aspiring full-stack developers and product thinkers. Expect practical architecture sessions, live code reviews, and direct mentoring.',
          },
        },
        {
          id: 'sec-schedule',
          type: 'schedule',
          title: 'Event Schedule',
          visible: true,
          content: {
            items: [
              { time: '09:30 AM', title: 'Check-in & Morning Coffee', speaker: 'Organizing Team' },
              { time: '10:30 AM', title: 'Keynote: Designing Scalable Web Apps', speaker: 'Aarav Mehta' },
              { time: '01:30 PM', title: 'MERN Stack Live Workshop', speaker: 'Priya Sharma' },
              { time: '04:30 PM', title: 'Networking & Closing', speaker: 'All Speakers' },
            ],
          },
        },
        {
          id: 'sec-speakers',
          type: 'speakers',
          title: 'Speakers / Guests',
          visible: true,
          content: {
            items: [
              { name: 'Aarav Mehta', role: 'Principal Architect, CloudScale' },
              { name: 'Priya Sharma', role: 'Senior Full-Stack Engineer, DevCraft' },
            ],
          },
        },
        {
          id: 'sec-faqs',
          type: 'faqs',
          title: 'FAQs',
          visible: true,
          content: {
            items: [
              { question: 'Is this event really free?', answer: 'Yes, all ticket categories are completely free.' },
              { question: 'Should I bring a laptop?', answer: 'Yes, bring a laptop for the afternoon workshop.' },
            ],
          },
        },
        {
          id: 'sec-venue',
          type: 'venue',
          title: 'Venue Details',
          visible: true,
          content: {
            address: 'Convention Center Hall B, Bengaluru',
            mode: 'offline',
            notes: 'Doors open at 09:00 AM. Carry your QR ticket.',
          },
        },
        {
          id: 'sec-contact',
          type: 'contact',
          title: 'Contact Information',
          visible: true,
          content: {
            organizer: 'Acme Tech Community',
            contact: 'hello@acmeevents.org · +91 9876543210',
          },
        },
      ],
    },
    formFields: [
      { id: 'full_name', label: 'Full Name', type: 'short_text', required: true, placeholder: 'Jane Doe', options: [] },
      { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'jane@example.com', options: [] },
      { id: 'phone', label: 'Phone Number', type: 'phone', required: true, placeholder: '+91 9876543210', options: [] },
      { id: 'college', label: 'College / Company', type: 'short_text', required: true, placeholder: 'NIT / Acme Corp', options: [] },
      { id: 'track', label: 'Preferred Track', type: 'dropdown', required: true, placeholder: '', options: ['Full-Stack Web', 'AI & Data', 'Product Design'] },
    ],
  });

  const [generalTicket, studentTicket] = await TicketCategory.create([
    { eventId: event._id, name: 'General Pass', description: 'Open to all professionals and builders', quantity: 150, registeredCount: 1 },
    { eventId: event._id, name: 'Student Pass', description: 'Valid student ID required at check-in', quantity: 100, registeredCount: 1 },
  ]);

  await Registration.create([
    {
      registrationCode: 'EVT-A1B2C3',
      eventId: event._id,
      organizationId: org._id,
      ticketCategoryId: generalTicket._id,
      ticketCategoryName: generalTicket.name,
      participantName: 'Rohan Verma',
      participantEmail: 'rohan@example.com',
      participantPhone: '+91 9988776655',
      responses: {
        full_name: 'Rohan Verma',
        email: 'rohan@example.com',
        phone: '+91 9988776655',
        college: 'TechCorp India',
        track: 'Full-Stack Web',
      },
    },
    {
      registrationCode: 'EVT-D4E5F6',
      eventId: event._id,
      organizationId: org._id,
      ticketCategoryId: studentTicket._id,
      ticketCategoryName: studentTicket.name,
      participantName: 'Ananya Iyer',
      participantEmail: 'ananya@college.edu',
      participantPhone: '+91 9123456789',
      responses: {
        full_name: 'Ananya Iyer',
        email: 'ananya@college.edu',
        phone: '+91 9123456789',
        college: 'IIIT Bangalore',
        track: 'AI & Data',
      },
    },
  ]);

  console.log('Seeded successfully!');
  console.log('Org Login -> hello@acmeevents.org / Password123!');
  console.log('Public Event -> /event/techfest-2027');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
