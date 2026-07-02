import { Router, Response, Request } from 'express';
import { Op } from 'sequelize';
import bcrypt from 'bcryptjs';
import { sequelize, Store, Rating, StoreApplication, User } from '../models';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// Public route: Submit Store Application
router.post('/apply', async (req: Request, res: Response): Promise<any> => {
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

    // 1. Basic validation checks
    if (!storeName || !storeEmail || !storeAddress || !ownerName || !ownerEmail || !ownerPassword || !ownerAddress) {
      return res.status(400).json({ message: 'All application fields are required.' });
    }

    if (storeName.length < 20 || storeName.length > 60) {
      return res.status(400).json({ message: 'Store name must be between 20 and 60 characters.' });
    }

    if (ownerName.length < 20 || ownerName.length > 60) {
      return res.status(400).json({ message: 'Owner name must be between 20 and 60 characters.' });
    }

    if (storeAddress.length > 400 || ownerAddress.length > 400) {
      return res.status(400).json({ message: 'Address limits cannot exceed 400 characters.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(storeEmail) || !emailRegex.test(ownerEmail)) {
      return res.status(400).json({ message: 'Must follow standard email validation rules.' });
    }

    // Password validation: 8-16 chars, 1+ uppercase, 1+ special char
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;
    if (!passwordRegex.test(ownerPassword)) {
      return res.status(400).json({
        message: 'Password must be 8-16 characters and contain at least one uppercase letter and one special character.',
      });
    }

    // 2. Uniqueness checks
    const existingUser = await User.findOne({ where: { email: ownerEmail } });
    if (existingUser) {
      return res.status(400).json({ message: 'Owner email is already registered.' });
    }

    const existingStore = await Store.findOne({ where: { email: storeEmail } });
    if (existingStore) {
      return res.status(400).json({ message: 'Store email is already registered.' });
    }

    const pendingApp = await StoreApplication.findOne({
      where: {
        [Op.or]: [
          { storeEmail },
          { ownerEmail },
        ],
        status: 'pending',
      },
    });
    if (pendingApp) {
      return res.status(400).json({ message: 'An application for this store or owner is already pending review.' });
    }

    // 3. Hash password and save request
    const hashedPassword = await bcrypt.hash(ownerPassword, 10);
    const newApplication = await StoreApplication.create({
      storeName,
      storeEmail,
      storeAddress,
      ownerName,
      ownerEmail,
      ownerPassword: hashedPassword,
      ownerAddress,
      status: 'pending',
    });

    return res.status(201).json({
      message: 'Store registration application submitted successfully! An administrator will verify and approve your shop soon.',
      applicationId: newApplication.id,
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// Universal auth required for subsequent routes
router.use(authenticateToken);

// 1. GET ALL STORES WITH RATINGS (for normal user - includes their submitted rating)
router.get('/', requireRole(['user']), async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const { search, sortBy = 'name', sortOrder = 'ASC' } = req.query;

    const whereClause: any = {};

    if (search) {
      const searchStr = `%${search}%`;
      whereClause[Op.or] = [
        { name: { [Op.iLike]: searchStr } },
        { address: { [Op.iLike]: searchStr } },
      ];
    }

    // Sort verification
    const validSortFields = ['name', 'address', 'averageRating'];
    const orderField = validSortFields.includes(sortBy as string) ? (sortBy as string) : 'name';
    const orderDirection = (sortOrder as string).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const orderClause =
      orderField === 'averageRating'
        ? [[sequelize.literal('average_rating'), orderDirection]]
        : [[orderField, orderDirection]];

    // Fetch stores. Use a subquery to get the logged-in user's rating.
    const stores = await Store.findAll({
      where: whereClause,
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
        'address',
        'email',
        [
          sequelize.fn('COALESCE', sequelize.fn('AVG', sequelize.col('ratings.rating')), 0),
          'averageRating',
        ],
        [
          sequelize.literal(`(
            SELECT rating FROM ratings 
            WHERE ratings.store_id = "Store".id 
            AND ratings.user_id = '${userId}'
            LIMIT 1
          )`),
          'userRating',
        ],
      ],
      group: ['Store.id'],
      order: orderClause as any,
    });

    const formattedStores = stores.map((store) => {
      const json = store.toJSON() as any;
      return {
        id: json.id,
        name: json.name,
        address: json.address,
        email: json.email,
        averageRating: parseFloat(parseFloat(json.averageRating).toFixed(2)),
        userRating: json.userRating ? parseInt(json.userRating, 10) : null,
      };
    });

    return res.json(formattedStores);
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

// 2. SUBMIT OR MODIFY STORE RATING
router.post('/:id/rate', requireRole(['user']), async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const storeId = req.params.id;
    const { rating } = req.body;

    const ratingVal = parseInt(rating, 10);
    if (isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      return res.status(400).json({ message: 'Rating must be an integer between 1 and 5.' });
    }

    // Verify store exists
    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    // Find if user already rated this store
    const existingRating = await Rating.findOne({
      where: { userId, storeId },
    });

    if (existingRating) {
      // Modify rating
      existingRating.rating = ratingVal;
      await existingRating.save();
      return res.json({
        message: 'Rating updated successfully.',
        rating: existingRating,
      });
    } else {
      // Create new rating
      const newRating = await Rating.create({
        userId,
        storeId,
        rating: ratingVal,
      });
      return res.status(201).json({
        message: 'Rating submitted successfully.',
        rating: newRating,
      });
    }
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

export default router;
