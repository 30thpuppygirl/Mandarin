import * as Sequelize from "sequelize";
import { DataTypes, Model, Optional } from "sequelize";

export interface retirementsAttributes {
  userId: string;
  guildId: string;
  lastRetirement: Date;
}

export type retirementsPk = "userId";
export type retirementsId = retirements[retirementsPk];
export type retirementsOptionalAttributes = "lastRetirement";
export type retirementsCreationAttributes = Optional<
  retirementsAttributes,
  retirementsOptionalAttributes
>;

export class retirements
  extends Model<retirementsAttributes, retirementsCreationAttributes>
  implements retirementsAttributes
{
  declare userId: string;
  declare guildId: string;
  declare lastRetirement: Date;
  declare createdAt: Date;
  declare updatedAt: Date;

  static initModel(sequelize: Sequelize.Sequelize): typeof retirements {
    return retirements.init(
      {
        userId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
          primaryKey: true,
        },
        guildId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
        },
        lastRetirement: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: Sequelize.Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      {
        sequelize,
        tableName: "retirements",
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
