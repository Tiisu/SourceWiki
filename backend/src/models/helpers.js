// MongoDB/Mongoose helpers
// This file is kept for backward compatibility but most functionality
// is now handled by Mongoose schemas directly

/**
 * Transform MongoDB document to include both _id and id
 * Mongoose toJSON handles this automatically via virtuals
 */
export const withIds = (doc) => {
  if (doc && doc._id) {
    doc.id = doc._id.toString();
  }
  return doc;
};

/**
 * Helper to transform array of documents
 */
export const withIdsArray = (docs) => {
  return docs.map(withIds);
};

/**
 * Pagination helper for MongoDB/Mongoose queries
 */
export const paginate = (query) => {
  const page = parseInt(query.page, 10) || 1;
  const limit = parseInt(query.limit, 10) || 10;
  const offset = (page - 1) * limit;
  
  return { page, limit, offset, skip: offset };
};

/**
 * Search helper - creates MongoDB regex search for multiple fields
 */
export const searchAny = (fields, searchTerm) => {
  if (!searchTerm || !fields || fields.length === 0) return {};
  
  const regex = new RegExp(searchTerm, 'i'); // case-insensitive
  
  return {
    $or: fields.map(field => ({ [field]: regex }))
  };
};

export default {
  withIds,
  withIdsArray,
  paginate,
  searchAny
};
