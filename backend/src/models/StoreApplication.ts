import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class StoreApplication extends Model {
  public id!: string;
  public storeName!: string;
  public storeEmail!: string;
  public storeAddress!: string;
  public ownerName!: string;
  public ownerEmail!: string;
  public ownerPassword!: string;
  public ownerAddress!: string;
  public status!: 'pending' | 'approved' | 'rejected';
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

StoreApplication.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    storeName: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        len: {
          args: [20, 60],
          msg: 'Store name must be between 20 and 60 characters.',
        },
      },
    },
    storeEmail: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        isEmail: {
          msg: 'Must follow standard email validation rules.',
        },
      },
    },
    storeAddress: {
      type: DataTypes.STRING(400),
      allowNull: false,
      validate: {
        len: {
          args: [0, 400],
          msg: 'Store address cannot exceed 400 characters.',
        },
      },
    },
    ownerName: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        len: {
          args: [20, 60],
          msg: 'Owner name must be between 20 and 60 characters.',
        },
      },
    },
    ownerEmail: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        isEmail: {
          msg: 'Must follow standard email validation rules.',
        },
      },
    },
    ownerPassword: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    ownerAddress: {
      type: DataTypes.STRING(400),
      allowNull: false,
      validate: {
        len: {
          args: [0, 400],
          msg: 'Owner address cannot exceed 400 characters.',
        },
      },
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      allowNull: false,
      defaultValue: 'pending',
    },
  },
  {
    sequelize,
    modelName: 'StoreApplication',
    tableName: 'store_applications',
    underscored: true,
  }
);
