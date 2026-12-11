// Every building, weapon and defense the map can show, by catalog key

import {catapult} from './catapult';
import {barricade, fortress, stoneWall} from './defenses';
import {shippingDepot} from './depot';
import {fallback} from './fallback';
import {dock, warGalley} from './harbor';
import {farm, house} from './homestead';
import {coalMine, huntingLodge, ironMine, lumberCamp, oilWell, quarry} from './industry';
import {ModelBuilder, ModelOptions} from './kit';
import {marketplace} from './marketplace';
import {batteringRam, bombard, fireThrower, scorpion, trebuchet} from './siege';
import {townHall} from './townhall';
import {foodStore, furnace, treasury, warehouse, workshop} from './works';
import {wagonYard} from './yard';

export type {ModelBuilder, ModelOptions};

export const MODELS: Record<string, ModelBuilder> = {
  barricade,
  battering_ram: batteringRam,
  bombard,
  catapult,
  coal_mine: coalMine,
  dock,
  farm,
  fire_thrower: fireThrower,
  food_store: foodStore,
  fortress,
  furnace,
  house,
  hunting_lodge: huntingLodge,
  iron_mine: ironMine,
  lumber_camp: lumberCamp,
  marketplace,
  oil_well: oilWell,
  quarry,
  scorpion,
  shipping_depot: shippingDepot,
  stone_wall: stoneWall,
  town_hall: townHall,
  treasury,
  trebuchet,
  wagon_yard: wagonYard,
  war_galley: warGalley,
  warehouse,
  workshop,
};

export const modelFor = (item: string): ModelBuilder => MODELS[item] ?? fallback;
