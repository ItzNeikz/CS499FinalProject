const PRICE_REGEX = /^\d+(\.\d{1,2})?$/;

const isValidPrice = (value) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0;
  }
  return typeof value === 'string' && PRICE_REGEX.test(value.trim());
};

const validateTripData = (data) => {
  const errors = [];

  if (!data.code || typeof data.code !== 'string' || data.code.trim() === '') {
    errors.push('Trip code is required and must be a non-empty string');
  }

  if (!data.name || typeof data.name !== 'string' || data.name.trim() === '') {
    errors.push('Trip name is required and must be a non-empty string');
  }

  if (!data.length || typeof data.length !== 'string' || data.length.trim() === '') {
    errors.push('Trip length is required and must be a non-empty string');
  }

  if (!data.start || isNaN(Date.parse(data.start))) {
    errors.push('Trip start date is required and must be a valid date');
  }

  if (!data.resort || typeof data.resort !== 'string' || data.resort.trim() === '') {
    errors.push('Resort is required and must be a non-empty string');
  }

  if (!isValidPrice(data.perPerson)) {
    errors.push('Per person cost is required and must be a non-negative price such as 799.00');
  }

  if (!data.image || typeof data.image !== 'string' || data.image.trim() === '') {
    errors.push('Image is required and must be a non-empty string');
  }

  if (!data.description || typeof data.description !== 'string' || data.description.trim() === '') {
    errors.push('Description is required and must be a non-empty string');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateTripId = (tripId) => {
  const mongoIdRegex = /^[a-f0-9]{24}$/i;
  if (!tripId || typeof tripId !== 'string') {
    return false;
  }
  return mongoIdRegex.test(tripId);
};

module.exports = {
  validateTripData,
  validateTripId
};
