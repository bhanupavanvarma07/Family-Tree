import ActivityLog from '../models/ActivityLog.js';

// GET /api/activities?familyId=...&page=1&limit=30
export async function getActivityLogs(req, res, next) {
  try {
    const familyId = req.query.familyId || req.params.familyId;
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const skip = (page - 1) * limit;

    if (!familyId) {
      return res.status(400).json({ success: false, message: 'familyId query parameter is required.' });
    }

    const [logs, total] = await Promise.all([
      ActivityLog.find({ familyId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('performedBy', 'name email avatarUrl')
        .lean(),
      ActivityLog.countDocuments({ familyId }),
    ]);

    res.json({
      success: true,
      logs,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + logs.length < total,
      },
    });
  } catch (error) {
    next(error);
  }
}
