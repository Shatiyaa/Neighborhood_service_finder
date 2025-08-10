const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcrypt');
const fs = require('fs');


const app = express();
const port = 3000;
const url = 'mongodb://127.0.0.1:27017';
const dbName = 'Project2';

let db;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static('uploads'));
app.use(express.json({ limit: '10mb' }));

// MongoDB Connection
async function connectToMongo() {
  try {
    const client = new MongoClient(url, { useNewUrlParser: true, useUnifiedTopology: true });
    await client.connect();
    console.log('Connected to MongoDB');
    db = client.db(dbName);
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
}


app.post('/api/save-receipt', (req, res) => {
  const { bookingId, image } = req.body;
  const base64Data = image.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(`receipts/receipt_${bookingId}.png`, base64Data, 'base64');
  res.json({ message: 'Image saved' });
});
// Multer Storage Setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({ storage: storage, fileFilter: fileFilter });

// Signup Route with Password Hashing
app.post('/api/signup', upload.single('companyImage'), async (req, res) => {
  try {
    const { username, email, password, userType, address, phone, companyName } = req.body;
    const companyImage = req.file ? req.file.path : '';

    // Check if email already exists
    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const user = {
      username,
      email,
      password: hashedPassword,
      userType,
      address,
      phone,
      companyName: userType === 'serviceProvider' ? companyName : '',
      companyImage: userType === 'serviceProvider' ? companyImage : '',
      createdAt: new Date()
    };

    const result = await db.collection('users').insertOne(user);
    res.status(201).json({
      message: 'User registered successfully',
      userId: result.insertedId
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login Route with Password Comparison
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await db.collection('users').findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Compare provided password with hashed password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      message: 'Login successful',
      username: user.username,
      userType: user.userType,
      userId: user._id
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update User Details
app.put('/api/users/:email', async (req, res) => {
  const { address, phone, companyName } = req.body;
  const email = req.params.email;

  try {
    const result = await db.collection('users').findOneAndUpdate(
      { email },
      { $set: { address, phone, companyName, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!result.value) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User updated successfully', updatedUser: result.value });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Get User Details by Email
app.get('/api/users/email/:email', async (req, res) => {
  const email = req.params.email;

  try {
    const user = await db.collection('users').findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      username: user.username,
      email: user.email,
      address: user.address,
      phone: user.phone,
      companyName: user.companyName,
      companyImage: user.companyImage
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Get User Details by userId
app.get('/api/users/id/:userId', async (req, res) => {
  const userId = req.params.userId;

  try {
    const user = await db.collection('users').findOne({ _id: new ObjectId(userId) });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      username: user.username,
      email: user.email,
      address: user.address,
      phone: user.phone
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user by ID' });
  }
});

// Add Service Route
app.post('/api/services', upload.single('serviceImage'), async (req, res) => {
  try {
    const { serviceName, ratePerHour, createdBy } = req.body;
    const serviceImage = req.file ? req.file.path : '';

    if (!serviceName || !ratePerHour || !serviceImage || !createdBy) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const user = await db.collection('users').findOne({ _id: new ObjectId(createdBy) });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const service = {
      serviceName,
      ratePerHour: parseFloat(ratePerHour),
      serviceImage,
      createdBy: new ObjectId(createdBy),
      companyName: user.companyName,
      address: user.address,
      createdAt: new Date()
    };

    const result = await db.collection('services').insertOne(service);
    res.status(201).json({ message: 'Service added successfully', service: { ...service, _id: result.insertedId } });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update Service Route
app.put('/api/services/:id', async (req, res) => {
  try {
    const { ratePerHour } = req.body;
    const serviceId = req.params.id;

    const result = await db.collection('services').findOneAndUpdate(
      { _id: new ObjectId(serviceId) },
      { $set: { ratePerHour: parseFloat(ratePerHour), updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!result.value) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({ message: 'Service updated successfully', service: result.value });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update service' });
  }
});

// Delete Service Route with booking check
app.delete('/api/services/:id', async (req, res) => {
  try {
    const serviceId = req.params.id;

    // Check if there are any paid bookings for this service
    const paidBookings = await db.collection('bookings').find({
      service: new ObjectId(serviceId),
      status: 'Paid'
    }).toArray();

    if (paidBookings.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete service. It has active paid bookings.'
      });
    }

    const result = await db.collection('services').deleteOne({ _id: new ObjectId(serviceId) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({ message: 'Service deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

// Get All Services
app.get('/api/services', async (req, res) => {
  try {
    const { createdBy } = req.query;
    let query = {};
    if (createdBy) {
      query = { createdBy: new ObjectId(createdBy) };
    }

    const services = await db.collection('services').find(query).toArray();
    // Populate createdBy field manually
    const populatedServices = await Promise.all(services.map(async (service) => {
      const user = await db.collection('users').findOne(
        { _id: service.createdBy },
        { projection: { companyName: 1, address: 1 } }
      );
      return { ...service, createdBy: user };
    }));

    res.json(populatedServices);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// Get Service by ID
app.get('/api/services/:id', async (req, res) => {
  try {
    const service = await db.collection('services').findOne({ _id: new ObjectId(req.params.id) });
    if (!service) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const user = await db.collection('users').findOne(
      { _id: service.createdBy },
      { projection: { companyName: 1, address: 1 } }
    );

    res.json({ ...service, createdBy: user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch service' });
  }
});

// Add Booking Route
app.post('/api/bookings', async (req, res) => {
  try {
    const { serviceId, customerName, email, phone, location, address, bookingDate, bookingTime, totalPrice, paymentIntentId } = req.body;

    const user = await db.collection('users').findOne({ email, username: customerName });
    if (!user) {
      return res.status(400).json({ error: 'User with this name and email does not exist' });
    }

    const service = await db.collection('services').findOne({ _id: new ObjectId(serviceId) });
    if (!service) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const existingBooking = await db.collection('bookings').findOne({
      service: new ObjectId(serviceId),
      bookingDate: new Date(bookingDate),
      bookingTime
    });

    if (existingBooking) {
      return res.status(400).json({ error: 'The service is already booked for this date and time' });
    }

    const newBooking = {
      service: new ObjectId(serviceId),
      customerName,
      email,
      phone,
      location,
      address,
      bookingDate: new Date(bookingDate),
      bookingTime,
      totalPrice,
      status: 'Paid',
      paymentIntentId: paymentIntentId || null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('bookings').insertOne(newBooking);
    res.status(201).json({ message: 'Booking successful', booking: { ...newBooking, _id: result.insertedId } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// Get Bookings for a Specific Admin
app.get('/api/bookings', async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const services = await db.collection('services').find({ createdBy: new ObjectId(userId) }).toArray();
    const serviceIds = services.map(service => service._id);
    const bookings = await db.collection('bookings').find({
      service: { $in: serviceIds }
    }).sort({ createdAt: -1 }).toArray();

    // Populate service field
    const populatedBookings = await Promise.all(bookings.map(async (booking) => {
      const service = await db.collection('services').findOne(
        { _id: booking.service },
        { projection: { serviceName: 1, companyName: 1 } }
      );
      return { ...booking, service };
    }));

    res.json(populatedBookings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Get Booking by ID
app.get('/api/bookings/:id', async (req, res) => {
  try {
    const booking = await db.collection('bookings').findOne({ _id: new ObjectId(req.params.id) });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const service = await db.collection('services').findOne(
      { _id: booking.service },
      { projection: { serviceName: 1, companyName: 1 } }
    );

    res.json({ ...booking, service });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch booking' });
  }
});

// Accept Booking Route
app.put('/api/bookings/:id/accept', async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const booking = await db.collection('bookings').findOne({ _id: new ObjectId(req.params.id) });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const service = await db.collection('services').findOne({ _id: booking.service });
    if (service.createdBy.toString() !== userId) {
      return res.status(403).json({ error: 'You are not authorized to accept this booking' });
    }

    const result = await db.collection('bookings').findOneAndUpdate(
      { _id: new ObjectId(req.params.id) },
      { $set: { status: 'Accepted', updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    res.json({ message: 'Booking accepted successfully', booking: result.value });
  } catch (error) {
    res.status(500).json({ error: 'Failed to accept booking' });
  }
});

// Get Bookings for a Specific Customer
app.get('/api/bookings/customer/:email', async (req, res) => {
  try {
    const email = req.params.email;
    const bookings = await db.collection('bookings').find({ email }).sort({ createdAt: -1 }).toArray();

    const populatedBookings = await Promise.all(bookings.map(async (booking) => {
      const service = await db.collection('services').findOne(
        { _id: booking.service },
        { projection: { serviceName: 1, companyName: 1 } }
      );
      return { ...booking, service };
    }));

    res.json(populatedBookings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch customer bookings' });
  }
});

// Start Server
async function startServer() {
  await connectToMongo();
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();