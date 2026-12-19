const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

const tripsController = require('../controllers/trips');
const authController = require('../controllers/authentication');

router
    .route('/login')
    .post(authController.login);


// Middleware: require a valid JWT in the Authorization header
function authenticateJWT(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (authHeader == null) {
        return res.status(401).json({ message: 'Authorization header required' });
    }
    const headers = authHeader.split(' ');
    if (headers.length < 2) {
        return res.status(401).json({ message: 'Invalid authorization header' });
    }
    const token = headers[1];
    if (token == null) {
        return res.status(401).json({ message: 'Bearer token required' });
    }
    jwt.verify(token, process.env.JWT_SECRET, (err, verified) => {
        if (err) {
            return res.status(401).json({ message: 'Token validation error' });
        }
        req.auth = verified;
        next();
    });
}

router.route('/register').post(authController.register);
router.route('/login').post(authController.login);

router.route('/trips')
    .get(tripsController.tripsList)
    .post(authenticateJWT, tripsController.tripsAddTrip);

router.route('/trips/:tripId')
    .get(tripsController.tripsFindById)
    .put(authenticateJWT, tripsController.tripsUpdateTrip)
    .delete(authenticateJWT, tripsController.tripsDeleteTrip);

module.exports = router;
