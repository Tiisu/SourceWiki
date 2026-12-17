// MongoDB/Mongoose query helpers

/**
 * Convert aggregation results to status counts format
 */
export const toStatusCounts = (rows) => {
  const counts = {
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0
  };

  if (Array.isArray(rows)) {
    for (const row of rows) {
      const status = row._id;
      const count = row.count || 0;
      
      if (status === 'approved') counts.approved = count;
      else if (status === 'pending') counts.pending = count;
      else if (status === 'rejected') counts.rejected = count;
      
      counts.total += count;
    }
  }

  return counts;
};

/**
 * GROUP BY `field` with a count, returned in MongoDB aggregate shape
 * [{ _id: value, count }], sorted by count (desc) unless `order` is false.
 */
export const countBy = async (model, field, { where = {}, limit, order = true } = {}) => {
  const pipeline = [
    { $match: where },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } }
  ];

  if (order) {
    pipeline.push({ $sort: { count: -1 } });
  }

  if (limit) {
    pipeline.push({ $limit: limit });
  }

  return model.aggregate(pipeline);
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** 'YYYY-MM-DD' (UTC) for a Date. */
export const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

/**
 * Summarise how long reviewed submissions took to verify, in days.
 */
export const verificationSpeed = (submissions) => {
  const days = submissions
    .filter((s) => s.verifiedAt && ['approved', 'rejected'].includes(s.status))
    .map((s) => (new Date(s.verifiedAt) - new Date(s.createdAt)) / DAY_MS);

  if (days.length === 0) return null;
  
  return {
    avgDays: days.reduce((a, b) => a + b, 0) / days.length,
    minDays: Math.min(...days),
    maxDays: Math.max(...days),
    total: days.length
  };
};
