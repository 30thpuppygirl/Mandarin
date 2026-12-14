import * as Sequelize from "sequelize";
import { DataTypes, Model, Optional } from "sequelize";

export interface consentAttributes {
  userId: string;
  permissions: string;
}

export type consentPk = "userId";
export type consentId = consent[consentPk];
export type consentOptionalAttributes = never;
export type consentCreationAttributes = Optional<
  consentAttributes,
  consentOptionalAttributes
>;

export class consent
  extends Model<consentAttributes, consentCreationAttributes>
  implements consentAttributes
{
  declare userId: string;
  declare permissions: string;
  declare createdAt: Date;
  declare updatedAt: Date;

  static initModel(sequelize: Sequelize.Sequelize): typeof consent {
    return consent.init(
      {
        userId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
          primaryKey: true,
        },
        permissions: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: "consent",
        timestamps: true,
        indexes: [
          {
            name: "PRIMARY",
            unique: true,
            using: "BTREE",
            fields: [{ name: "userId" }],
          },
        ],
      },
    );
  }
}
