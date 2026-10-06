const mongoose = require('mongoose');
const Trip = require('../modules/travlr'); //register model
const model = mongoose.model('trips');

const tripsList = async (req, res) => {
    const q = await model
        .find({})
        .exec();


        console.log(1);

    if (!q) 
    { 
        return res
            .status(404)
            .json(err);
    } else {
        return res
            .status(200)
            .json(q);
    }
};

const tripsFindById = async (req, res) => {
    try {
        const trip = await model.findById(req.params.tripId).exec();

        if (!trip) {
            return res.status(404).json({ message: 'Trip not found' });
        }

        return res.status(200).json(trip);
    } catch (err) {
        return res.status(400).json({ message: 'Invalid trip ID' });
    }
};

module.exports = {
    tripsList,
    tripsFindById
};