import ActivityLog from '../models/ActivityLog.js';

// GET /api/activities?familyId=...
export async function getActivityLogs(req, res, next) {
  try {
    const familyId = req.query.familyId || req.params.familyId;
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 30);

    if (!familyId) {
      return res.status(400).json({ success: false, message: 'familyId query parameter is required.' });
    }

    const logs = await ActivityLog.find({ familyId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('performedBy', 'name email avatarUrl');

    res.json({
      success: true,
      logs,
    });
  } catch (error) {
    next(error);
  }
}
