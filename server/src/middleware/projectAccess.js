const Project = require('../models/Project');

module.exports = async function projectAccess(req, res, next) {
  try {
    const projectId = req.params.id || req.params.projectId;
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID required' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const member = project.members.find(
      (m) => m.user.toString() === req.userId
    );
    if (!member) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    req.project = project;
    req.role = member.role;
    next();
  } catch (err) {
    next(err);
  }
};
