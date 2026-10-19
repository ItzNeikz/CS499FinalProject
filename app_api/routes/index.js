const express = require('express');
const router = express.Router();

const tripsController = require('../controllers/trips');

router.route('/trips')
    .get(tripsController.tripsList)
    .post(tripsController.tripsAddTrip);

router.route('/trips/:tripId')
    .get(tripsController.tripsFindById)
    .put(tripsController.tripsUpdateTrip)
    .delete(tripsController.tripsDeleteTrip);

module.exports = router;