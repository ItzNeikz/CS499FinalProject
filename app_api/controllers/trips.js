const mongoose = require('mongoose');
const Trip = require('../modules/travlr'); //register model
const model = mongoose.model('trips');

// Trip routes accept either a Mongo _id or a trip code
const tripFilter = (param) =>
    /^[a-f0-9]{24}$/i.test(param) ? { _id: param } : { code: param };

const tripsList = async (req, res) => {
    const q = await model
        .find({})
        .exec();

    if (!q) 
    { 
        return res
            .status(404)
            .json({ message: 'No trips found' });
    } else {
        return res
            .status(200)
            .json(q);
    }
};

const tripsFindById = async (req, res) => {
    try {
        const trip = await model.findOne(tripFilter(req.params.tripId)).exec();

        if (!trip) {
            return res.status(404).json({ message: 'Trip not found' });
        }

        return res.status(200).json(trip);
    } catch (err) {
        return res.status(400).json({ message: 'Invalid trip ID' });
    }
};

const fields = (b) => ({
    code: b.code, name: b.name, length: b.length, start: b.start,
    resort: b.resort, perPerson: b.perPerson, image: b.image,
    description: b.description
});

const tripsAddTrip = async (req, res) => {
    try {
        const trip = await model.create(fields(req.body));
        return res.status(201).json(trip);
    } catch (err) {
        return res.status(400).json({ message: err.message });
    }
};

const tripsUpdateTrip = async (req, res) => {
    try {
        const trip = await model
            .findOneAndUpdate(tripFilter(req.params.tripId), fields(req.body),
                { new: true, runValidators: true })
            .exec();
        if (!trip) {
            return res.status(404).json({ message: 'Trip not found' });
        }
        return res.status(201).json(trip);
    } catch (err) {
        return res.status(400).json({ message: err.message });
    }
};

const tripsDeleteTrip = async (req, res) => {
    try {
        const trip = await model.findOneAndDelete(tripFilter(req.params.tripId)).exec();
        if (!trip) {
            return res.status(404).json({ message: 'Trip not found' });
        }
        return res.status(204).send();
    } catch (err) {
        return res.status(400).json({ message: 'Invalid trip ID' });
    }
};

module.exports = {
    tripsList,
    tripsFindById,
    tripsAddTrip,
    tripsUpdateTrip,
    tripsDeleteTrip
};