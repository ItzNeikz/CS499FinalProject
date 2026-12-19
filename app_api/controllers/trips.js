const mongoose = require('mongoose');
const Trip = require('../modules/travlr');
const { validateTripData, validateTripId } = require('../utils/validation');

const model = mongoose.model('trips');

const tripFilter = (param) => {
  if (!param || typeof param !== 'string') {
    throw new Error('Trip ID or code must be a non-empty string');
  }
  const mongoIdRegex = /^[a-f0-9]{24}$/i;
  return mongoIdRegex.test(param) ? { _id: param } : { code: param };
};

const fields = (b) => ({
  code: b.code,
  name: b.name,
  length: b.length,
  start: b.start,
  resort: b.resort,
  perPerson: b.perPerson,
  image: b.image,
  description: b.description
});

const mergeSort = (trips, sortBy = 'name', order = 'asc') => {
  if (trips.length <= 1) return trips;

  const mid = Math.floor(trips.length / 2);
  const left = mergeSort(trips.slice(0, mid), sortBy, order);
  const right = mergeSort(trips.slice(mid), sortBy, order);

  return merge(left, right, sortBy, order);
};

const merge = (left, right, sortBy, order) => {
  const result = [];
  let leftIdx = 0;
  let rightIdx = 0;

  while (leftIdx < left.length && rightIdx < right.length) {
    const leftVal = left[leftIdx][sortBy];
    const rightVal = right[rightIdx][sortBy];
    
    const comparison = leftVal < rightVal ? -1 : leftVal > rightVal ? 1 : 0;
    const shouldTakeLeft = order === 'asc' ? comparison <= 0 : comparison >= 0;

    if (shouldTakeLeft) {
      result.push(left[leftIdx++]);
    } else {
      result.push(right[rightIdx++]);
    }
  }

  return result.concat(leftIdx < left.length ? left.slice(leftIdx) : right.slice(rightIdx));
};

const binarySearch = (trips, searchValue, searchField) => {
  let left = 0;
  let right = trips.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midValue = trips[mid][searchField];

    if (midValue === searchValue) {
      return trips[mid];
    } else if (midValue < searchValue) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return null;
};

const filterTrips = (trips, filters) => {
  return trips.filter(trip => {
    if (filters.minPrice && parseInt(trip.perPerson) < parseInt(filters.minPrice)) {
      return false;
    }
    if (filters.maxPrice && parseInt(trip.perPerson) > parseInt(filters.maxPrice)) {
      return false;
    }
    if (filters.resort && trip.resort.toLowerCase() !== filters.resort.toLowerCase()) {
      return false;
    }
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return trip.name.toLowerCase().includes(searchLower) ||
             trip.description.toLowerCase().includes(searchLower);
    }
    return true;
  });
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORT_FIELDS = ['name', 'perPerson', 'start'];

// Translate query-string filters and sorting into a MongoDB query so the indexes are used.
const buildTripQuery = ({ minPrice, maxPrice, resort, search, sort = 'name', order = 'asc' }) => {
  const filter = {};
  const price = {};

  if (minPrice !== undefined && minPrice !== '') {
    const min = Number(minPrice);
    if (!Number.isFinite(min)) return { error: 'minPrice must be a number' };
    price.$gte = min;
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const max = Number(maxPrice);
    if (!Number.isFinite(max)) return { error: 'maxPrice must be a number' };
    price.$lte = max;
  }
  if (Object.keys(price).length) filter.perPerson = price;

  if (resort) filter.resort = String(resort);

  if (search) {
    const pattern = new RegExp(escapeRegex(String(search)), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }];
  }

  const direction = order === 'desc' ? -1 : 1;
  const sortSpec = SORT_FIELDS.includes(sort) ? { [sort]: direction, _id: 1 } : undefined;

  return { filter, sortSpec, useCollation: Boolean(resort) };
};

const tripsList = async (req, res) => {
  try {
    const { filter, sortSpec, useCollation, error } = buildTripQuery(req.query);

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    let query = model.find(filter).lean();
    if (sortSpec) query = query.sort(sortSpec);
    if (useCollation) query = query.collation(Trip.RESORT_COLLATION);
    const trips = await query.exec();

    if (trips.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        message: 'No trips found'
      });
    }

    return res.status(200).json({
      success: true,
      data: trips,
      count: trips.length
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Error retrieving trips',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

const tripsFindById = async (req, res) => {
  try {
    const tripId = req.params.tripId;

    if (!tripId || typeof tripId !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Trip ID must be a non-empty string'
      });
    }

    const filter = tripFilter(tripId);
    const trip = await model
      .findOne(filter)
      .lean()
      .exec();

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: `Trip not found with ID or code: ${tripId}`
      });
    }

    return res.status(200).json({
      success: true,
      data: trip
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: 'Error retrieving trip',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

const tripsAddTrip = async (req, res) => {
  try {
    const validation = validateTripData(req.body);

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    const tripData = fields(req.body);
    const trip = await model.create(tripData);

    return res.status(201).json({
      success: true,
      message: 'Trip created successfully',
      data: trip
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Trip code already exists',
        error: 'Duplicate key error'
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Error creating trip',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

const tripsUpdateTrip = async (req, res) => {
  try {
    const tripId = req.params.tripId;

    if (!tripId || typeof tripId !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Trip ID must be a non-empty string'
      });
    }

    const validation = validateTripData(req.body);

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    const filter = tripFilter(tripId);
    const tripData = fields(req.body);

    const trip = await model
      .findOneAndUpdate(filter, tripData, {
        new: true,
        runValidators: true
      })
      .exec();

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: `Trip not found with ID or code: ${tripId}`
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Trip updated successfully',
      data: trip
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Trip code already exists',
        error: 'Duplicate key error'
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Error updating trip',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

const tripsDeleteTrip = async (req, res) => {
  try {
    const tripId = req.params.tripId;

    if (!tripId || typeof tripId !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Trip ID must be a non-empty string'
      });
    }

    const filter = tripFilter(tripId);
    const trip = await model
      .findOneAndDelete(filter)
      .exec();

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: `Trip not found with ID or code: ${tripId}`
      });
    }

    return res.status(204).send();
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: 'Error deleting trip',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

module.exports = {
  tripsList,
  tripsFindById,
  tripsAddTrip,
  tripsUpdateTrip,
  tripsDeleteTrip,
  mergeSort,
  merge,
  binarySearch,
  filterTrips,
  buildTripQuery
};