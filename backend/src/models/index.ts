import { sequelize } from '../config/database';
import { User } from './User';
import { Store } from './Store';
import { Rating } from './Rating';
import { StoreApplication } from './StoreApplication';

// Associations

// 1. User <-> Store (Store Owner owns 1 store)
User.hasOne(Store, {
  foreignKey: 'ownerId',
  as: 'ownedStore',
});
Store.belongsTo(User, {
  foreignKey: 'ownerId',
  as: 'owner',
});

// 2. User <-> Rating (User submits many ratings)
User.hasMany(Rating, {
  foreignKey: 'userId',
  as: 'ratings',
});
Rating.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// 3. Store <-> Rating (Store receives many ratings)
Store.hasMany(Rating, {
  foreignKey: 'storeId',
  as: 'ratings',
});
Rating.belongsTo(Store, {
  foreignKey: 'storeId',
  as: 'store',
});

export { sequelize, User, Store, Rating, StoreApplication };
