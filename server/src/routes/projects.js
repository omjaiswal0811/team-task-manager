const express = require('express');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const auth = require('../middleware/auth');
const projectAccess = require('../middleware/projectAccess');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

const populateProject = (query) =>
  query
    .populate('createdBy', 'name email')
    .populate('members.user', 'name email');

// List projects user is a member of
router.get('/', auth, async (req, res, next) => {
  try {
    const projects = await populateProject(
      Project.find({ 'members.user': req.userId }).sort('-createdAt')
    );
    res.json({ projects });
  } catch (err) {
    next(err);
  }
});

// Create project (creator becomes admin)
router.post('/', auth, async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const project = await Project.create({
      name,
      description: description || '',
      createdBy: req.userId,
      members: [{ user: req.userId, role: 'admin' }],
    });

    const populated = await populateProject(Project.findById(project._id));
    res.status(201).json({ project: populated });
  } catch (err) {
    next(err);
  }
});

// Get project details
router.get('/:id', auth, projectAccess, async (req, res, next) => {
  try {
    const project = await populateProject(Project.findById(req.project._id));
    res.json({ project, role: req.role });
  } catch (err) {
    next(err);
  }
});

// Update project (admin only)
router.patch('/:id', auth, projectAccess, requireAdmin, async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (name !== undefined) req.project.name = name;
    if (description !== undefined) req.project.description = description;
    await req.project.save();
    const populated = await populateProject(Project.findById(req.project._id));
    res.json({ project: populated });
  } catch (err) {
    next(err);
  }
});

// Delete project (admin only) - cascade delete tasks
router.delete('/:id', auth, projectAccess, requireAdmin, async (req, res, next) => {
  try {
    await Task.deleteMany({ project: req.project._id });
    await req.project.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Add member by email (admin only)
router.post('/:id/members', auth, projectAccess, requireAdmin, async (req, res, next) => {
  try {
    const { email, role = 'member' } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    if (!['admin', 'member'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: 'No user found with that email' });
    }

    const existing = req.project.members.find(
      (m) => m.user.toString() === user._id.toString()
    );
    if (existing) {
      return res.status(409).json({ error: 'User is already a member' });
    }

    req.project.members.push({ user: user._id, role });
    await req.project.save();

    const populated = await populateProject(Project.findById(req.project._id));
    res.status(201).json({ project: populated });
  } catch (err) {
    next(err);
  }
});

// Remove member (admin only)
router.delete('/:id/members/:userId', auth, projectAccess, requireAdmin, async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (userId === req.project.createdBy.toString()) {
      return res.status(400).json({ error: 'Cannot remove the project creator' });
    }

    req.project.members = req.project.members.filter(
      (m) => m.user.toString() !== userId
    );
    await req.project.save();

    // Unassign tasks from removed user
    await Task.updateMany(
      { project: req.project._id, assignee: userId },
      { $set: { assignee: null } }
    );

    const populated = await populateProject(Project.findById(req.project._id));
    res.json({ project: populated });
  } catch (err) {
    next(err);
  }
});

// === Nested task routes ===

// List tasks in a project
router.get('/:id/tasks', auth, projectAccess, async (req, res, next) => {
  try {
    const tasks = await Task.find({ project: req.project._id })
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .sort('-createdAt');
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

// Create task in a project (any member)
router.post('/:id/tasks', auth, projectAccess, async (req, res, next) => {
  try {
    const { title, description, assignee, status, dueDate } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    if (assignee) {
      const isMember = req.project.members.find(
        (m) => m.user.toString() === assignee
      );
      if (!isMember) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await Task.create({
      project: req.project._id,
      title,
      description: description || '',
      assignee: assignee || null,
      status: status || 'todo',
      dueDate: dueDate || null,
      createdBy: req.userId,
    });

    const populated = await Task.findById(task._id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email');
    res.status(201).json({ task: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
