const mongoose = require('mongoose');

// Define the trip  schema
const tripSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, index: true, trim: true },
    length: { type: String, required: true },
    start: { type: Date, required: true, index: true },
    resort: { type: String, required: true, trim: true },
    perPerson: { type: Number, required: true, min: 0, index: true },
    image: { type: String, required: true },
    description: { type: String, required: true }
});

// Case-insensitive resort filter + start-date sort; queries must use the same collation.
const RESORT_COLLATION = { locale: 'en', strength: 2 };
tripSchema.index({ resort: 1, start: 1 }, { collation: RESORT_COLLATION });

const Trip = mongoose.model('trips', tripSchema);
module.exports = Trip;
module.exports.RESORT_COLLATION = RESORT_COLLATION;