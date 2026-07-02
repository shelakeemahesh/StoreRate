import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Store } from '../models';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key';

// Password Validation Regex
// 8-16 characters, must include at least one uppercase letter and one special character
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// REGISTER NORMAL USER
router.post('/register', async (req, res): Promise<any> => {
  try {
    const { name, email, password, address } = req.body;

    // Validation
    if (!name || name.length < 20 || name.length > 60) {
      return res.status(400).json({
        message: 'Name must be between 20 and 60 characters.',
      });
    }

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        message: 'Must follow standard email validation rules.',
      });
    }

    if (!password || !PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        message:
          'Password must be 8-16 characters and include at least one uppercase letter and one special character.',
      });
    }

    if (!address || address.length > 400) {
      return res.status(400).json({
        message: 'Address cannot exceed 400 characters.',
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        message: 'Email is already registered.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      address,
      role: 'user', // only normal users can sign up
    });

    return res.status(201).json({
      message: 'Registration successful! You can now log in.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
        role: user.role,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// UNIVERSAL LOGIN
router.post('/login', async (req, res): Promise<any> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Check if store owner to attach store id
    let storeId: string | null = null;
    if (user.role === 'store_owner') {
      const store = await Store.findOne({ where: { ownerId: user.id } });
      if (store) {
        storeId = store.id;
      }
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        storeId,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// GET CURRENT PROFILE
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: req.user.role === 'store_owner' ? ['ownedStore'] : [],
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json(user);
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// CHANGE PASSWORD
router.put('/change-password', authenticateToken, async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Old and new passwords are required.' });
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      return res.status(400).json({
        message:
          'New password must be 8-16 characters and include at least one uppercase letter and one special character.',
      });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await user.save();

    return res.json({ message: 'Password updated successfully.' });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

export default router;
