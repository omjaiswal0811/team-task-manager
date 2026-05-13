const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

// Load task + verify project membership, set req.task, req.project, req.role
async function loadTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const member = project.members.find(
      (m) => m.user.toString() === req.userId
    );
    if (!member) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    req.task = task;
    req.project = project;
    req.role = member.role;
    next();
  } catch (err) {
    next(err);
  }
}

// Update task - admin can edit anything, assignee can edit status of own task
router.patch('/:id', auth, loadTask, async (req, res, next) => {
  try {
    const isAssignee =
      req.task.assignee && req.task.assignee.toString() === req.userId;
    const isAdmin = req.role === 'admin';

    if (!isAdmin && !isAssignee) {
      return res
        .status(403)
        .json({ error: 'Only admins or the assignee can update this task' });
    }

    const { title, description, assignee, status, dueDate } = req.body;

    // Non-admins can only update status
    if (!isAdmin) {
      if (
        title !== undefined ||
        description !== undefined ||
        assignee !== undefined ||
        dueDate !== undefined
      ) {
        return res
          .status(403)
          .json({ error: 'Assignees can only update task status' });
      }
    }

    if (title !== undefined) req.task.title = title;
    if (description !== undefined) req.task.description = description;
    if (assignee !== undefined) {
      if (assignee) {
        const isMember = req.project.members.find(
          (m) => m.user.toString() === assignee
        );
        if (!isMember) {
          return res
            .status(400)
            .json({ error: 'Assignee must be a project member' });
        }
      }
      req.task.assignee = assignee || null;
    }
    if (status !== undefined) {
      if (!['todo', 'in_progress', 'done'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      req.task.status = status;
    }
    if (dueDate !== undefined) req.task.dueDate = dueDate || null;

    await req.task.save();
    const populated = await Task.findById(req.task._id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email');
    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
});

// Delete task (admin only)
router.delete('/:id', auth, loadTask, async (req, res, next) => {
  try {
    if (req.role !== 'admin') {
      return res.status(403).json({ error: 'Admin role required to delete tasks' });
    }
    await req.task.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
