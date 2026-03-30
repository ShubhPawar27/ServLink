const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const services = [
  { name: 'Pipe Repair', category: 'Plumbing', icon: '🔧', description: 'Fix leaky pipes, clogged drains, and plumbing issues' },
  { name: 'Drain Cleaning', category: 'Plumbing', icon: '🚿', description: 'Professional drain unclogging and cleaning' },
  { name: 'Wiring & Outlets', category: 'Electrical', icon: '⚡', description: 'Electrical wiring, outlet installation and repair' },
  { name: 'Light Installation', category: 'Electrical', icon: '💡', description: 'Install and repair lighting fixtures' },
  { name: 'Deep Cleaning', category: 'Cleaning', icon: '🧹', description: 'Thorough deep cleaning for homes and offices' },
  { name: 'Carpet Cleaning', category: 'Cleaning', icon: '🧼', description: 'Professional carpet and upholstery cleaning' },
  { name: 'Interior Painting', category: 'Painting', icon: '🎨', description: 'Interior wall painting and finishing' },
  { name: 'Exterior Painting', category: 'Painting', icon: '🖌️', description: 'Exterior house painting and weather coating' },
  { name: 'Furniture Repair', category: 'Carpentry', icon: '🪑', description: 'Furniture repair, assembly, and custom work' },
  { name: 'AC Service', category: 'AC Repair', icon: '❄️', description: 'AC installation, repair, and maintenance' },
  { name: 'Pest Treatment', category: 'Pest Control', icon: '🐛', description: 'Comprehensive pest control treatment' },
  { name: 'Appliance Fix', category: 'Appliance Repair', icon: '🔌', description: 'Repair washing machines, fridges, and other appliances' },
  { name: 'Garden Maintenance', category: 'Gardening', icon: '🌿', description: 'Lawn mowing, pruning, and garden upkeep' },
  { name: 'Packing & Moving', category: 'Moving & Packing', icon: '📦', description: 'Professional packing and moving services' },
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Provider.deleteMany({}),
      Service.deleteMany({}),
      Booking.deleteMany({}),
      Review.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // Create services
    const createdServices = await Service.insertMany(services);
    console.log(`Created ${createdServices.length} services`);

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@servlink.com',
      password: 'Admin123',
      role: 'admin',
      phone: '9999999999',
    });
    console.log('Created admin user: admin@servlink.com / Admin123');

    // Create sample users
    const users = await Promise.all([
      User.create({
        name: 'Rahul Sharma',
        email: 'rahul@example.com',
        password: 'User1234',
        role: 'user',
        phone: '9876543210',
        address: { city: 'Mumbai', state: 'Maharashtra', street: '123 MG Road', zipCode: '400001' },
      }),
      User.create({
        name: 'Priya Patel',
        email: 'priya@example.com',
        password: 'User1234',
        role: 'user',
        phone: '9876543211',
        address: { city: 'Delhi', state: 'Delhi', street: '456 Connaught Place', zipCode: '110001' },
      }),
      User.create({
        name: 'Amit Kumar',
        email: 'amit@example.com',
        password: 'User1234',
        role: 'user',
        phone: '9876543212',
        address: { city: 'Bangalore', state: 'Karnataka', street: '789 Brigade Road', zipCode: '560001' },
      }),
    ]);
    console.log(`Created ${users.length} sample users`);

    // Create provider users
    const providerUsers = await Promise.all([
      User.create({
        name: 'Vikram Singh',
        email: 'vikram@example.com',
        password: 'Provider1',
        role: 'provider',
        phone: '9876543220',
        address: { city: 'Mumbai', state: 'Maharashtra' },
      }),
      User.create({
        name: 'Deepak Verma',
        email: 'deepak@example.com',
        password: 'Provider1',
        role: 'provider',
        phone: '9876543221',
        address: { city: 'Delhi', state: 'Delhi' },
      }),
      User.create({
        name: 'Suresh Reddy',
        email: 'suresh@example.com',
        password: 'Provider1',
        role: 'provider',
        phone: '9876543222',
        address: { city: 'Bangalore', state: 'Karnataka' },
      }),
      User.create({
        name: 'Rajesh Gupta',
        email: 'rajesh@example.com',
        password: 'Provider1',
        role: 'provider',
        phone: '9876543223',
        address: { city: 'Mumbai', state: 'Maharashtra' },
      }),
      User.create({
        name: 'Anita Deshmukh',
        email: 'anita@example.com',
        password: 'Provider1',
        role: 'provider',
        phone: '9876543224',
        address: { city: 'Pune', state: 'Maharashtra' },
      }),
    ]);
    console.log(`Created ${providerUsers.length} provider users`);

    // Create provider profiles
    const plumbingServices = createdServices.filter((s) => s.category === 'Plumbing').map((s) => s._id);
    const electricalServices = createdServices.filter((s) => s.category === 'Electrical').map((s) => s._id);
    const cleaningServices = createdServices.filter((s) => s.category === 'Cleaning').map((s) => s._id);
    const paintingServices = createdServices.filter((s) => s.category === 'Painting').map((s) => s._id);
    const acServices = createdServices.filter((s) => s.category === 'AC Repair').map((s) => s._id);

    const providers = await Promise.all([
      Provider.create({
        user: providerUsers[0]._id,
        services: plumbingServices,
        description: 'Expert plumber with 8 years of experience. Specializing in residential plumbing solutions.',
        experience: 8,
        hourlyRate: 500,
        availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], startTime: '08:00', endTime: '20:00' },
        location: { city: 'Mumbai', state: 'Maharashtra' },
        isVerified: true,
        totalBookings: 45,
        completedBookings: 40,
        acceptedBookings: 42,
        avgRating: 4.7,
        totalReviews: 35,
        rankScore: 0.75,
      }),
      Provider.create({
        user: providerUsers[1]._id,
        services: electricalServices,
        description: 'Certified electrician providing safe and reliable electrical services for homes and businesses.',
        experience: 12,
        hourlyRate: 600,
        availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], startTime: '09:00', endTime: '18:00' },
        location: { city: 'Delhi', state: 'Delhi' },
        isVerified: true,
        totalBookings: 60,
        completedBookings: 55,
        acceptedBookings: 58,
        avgRating: 4.9,
        totalReviews: 50,
        rankScore: 0.88,
      }),
      Provider.create({
        user: providerUsers[2]._id,
        services: cleaningServices,
        description: 'Professional cleaning team delivering spotless results every time. Eco-friendly products used.',
        experience: 5,
        hourlyRate: 400,
        availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], startTime: '07:00', endTime: '21:00' },
        location: { city: 'Bangalore', state: 'Karnataka' },
        isVerified: true,
        totalBookings: 80,
        completedBookings: 75,
        acceptedBookings: 78,
        avgRating: 4.5,
        totalReviews: 65,
        rankScore: 0.82,
      }),
      Provider.create({
        user: providerUsers[3]._id,
        services: [...paintingServices, ...createdServices.filter((s) => s.category === 'Carpentry').map((s) => s._id)],
        description: 'Master painter and carpenter with an eye for detail. Transforming spaces since 2014.',
        experience: 10,
        hourlyRate: 550,
        availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], startTime: '09:00', endTime: '19:00' },
        location: { city: 'Mumbai', state: 'Maharashtra' },
        isVerified: false,
        totalBookings: 30,
        completedBookings: 28,
        acceptedBookings: 29,
        avgRating: 4.8,
        totalReviews: 25,
        rankScore: 0.72,
      }),
      Provider.create({
        user: providerUsers[4]._id,
        services: acServices,
        description: 'AC specialist offering installation, repair, and annual maintenance contracts at competitive rates.',
        experience: 6,
        hourlyRate: 450,
        availability: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], startTime: '08:00', endTime: '20:00' },
        location: { city: 'Pune', state: 'Maharashtra' },
        isVerified: true,
        totalBookings: 35,
        completedBookings: 32,
        acceptedBookings: 33,
        avgRating: 4.6,
        totalReviews: 28,
        rankScore: 0.70,
      }),
    ]);
    console.log(`Created ${providers.length} provider profiles`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\n--- Login Credentials ---');
    console.log('Admin:    admin@servlink.com / Admin123');
    console.log('User:     rahul@example.com / User1234');
    console.log('User:     priya@example.com / User1234');
    console.log('Provider: vikram@example.com / Provider1');
    console.log('Provider: deepak@example.com / Provider1');
    console.log('Provider: suresh@example.com / Provider1');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
