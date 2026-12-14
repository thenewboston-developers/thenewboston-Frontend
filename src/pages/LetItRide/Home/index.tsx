import CasinoSession from 'components/Casino/Session';

import * as S from '../Styles';
import Table from '../Table';

const Home = () => (
  <S.Container>
    <S.Content>
      <CasinoSession>
        <Table />
      </CasinoSession>
    </S.Content>
  </S.Container>
);

export default Home;
