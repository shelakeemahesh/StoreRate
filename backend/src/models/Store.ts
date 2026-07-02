import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class Store extends Model {
  public id!: string;
  public name!: string;
  public email!: string;
  public address!: string;
  public ownerId!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Store.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        len: {
          args: [20, 60],
          msg: 'Store Name must be between 20 and 60 characters.',
        },
      },
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: {
        name: 'stores_email_key',
        msg: 'Store Email is already registered.',
      },
      validate: {
        isEmail: {
          msg: 'Store Email must follow standard email validation rules.',
        },
      },
    },
    address: {
      type: DataTypes.STRING(400),
      allowNull: false,
      validate: {
        len: {
          args: [0, 400],
          msg: 'Store Address cannot exceed 400 characters.',
        },
      },
    },
    ownerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  },
  {
    sequelize,
    modelName: 'Store',
    tableName: 'stores',
    underscored: true,
  }
);
