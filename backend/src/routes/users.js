const router = require('express').Router();
const { User } = require('../models');
const { wrap, auth } = require('../middleware');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.use(auth);

// Get the logged-in user's profile.
router.get(
  '/me',
  wrap(async (req, res) => {
    res.json({ user: (await User.findById(req.user.id)).toSafeJSON() });
  })
);

// Update name, email, phone and bio.
router.put(
  '/me',
  wrap(async (req, res) => {
    const { name, email, phone, bio } = req.body;
    const user = await User.findById(req.user.id);

    if (name !== undefined) {
      if (!String(name).trim()) return res.status(400).json({ message: 'Name cannot be empty' });
      user.name = name;
    }
    if (email !== undefined) {
      if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Please enter a valid email' });
      if (await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } })) {
        return res.status(409).json({ message: 'Email is already registered' });
      }
      user.email = email;
    }
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;

    await user.save();
    res.json({ user: user.toSafeJSON() });
  })
);

// Change password; the current password must be correct.
router.put(
  '/me/password',
  wrap(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  })
);

module.exports = router;
