const Goal = require('../models/Goal');

exports.getGoals = async (req, res, next) => {
  try {
    const goals = await Goal.find({ user: req.user.id }).sort('-createdAt');
    res.json({ success: true, goals });
  } catch (error) { next(error); }
};

exports.createGoal = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    const goal = await Goal.create(req.body);

    const io = req.app.get('io');
    if (io) {
      io.to(req.user.id.toString()).emit('goalCreated', {
        goal,
        message: `🎯 New goal "${goal.title}" set!`,
      });
    }

    res.status(201).json({ success: true, goal });
  } catch (error) { next(error); }
};

exports.updateGoal = async (req, res, next) => {
  try {
    let goal = await Goal.findOne({ _id: req.params.id, user: req.user.id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });

    const prevProgress = goal.progressPercent;
    goal = await Goal.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });

    // Check milestones
    const milestones = [25, 50, 75, 100];
    const io = req.app.get('io');
    for (const ms of milestones) {
      if (prevProgress < ms && goal.progressPercent >= ms && io) {
        io.to(req.user.id.toString()).emit('milestoneAchieved', {
          goal: goal.title,
          percentage: ms,
          message: ms === 100 
            ? `🏆 Goal "${goal.title}" COMPLETED!` 
            : `🎉 ${ms}% milestone reached for "${goal.title}"!`,
        });

        // Mark completed if 100%
        if (ms === 100) {
          await Goal.findByIdAndUpdate(goal._id, { status: 'completed' });
        }
      }
    }

    res.json({ success: true, goal });
  } catch (error) { next(error); }
};

exports.deleteGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, message: 'Goal deleted' });
  } catch (error) { next(error); }
};

exports.updateProgress = async (req, res, next) => {
  try {
    const { value } = req.body;
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { 'current.value': value },
      { new: true }
    );
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found' });
    res.json({ success: true, goal });
  } catch (error) { next(error); }
};
