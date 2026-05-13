const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.user': req.userId }).select('_id');
    const projectIds = projects.map((p) => p._id);

    if (projectIds.length === 0) {
      return res.json({
        projectCount: 0,
        myTasks: [],
        counts: { total: 0, todo: 0, in_progress: 0, done: 0, overdue: 0 },
        myCounts: { total: 0, todo: 0, in_progress: 0, done: 0, overdue: 0 },
      });
    }

    const myTasks = await Task.find({
      project: { $in: projectIds },
      assignee: req.userId,
    })
      .populate('project', 'name')
      .sort('dueDate')
      .limit(50);

    const allTasks = await Task.find({ project: { $in: projectIds } });

    const now = new Date();
    const buildCounts = (tasks) => ({
      total: tasks.length,
      todo: tasks.filter((t) => t.status === 'todo').length,
      in_progress: tasks.filter((t) => t.status === 'in_progress').length,
      done: tasks.filter((t) => t.status === 'done').length,
      overdue: tasks.filter(
        (t) => t.dueDate && t.dueDate < now && t.status !== 'done'
      ).length,
    });

    res.json({
      projectCount: projects.length,
      myTasks,
      counts: buildCounts(allTasks),
      myCounts: buildCounts(myTasks),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
