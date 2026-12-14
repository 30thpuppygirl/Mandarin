import * as Sequelize from "sequelize";
import { DataTypes, Model, Optional } from "sequelize";
import type { badges, badgesId } from "./badges.js";

export interface owned_badgesAttributes {
  userId: string;
  badgeId: string;
  guild: string;
}

export type owned_badgesOptionalAttributes = never;
export type owned_badgesCreationAttributes = Optional<
  owned_badgesAttributes,
  owned_badgesOptionalAttributes
>;

export class owned_badges
  extends Model<owned_badgesAttributes, owned_badgesCreationAttributes>
  implements owned_badgesAttributes
{
  declare userId: string;
  declare badgeId: string;
  declare guild: string;
  declare createdAt: Date;
  declare updatedAt: Date;

  // owned_badges belongsTo badges via badgeId
  declare badge: badges;
  declare getBadge: Sequelize.BelongsToGetAssociationMixin<badges>;
  declare setBadge: Sequelize.BelongsToSetAssociationMixin<badges, badgesId>;
  declare createBadge: Sequelize.BelongsToCreateAssociationMixin<badges>;

  static initModel(sequelize: Sequelize.Sequelize): typeof owned_badges {
    return owned_badges.init(
      {
        userId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
        },
        badgeId: {
          type: DataTypes.UUID,
          allowNull: false,
          references: {
            model: "badges",
            key: "badgeId",
          },
        },
        guild: {
          type: DataTypes.STRING(22),
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: "owned_badges",
        timestamps: true,
        indexes: [
          {
            name: "FK_owned_badges_badges",
            using: "BTREE",
            fields: [{ name: "badgeId" }],
          },
        ],
      },
    );
  }
}
