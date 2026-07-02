import { Router, Response } from 'express';
import { User, Store, Rating } from '../models';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// Store owner guard
router.use(authenticateToken, requireRole(['store_owner']));

// 1. GET STORE OWNER DASHBOARD DATA (with sorting for ratings list)
router.get('/dashboard', async (req: AuthRequest, res: Response): Promise<any> => {
  try {
    const ownerId = req.user!.id;
    const { sortBy = 'name', sortOrder = 'ASC' } = req.query;

    // Find the store owned by this user
    const store = await Store.findOne({
      where: { ownerId },
    });

    if (!store) {
      return res.status(404).json({
        message: 'No store registered for this owner account.',
      });
    }

    // Determine ordering
    const orderDirection = (sortOrder as string).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    let orderClause: any[] = [];

    if (sortBy === 'name') {
      orderClause = [[{ model: User, as: 'user' }, 'name', orderDirection]];
    } else if (sortBy === 'email') {
      orderClause = [[{ model: User, as: 'user' }, 'email', orderDirection]];
    } else if (sortBy === 'rating') {
      orderClause = [['rating', orderDirection]];
    } else {
      orderClause = [[{ model: User, as: 'user' }, 'name', orderDirection]];
    }

    // Get all ratings for this store, along with user details
    const ratings = await Rating.findAll({
      where: { storeId: store.id },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'address'],
        },
      ],
      order: orderClause as any,
    });

    // Compute average rating
    const totalRatings = ratings.length;
    const sumRatings = ratings.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRatings > 0 ? parseFloat((sumRatings / totalRatings).toFixed(2)) : 0;

    // Format ratings list
    const formattedRatings = ratings.map((r) => {
      const u = (r as any).user;
      return {
        ratingId: r.id,
        rating: r.rating,
        ratedAt: r.createdAt,
        user: {
          id: u?.id || '',
          name: u?.name || 'Anonymous User',
          email: u?.email || '',
          address: u?.address || '',
        },
      };
    });

    return res.json({
      store: {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address,
        averageRating,
        totalRatingsCount: totalRatings,
      },
      ratings: formattedRatings,
    });
  } catch (error: any) {
    return res.status(500).json({ message: error.message || 'Server error.' });
  }
});

export default router;
