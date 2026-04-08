const mongoose = require('mongoose');
require('dotenv').config({ path: 'c:\\Users\\MANISH\\OneDrive\\Desktop\\ServLink\\server\\.env' });
const Service = require('c:\\Users\\MANISH\\OneDrive\\Desktop\\ServLink\\server\\models\\Service.js');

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

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected. Inserting services...');
    // Clear existing to avoid duplicates if any half-state exists
    await Service.deleteMany({});
    await Service.insertMany(services);
    console.log('Services inserted successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
