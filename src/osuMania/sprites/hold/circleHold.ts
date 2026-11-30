import type { HoldData } from "@/lib/beatmapParser";
import { Container, Graphics, Sprite, Texture } from "pixi.js";
import type { Game } from "../../game";
import { CircleTap } from "../tap/circleTap";
import { Hold } from "./hold";

export class CircleHold extends Hold {
  declare protected body: Sprite;
  protected head?: Sprite;

  constructor(game: Game, holdData: HoldData) {
    super(game, holdData);

    const width = this.game.scaledColumnWidth * this.game.settings.noteScale;
    const bodyWidth = width * this.game.settings.skin.holdBodyWidth;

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

    const tail = new Graphics()
      .circle(0, 0, bodyWidth / 2)
      .fill(game.laneColors[holdData.column].hold);
    this.view.addChild(tail);

    this.head = CircleTap.getSprite(game, holdData.column, true);
    this.head.anchor.x = 0.5;
    this.view.addChild(this.head);

    this.game.notesContainer.addChild(this.view);
  }
}
