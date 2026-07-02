import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { sequelize, User, Store, Rating, StoreApplication } from '../models';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// Password & Email Regex Validation
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Admin Guard
router.use(authenticateToken, requireRole(['admin']));

// 1. GET ADMIN DASHBOARD STATS
router.get('/stats', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const totalUsers = await User.count();
    const totalStores = await Store.count();
    const totalRatings = await Rating.count();

    return res.json({
      totalUsers,
      totalStores,
      totalRatings,
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 2. ADD NEW NORMAL/ADMIN USER
router.post('/users', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const { name, email, password, address, role } = req.body;

    if (!role || !['admin', 'user'].includes(role)) {
      return res.status(400).json({ message: 'Role must be either admin or user.' });
    }

    // Validation
    if (!name || name.length < 20 || name.length > 60) {
      return res.status(400).json({ message: 'Name must be between 20 and 60 characters.' });
    }

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Must follow standard email validation rules.' });
    }

    if (!password || !PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        message:
          'Password must be 8-16 characters and include at least one uppercase letter and one special character.',
      });
    }

    if (!address || address.length > 400) {
      return res.status(400).json({ message: 'Address cannot exceed 400 characters.' });
    }

    // Check email uniqueness
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      address,
      role,
    });

    return res.status(201).json({
      message: `User created successfully.`,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        address: newUser.address,
        role: newUser.role,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 3. GET LIST OF ALL USERS (with filters & sorting)
router.get('/users', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const { search, role, sortBy = 'name', sortOrder = 'ASC' } = req.query;

    const whereClause: any = {};

    // Filter by role
    if (role && ['admin', 'user', 'store_owner'].includes(role as string)) {
      whereClause.role = role;
    }

    // Filter by Search (Name, Email, Address)
    if (search) {
      const searchStr = `%${search}%`;
      whereClause[Op.or] = [
        { name: { [Op.iLike]: searchStr } },
        { email: { [Op.iLike]: searchStr } },
        { address: { [Op.iLike]: searchStr } },
      ];
    }

    // Ensure sort fields are valid
    const validSortFields = ['name', 'email', 'address', 'role', 'created_at'];
    const orderField = validSortFields.includes(sortBy as string) ? (sortBy as string) : 'name';
    const orderDirection = (sortOrder as string).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const users = await User.findAll({
      where: whereClause,
      attributes: { exclude: ['password'] },
      order: [[orderField, orderDirection]],
    });

    return res.json(users);
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 4. GET USER DETAILS (If store owner, display average rating too)
router.get('/users/:id', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const userData: any = user.toJSON();

    if (user.role === 'store_owner') {
      const store = await Store.findOne({
        where: { ownerId: user.id },
        include: [
          {
            model: Rating,
            as: 'ratings',
            attributes: [],
          },
        ],
        attributes: [
          'id',
          'name',
          [
            sequelize.fn('COALESCE', sequelize.fn('AVG', sequelize.col('ratings.rating')), 0),
            'averageRating',
          ],
        ],
        group: ['Store.id'],
        subQuery: false,
      });

      if (store) {
        const storeJson = store.toJSON() as any;
        userData.store = {
          id: storeJson.id,
          name: storeJson.name,
          averageRating: parseFloat(parseFloat(storeJson.averageRating).toFixed(2)),
        };
      } else {
        userData.store = null;
      }
    }

    return res.json(userData);
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 5. ADD NEW STORE & OWNER (Transaction-based)
router.post('/stores', async (req: AuthRequest, res: Response): Promise<any> => {
  const transaction = await sequelize.transaction();
  try {
    const {
      storeName,
      storeEmail,
      storeAddress,
      ownerName,
      ownerEmail,
      ownerPassword,
      ownerAddress,
    } = req.body;

    // Validate Store details
    if (!storeName || storeName.length < 20 || storeName.length > 60) {
      return res.status(400).json({ message: 'Store Name must be between 20 and 60 characters.' });
    }
    if (!storeEmail || !EMAIL_REGEX.test(storeEmail)) {
      return res.status(400).json({ message: 'Store Email must be valid.' });
    }
    if (!storeAddress || storeAddress.length > 400) {
      return res.status(400).json({ message: 'Store Address cannot exceed 400 characters.' });
    }

    // Validate Owner details
    if (!ownerName || ownerName.length < 20 || ownerName.length > 60) {
      return res.status(400).json({ message: 'Owner Name must be between 20 and 60 characters.' });
    }
    if (!ownerEmail || !EMAIL_REGEX.test(ownerEmail)) {
      return res.status(400).json({ message: 'Owner Email must be valid.' });
    }
    if (!ownerPassword || !PASSWORD_REGEX.test(ownerPassword)) {
      return res.status(400).json({
        message: 'Owner Password must be 8-16 chars with at least 1 uppercase and 1 special char.',
      });
    }
    if (!ownerAddress || ownerAddress.length > 400) {
      return res.status(400).json({ message: 'Owner Address cannot exceed 400 characters.' });
    }

    // Check if emails exist
    const existingUser = await User.findOne({ where: { email: ownerEmail } });
    if (existingUser) {
      return res.status(400).json({ message: 'Owner email is already registered.' });
    }

    const existingStore = await Store.findOne({ where: { email: storeEmail } });
    if (existingStore) {
      return res.status(400).json({ message: 'Store email is already registered.' });
    }

    // 1. Create Store Owner User
    const hashedPassword = await bcrypt.hash(ownerPassword, 10);
    const newOwner = await User.create(
      {
        name: ownerName,
        email: ownerEmail,
        password: hashedPassword,
        address: ownerAddress,
        role: 'store_owner',
      },
      { transaction }
    );

    // 2. Create Store linked to Owner
    const newStore = await Store.create(
      {
        name: storeName,
        email: storeEmail,
        address: storeAddress,
        ownerId: newOwner.id,
      },
      { transaction }
    );

    await transaction.commit();

    return res.status(201).json({
      message: 'Store and Owner created successfully.',
      store: newStore,
      owner: {
        id: newOwner.id,
        name: newOwner.name,
        email: newOwner.email,
        role: newOwner.role,
      },
    });
  } catch (error: any) {
    await transaction.rollback();
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 6. GET LIST OF STORES WITH RATINGS (with filters & sorting)
router.get('/stores', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const { search, sortBy = 'name', sortOrder = 'ASC' } = req.query;

    const whereClause: any = {};

    if (search) {
      const searchStr = `%${search}%`;
      whereClause[Op.or] = [
        { name: { [Op.iLike]: searchStr } },
        { email: { [Op.iLike]: searchStr } },
        { address: { [Op.iLike]: searchStr } },
      ];
    }

    // Sorting fields verification
    const validSortFields = ['name', 'email', 'address', 'averageRating'];
    const orderField = validSortFields.includes(sortBy as string) ? (sortBy as string) : 'name';
    const orderDirection = (sortOrder as string).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    // We fetch stores and join with ratings.
    // To sort by average rating, we use the custom alias.
    const orderClause =
      orderField === 'averageRating'
        ? [[sequelize.literal('average_rating'), orderDirection]]
        : [[orderField, orderDirection]];

    const stores = await Store.findAll({
      where: whereClause,
      include: [
        {
          model: Rating,
          as: 'ratings',
          attributes: [],
        },
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email'],
        },
      ],
      attributes: [
        'id',
        'name',
        'email',
        'address',
        'ownerId',
        [
          sequelize.fn('COALESCE', sequelize.fn('AVG', sequelize.col('ratings.rating')), 0),
          'averageRating',
        ],
      ],
      group: ['Store.id', 'owner.id'],
      order: orderClause as any,
    });

    const formattedStores = stores.map((store) => {
      const json = store.toJSON() as any;
      return {
        ...json,
        averageRating: parseFloat(parseFloat(json.averageRating).toFixed(2)),
      };
    });

    return res.json(formattedStores);
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 7. GET ALL STORE APPLICATIONS
router.get('/applications', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const { status } = req.query;
    const whereClause: any = {};
    if (status) {
      whereClause.status = status;
    }
    const applications = await StoreApplication.findAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
    });
    return res.json(applications);
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 8. APPROVE STORE APPLICATION
router.post('/applications/:id/approve', async (req: AuthRequest, res: Response): Promise<any> => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const application = await StoreApplication.findByPk(id);

    if (!application) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Store application not found.' });
    }

    if (application.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({ message: `Store application is already ${application.status}.` });
    }

    // Double-check email uniqueness in active users & stores before final insert
    const existingUser = await User.findOne({ where: { email: application.ownerEmail }, transaction });
    if (existingUser) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Owner email is already registered.' });
    }

    const existingStore = await Store.findOne({ where: { email: application.storeEmail }, transaction });
    if (existingStore) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Store email is already registered.' });
    }

    // 1. Create Store Owner user (password is already hashed)
    const newOwner = await User.create({
      name: application.ownerName,
      email: application.ownerEmail,
      password: application.ownerPassword,
      address: application.ownerAddress,
      role: 'store_owner',
    }, { transaction });

    // 2. Create Store linked to the newly created Owner
    const newStore = await Store.create({
      name: application.storeName,
      email: application.storeEmail,
      address: application.storeAddress,
      ownerId: newOwner.id,
    }, { transaction });

    // 3. Mark application status as approved
    application.status = 'approved';
    await application.save({ transaction });

    await transaction.commit();

    return res.json({
      message: 'Store application approved successfully. Shop and Owner registered.',
      store: newStore,
      owner: {
        id: newOwner.id,
        name: newOwner.name,
        email: newOwner.email,
        role: newOwner.role,
      },
    });
  } catch (error: any) {
    await transaction.rollback();
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 9. REJECT STORE APPLICATION
router.post('/applications/:id/reject', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const application = await StoreApplication.findByPk(id);

    if (!application) {
      return res.status(404).json({ message: 'Store application not found.' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({ message: `Store application is already ${application.status}.` });
    }

    // Mark application status as rejected
    application.status = 'rejected';
    await application.save();

    return res.json({
      message: 'Store application rejected successfully.',
      applicationId: application.id,
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

export default router;
