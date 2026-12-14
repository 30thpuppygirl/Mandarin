import * as Sequelize from "sequelize";
import { DataTypes, Model, Optional } from "sequelize";
import type { owned_badges } from "./owned_badges.js";

export interface badgesAttributes {
  badgeId: string;
  name: string;
  description?: string;
  guild: string;
  owner: string;
}

export type badgesPk = "badgeId";
export type badgesId = badges[badgesPk];
export type badgesOptionalAttributes = badgesPk | "description";
export type badgesCreationAttributes = Optional<
  badgesAttributes,
  badgesOptionalAttributes
>;

export class badges
  extends Model<badgesAttributes, badgesCreationAttributes>
  implements badgesAttributes
{
  declare badgeId: string;
  declare name: string;
  declare description?: string;
  declare guild: string;
  declare owner: string;
  declare createdAt: Date;
  declare updatedAt: Date;

  // badges hasMany owned_badges via badgeId
  declare owned_badges: owned_badges[];
  declare getOwned_badges: Sequelize.HasManyGetAssociationsMixin<owned_badges>;
  declare setOwned_badges: Sequelize.HasManySetAssociationsMixin<
    owned_badges,
    "badgeId"
  >;
  declare addOwned_badge: Sequelize.HasManyAddAssociationMixin<
    owned_badges,
    "badgeId"
  >;
  declare addOwned_badges: Sequelize.HasManyAddAssociationsMixin<
    owned_badges,
    "badgeId"
  >;
  declare createOwned_badge: Sequelize.HasManyCreateAssociationMixin<owned_badges>;
  declare removeOwned_badge: Sequelize.HasManyRemoveAssociationMixin<
    owned_badges,
    "badgeId"
  >;
  declare removeOwned_badges: Sequelize.HasManyRemoveAssociationsMixin<
    owned_badges,
    "badgeId"
  >;
  declare hasOwned_badge: Sequelize.HasManyHasAssociationMixin<
    owned_badges,
    "badgeId"
  >;
  declare hasOwned_badges: Sequelize.HasManyHasAssociationsMixin<
    owned_badges,
    "badgeId"
  >;
  declare countOwned_badges: Sequelize.HasManyCountAssociationsMixin;

  static initModel(sequelize: Sequelize.Sequelize): typeof badges {
    return badges.init(
      {
        badgeId: {
          type: DataTypes.UUID,
          allowNull: false,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        name: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        guild: {
          type: DataTypes.STRING(22),
          allowNull: false,
        },
        owner: {
          type: DataTypes.STRING(22),
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: "badges",
        timestamps: true,
        indexes: [
          {
            name: "PRIMARY",
            unique: true,
            using: "BTREE",
            fields: [{ name: "badgeId" }],
          },
        ],
      },
    );
  }
}
