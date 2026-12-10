import {ArrowRight, Hammer, Map, Moon, Repeat2, Sun} from 'lucide-react';

import ItemIcon from '../art/ItemIcon';

import * as S from './BuildingsStyles';

const Buildings = ({onOpenWorld}: {onOpenWorld: () => void}) => (
  <S.Card>
    <S.BuildingsCard>
      <div>
        <S.Eyebrow>
          <Hammer size={14} /> Buildings
        </S.Eyebrow>
        <h2>Work that runs on its own</h2>
        <S.Muted>
          Farms, docks, mines and camps keep producing without you. Each holds what it makes and stops when it is full,
          until someone collects it into the warehouse or the food store. Collect on the world map, or from the
          warehouse and the food store. Buildings are placed and upgraded on the world map.
        </S.Muted>
        <S.BuildingsAction>
          <S.Button onClick={onOpenWorld} type="button">
            <Map size={16} />
            Open world map
          </S.Button>
        </S.BuildingsAction>
      </div>
      <S.Production>
        <S.ProductionHeading>
          <Moon aria-hidden="true" size={14} />
          Away from the game. Still producing.
        </S.ProductionHeading>
        <S.ProductionSteps>
          <li>
            <S.StepArt aria-hidden="true">
              <ItemIcon item="farm" size={64} />
            </S.StepArt>
            <S.FlowArrow aria-hidden="true">
              <ArrowRight size={18} />
            </S.FlowArrow>
            <span>Build once</span>
          </li>
          <li>
            <S.StepArt aria-hidden="true">
              <S.DayNight>
                <Sun size={23} />
                <Repeat2 size={29} />
                <Moon size={21} />
              </S.DayNight>
            </S.StepArt>
            <S.FlowArrow aria-hidden="true">
              <ArrowRight size={18} />
            </S.FlowArrow>
            <span>Produce while away</span>
          </li>
          <li>
            <S.StepArt aria-hidden="true">
              <S.Harvest>
                <ItemIcon item="wheat" size={36} />
                <ItemIcon item="wheat" size={48} />
                <ItemIcon item="wheat" size={36} />
              </S.Harvest>
            </S.StepArt>
            <span>Collect later</span>
          </li>
        </S.ProductionSteps>
        <figcaption>
          Your queue stays free. Goods wait at the building.
          <br />
          Production pauses when full.
        </figcaption>
      </S.Production>
    </S.BuildingsCard>
  </S.Card>
);

export default Buildings;
