import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class Rating extends Model {
  public id!: string;
  public userId!: string;
  public storeId!: string;
  public rating!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Rating.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    storeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'stores',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: {
          args: [1],
          msg: 'Rating must be at least 1.',
        },
        max: {
          args: [5],
          msg: 'Rating cannot exceed 5.',
        },
      },
    },
  },
  {
    sequelize,
    modelName: 'Rating',
    tableName: 'ratings',
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'store_id'],
        name: 'ratings_user_store_unique',
      },
    ],
  }
);
