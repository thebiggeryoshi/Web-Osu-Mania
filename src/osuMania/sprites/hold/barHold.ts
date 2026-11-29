import type { HoldData } from "@/lib/beatmapParser";
import { Container, Sprite, Texture } from "pixi.js";
import type { Game } from "../../game";
import { BarTap } from "../tap/barTap";
import { Hold } from "./hold";

export class BarHold extends Hold {
  declare protected body: Sprite;
  declare protected head?: Sprite;

  constructor(game: Game, holdData: HoldData) {
    super(game, holdData);

    const width = game.scaledColumnWidth;
    const height = width * 0.4;
    const bodyWidth = width * game.settings.skin.holdBodyWidth;

    this.body = Sprite.from(Texture.WHITE);
    this.body.anchor.x = 0.5;
    this.body.width = bodyWidth;
    this.body.tint = game.laneColors[holdData.column].hold;

    this.view = new Container();
    this.view.addChild(this.body);
    this.view.x =
      holdData.column * (game.scaledColumnWidth + game.settings.laneSpacing) +
      game.scaledColumnWidth / 2;
    this.view.visible = false;

    if (
      game.settings.darkerHoldNotes ||
      game.settings.skin.colors.mode === "custom"
    ) {
      const tail = Sprite.from(Texture.WHITE);
      tail.anchor.set(0.5, 1);
      tail.width = bodyWidth;
      tail.height = height;
      tail.tint = game.laneColors[holdData.column].hold;
      this.view.addChild(tail);

      this.head = BarTap.getSprite(game, holdData.column, true);
      this.head.anchor.x = 0.5;
      this.view.addChild(this.head);
    }

    this.game.notesContainer.addChild(this.view);
  }
}
