import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { protect } from '../middleware/auth.js';
const r = Router();
const sign = (u) => ({
  token: jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  user: { id: u._id, name: u.name, email: u.email, phone: u.phone || '', role: u.role },
});
r.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (req.body.phone != null && typeof req.body.phone !== 'string') {
    return res.status(400).json({ message: 'Phone number must be text' });
  }
  const phone = (req.body.phone || '').trim();
  if (phone && (phone.length < 7 || phone.length > 32)) {
    return res.status(400).json({ message: 'Phone number must be between 7 and 32 characters' });
  }
  if (await User.findOne({ email })) return res.status(400).json({ message: 'Email already used' });
  const u = await User.create({ name, email, phone, password: await bcrypt.hash(password, 10), role: role === 'seller' ? 'seller' : 'buyer' });
  res.status(201).json(sign(u));
});
r.post('/login', async (req, res) => {
  const u = await User.findOne({ email: req.body.email });
  if (!u || !(await bcrypt.compare(req.body.password, u.password))) return res.status(400).json({ message: 'Invalid credentials' });
  res.json(sign(u));
});

r.get('/contact', protect, async (req, res) => {
  const u = await User.findById(req.user.id).select('email phone');
  if (!u) return res.status(404).json({ message: 'Account not found' });
  res.json({ email: u.email, phone: u.phone || '' });
});

r.patch('/contact', protect, async (req, res) => {
  if (req.body.phone != null && typeof req.body.phone !== 'string') {
    return res.status(400).json({ message: 'Phone number must be text' });
  }
  const phone = (req.body.phone || '').trim();
  if (phone && (phone.length < 7 || phone.length > 32)) {
    return res.status(400).json({ message: 'Phone number must be between 7 and 32 characters' });
  }
  const u = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { phone } },
    { new: true, runValidators: true },
  ).select('email phone');
  if (!u) return res.status(404).json({ message: 'Account not found' });
  res.json({ email: u.email, phone: u.phone || '' });
});

export default r;
