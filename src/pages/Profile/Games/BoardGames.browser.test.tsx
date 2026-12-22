import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {execFileSync} from 'child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'fs';
import {tmpdir} from 'os';
import {join} from 'path';

import GlobalStyle from 'styles/components/GlobalStyle';

import {OutletContainer} from '../Layout/Styles';

import BoardGames from './BoardGames';
import {Container, Section, SectionHead, SectionNote, SectionTitle} from './Styles';

const records = [
  ['dots_and_boxes', 1, 0, 15],
  ['battleship', 1, 0, 16],
  ['chess', 2, 3, 5],
  ['checkers', 0, 0, 1],
  ['mancala', 0, 3, 0],
  ['hex', 7, 0, 0],
  ['reversi', 13254, 2463, 16998],
] as const;

const games = records.map(([game, won, drawn, lost]) => ({
  game,
  won,
  drawn,
  lost,
  played: won + drawn + lost,
  earned: 0,
  rating: null,
  rating_rank: null,
  last_played_at: '2026-12-10T10:00:00Z',
}));

// One-off cross-viewport checks for the PR, using the runner's Chrome.
test('board card layout and axe checks at desktop, tablet and phone widths', async () => {
  (globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('main');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <MemoryRouter>
        <GlobalStyle />
        <OutletContainer>
          <Container>
            <Section aria-labelledby="title">
              <SectionHead>
                <SectionTitle id="title">Board games</SectionTitle>
                <SectionNote>Finished matches, against members and the computer</SectionNote>
              </SectionHead>
              <BoardGames games={games} />
            </Section>
          </Container>
        </OutletContainer>
      </MemoryRouter>,
    ),
  );

  const styles = Array.from(document.querySelectorAll('style'), (node) => node.textContent).join('\n');
  const fonts = ['Regular', 'SemiBold', 'Bold']
    .map((name, index) => {
      const data = readFileSync('src/styles/fonts/OpenSans/OpenSans-' + name + '.woff2', 'base64');
      return (
        '@font-face {font-family: OpenSans; font-weight: ' +
        [400, 600, 700][index] +
        '; src: url(data:font/woff2;base64,' +
        data +
        ')}'
      );
    })
    .join('\n');
  container.querySelectorAll('img').forEach((image) => {
    image.src = 'data:image/webp;base64,' + readFileSync('src/assets/' + image.getAttribute('src'), 'base64');
  });
  const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const html = `<!doctype html><html lang="en"><title>Games</title>
    <style>${styles}\n${fonts}</style>${container.outerHTML}
    <script>${axe}</script>
    <script>
    window.onload=async()=>{
      const errors=[];
      try {
        await document.fonts.ready;
        const board=document.querySelector('section');
        const items=[...board.querySelectorAll('li')];
        const columns=items.filter(item=>item.offsetTop===items[0].offsetTop).length;
        if(columns!==(innerWidth>=768?2:1))errors.push('columns '+columns);
        for(const el of [board,...board.querySelectorAll('*')]){
          if(el.clientWidth && el.scrollWidth>el.clientWidth+1)errors.push('overflow '+el.textContent.slice(0,35));
        }
        const games=${JSON.stringify(games)};
        for(const [i,card] of items.entries()){
          const game=games[i];
          const bar=card.querySelector('[aria-hidden=true]');
          const width=bar.getBoundingClientRect().width;
          const counts=[game.won,game.drawn,game.lost];
          if(!width || counts.some((count,j)=>Math.abs(bar.children[j].getBoundingClientRect().width-count/game.played*width)>.1))errors.push('proportions '+game.game);
          const labels=bar.nextElementSibling;
          if(labels.getBoundingClientRect().bottom>card.getBoundingClientRect().bottom)errors.push('labels clipped');
          if(i<2 && !card.textContent.includes('6% win rate'))errors.push('incorrect win rate');
        }
        const link=board.querySelector('a');
        link.focus();
        if(document.activeElement!==link || getComputedStyle(link).boxShadow==='none')errors.push('focus');
        const report=await axe.run(board);
        for(const v of report.violations)errors.push(v.id+' '+v.nodes[0].failureSummary);
      }catch(e){errors.push(e.message)}
      parent.postMessage({width:innerWidth,errors},'*');
    };
    </script></html>`;
  await act(async () => root.unmount());
  container.remove();
  expect(styles).toContain('repeating-linear-gradient');
  expect(html).toContain('6% win rate');
  const widths = [320, 375, 430, 576, 768, 1440];
  const dir = mkdtempSync(join(tmpdir(), 'board-qa-'));
  try {
    const page = join(dir, 'check.html');
    writeFileSync(join(dir, 'fixture.html'), html);
    writeFileSync(
      page,
      `<!doctype html><pre id="results"></pre><script>
      const results={};
      window.onmessage=({data})=>{
        results[data.width]=data.errors;
        document.querySelector('pre').textContent=JSON.stringify(results);
      };
      for(const width of ${JSON.stringify(widths)}){
        const frame=document.createElement('iframe');
        frame.width=width;frame.height=2000;frame.src='fixture.html';document.body.append(frame);
      }
    </script>`,
    );
    if (!process.env.GITHUB_ACTIONS) return;
    const output = execFileSync(
      'google-chrome',
      [
        '--headless',
        '--disable-gpu',
        '--disable-background-networking',
        '--user-data-dir=' + join(dir, 'chrome'),
        '--virtual-time-budget=15000',
        '--dump-dom',
        page,
      ],
      {encoding: 'utf8', timeout: 40000},
    );
    const report = output.match(/<pre id="results">(.*?)<\/pre>/)?.[1] || '{}';
    expect(JSON.parse(report)).toEqual(Object.fromEntries(widths.map((width) => [width, []])));
  } finally {
    rmSync(dir, {force: true, recursive: true});
  }
}, 55000);
