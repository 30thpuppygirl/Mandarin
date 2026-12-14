import * as Sequelize from "sequelize";
import { DataTypes, Model, Optional } from "sequelize";

export interface charactersAttributes {
  threadId: string;
  channelId: string;
  userId: string;
  guildId: string;
}

export type charactersPk = "threadId";
export type charactersId = characters[charactersPk];
export type charactersOptionalAttributes = never;
export type charactersCreationAttributes = Optional<
  charactersAttributes,
  charactersOptionalAttributes
>;

export class characters
  extends Model<charactersAttributes, charactersCreationAttributes>
  implements charactersAttributes
{
  declare threadId: string;
  declare channelId: string;
  declare userId: string;
  declare guildId: string;
  declare createdAt: Date;
  declare updatedAt: Date;

  static initModel(sequelize: Sequelize.Sequelize): typeof characters {
    return characters.init(
      {
        threadId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
          primaryKey: true,
        },
        channelId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
        },
        userId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
        },
        guildId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: "characters",
        timestamps: true,
        indexes: [
          {
            name: "PRIMARY",
            unique: true,
            using: "BTREE",
            fields: [{ name: "threadId" }],
          },
        ],
      },
    );
  }
}
