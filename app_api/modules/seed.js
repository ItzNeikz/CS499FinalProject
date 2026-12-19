// Bring in the DB connection and the Trip schema
const Mongoose = require('./db');
const Trip = require('./travlr');

// Read seed data from json file
const fs = require('fs');
const path = require('path');
const trips = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/trips.json'), 'utf8'));

// delete any exisiting recors, then insert seed data
const seedDB = async () => {
    await Trip.deleteMany({});
    await Trip.syncIndexes();
    await Trip.insertMany(trips);
};

// close the mongoDB connection and exit
seedDB().then(async () => {
    await Mongoose.connection.close();
    process.exit(0);
});