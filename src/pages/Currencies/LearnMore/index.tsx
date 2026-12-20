import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowDownLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, ChevronDown, Plus} from 'lucide-react';

import {MAX_MINT_AMOUNT} from 'constants/general';
import {CURRENCY_TRANSACTION_FEE} from 'constants/protocol';
import {useRequireAuthentication, useToggle} from 'hooks';
import CurrencyModal from 'modals/CurrencyModal';
import {SFC} from 'types';
import {formatNumber} from 'utils/numbers';

import coins from './assets/coins.webp';
import GuideNavigation from './GuideNavigation';
import * as S from './Styles';

const EXAMPLE_BALANCE = 1000;
const FEE = CURRENCY_TRANSACTION_FEE;

const STEPS = [
  {
    title: 'Design your currency',
    description:
      'Pick a unique ticker of 1–5 uppercase letters and upload a 512 × 512 pixel logo. Your ticker is permanent.',
  },
  {
    title: 'Mint your coins',
    description: `Choose Mint on your currency page. Add up to ${formatNumber(MAX_MINT_AMOUNT)} coins to your wallet, all at once or in batches.`,
  },
  {
    title: 'Send or sell',
    description:
      'Thank a contributor with coins in a direct message, or offer coins for sale at a price you set in TNB.',
  },
];

const QUESTIONS = [
  {
    question: 'What is TNB?',
    answer:
      'TNB is the currency you use to buy and sell other currencies on thenewboston. A price of 3 TNB means one coin costs 3 TNB.',
  },
  {
    question: 'Can I change my currency after I create it?',
    answer:
      'Your ticker stays the same. You can change your logo, add social links and edit your optional description of up to 500 characters.',
  },
  {
    question: 'Can I publish a whitepaper?',
    answer:
      'Yes. On your currency page, you can publish a whitepaper explaining how you plan to use your coins. You can edit or remove it later.',
  },
  {
    question: 'Who can mint more coins?',
    answer: `Only the owner can mint coins for a currency they create here. You can mint all ${formatNumber(MAX_MINT_AMOUNT)} at once or start small and add more later. Each batch goes to your wallet.`,
  },
  {
    question: 'Who can see the coins I send?',
    answer:
      '“Send and post” shares the recipient, amount and message on the public feed. To send privately, choose “Send coins” in a one-to-one chat.',
  },
  {
    question: 'Are there fees?',
    answer: `Sending coins to another member and trading on thenewboston are free. Deposits and withdrawals on external networks each cost ${FEE} coin.`,
  },
];

const WalletExample = () => {
  const [reserved, setReserved] = useState(250);
  const available = formatNumber(EXAMPLE_BALANCE - reserved);

  return (
    <S.WalletExample>
      <S.ExampleHeading>Example wallet</S.ExampleHeading>
      <S.Total>{formatNumber(EXAMPLE_BALANCE)} coins</S.Total>
      <S.Range
        aria-label="Coins offered for sale"
        aria-valuetext={`${reserved} in open orders, ${available} available`}
        max={EXAMPLE_BALANCE}
        min={0}
        onChange={(event) => setReserved(event.target.valueAsNumber)}
        type="range"
        value={reserved}
      />
      <S.Balances>
        <div>
          <dt>In open orders</dt>
          <dd>{formatNumber(reserved)}</dd>
        </div>
        <div>
          <dt>Available</dt>
          <dd>{available}</dd>
        </div>
      </S.Balances>
      <S.Hint>Move the slider to change how many coins you offer for sale.</S.Hint>
    </S.WalletExample>
  );
};

const LearnMore: SFC = ({className}) => {
  const [currencyModalIsOpen, toggleCurrencyModal] = useToggle(false);
  const requireAuthentication = useRequireAuthentication();

  const handleCreateCurrencyClick = () => {
    if (requireAuthentication('create your own currency')) toggleCurrencyModal();
  };

  return (
    <>
      <S.Container className={className}>
        <S.Content>
          <S.Hero id="guide-top">
            <S.HeroCopy>
              <S.Eyebrow>
                <BookOpen aria-hidden size={17} />
                Currency guide
              </S.Eyebrow>
              <S.Title>Create your own currency</S.Title>
              <S.Description>
                Mint coins for your community. Send them to friends, reward contributors, or trade them for TNB.
              </S.Description>
              <S.Actions>
                <S.CreateButton onClick={handleCreateCurrencyClick} type="button">
                  <Plus aria-hidden size={18} />
                  Create currency
                </S.CreateButton>
                <Link to="/currencies/home">
                  Browse currencies <ArrowRight aria-hidden size={17} />
                </Link>
              </S.Actions>
            </S.HeroCopy>
            <S.Artwork alt="" height={800} src={coins} width={1200} />
          </S.Hero>

          <GuideNavigation />

          <S.Steps aria-label="Getting started" id="guide-currency">
            {STEPS.map(({description, title}, index) => (
              <S.Step key={title}>
                <S.Number aria-hidden>{index + 1}</S.Number>
                <S.Illustration $index={index} />
                <h2>{title}</h2>
                <p>{description}</p>
              </S.Step>
            ))}
          </S.Steps>

          <S.Section aria-labelledby="wallet-heading" id="guide-wallet">
            <S.Copy>
              <h2 id="wallet-heading">Your wallet</h2>
              <p>
                Coins you mint, buy or receive appear in your wallet automatically. Select a currency to see its balance
                and transaction history under <strong>Activity</strong>.
              </p>
              <p>
                You can spend your <strong>available</strong> coins. Coins in <strong>open orders</strong> still belong
                to you, but you can’t spend them while they’re up for sale.
              </p>
              <Link to="/wallets/home">
                Open wallet <ArrowRight aria-hidden size={16} />
              </Link>
            </S.Copy>
            <WalletExample />
          </S.Section>

          <S.Section aria-labelledby="trading-heading" id="guide-trading">
            <S.Copy>
              <h2 id="trading-heading">Buying and selling</h2>
              <p>
                Open a <Link to="/currencies/home">currency page</Link> to trade for TNB. Choose <strong>Buy</strong> to
                see the lowest asking prices or <strong>Sell</strong> to see the highest offer.
              </p>
              <p>
                You can also set your own price. Until someone matches it, your order reserves the coins you’re selling
                or the TNB you’re offering. Cancel the unfilled part to release them.
              </p>
              <Link to="/wallets/orders">
                View orders <ArrowRight aria-hidden size={16} />
              </Link>
            </S.Copy>
            <S.TradeExample>
              <S.ExampleHeading>Example trade</S.ExampleHeading>
              <S.Receipt>
                <div>
                  <dt>Your offer for 10 coins</dt>
                  <dd>5 TNB each</dd>
                </div>
                <div>
                  <dt>Seller’s price</dt>
                  <dd>4 TNB each</dd>
                </div>
                <div>
                  <dt>You pay</dt>
                  <dd>40 TNB</dd>
                </div>
              </S.Receipt>
              <S.Hint>Trades use the seller’s price. You get 10 TNB back in your wallet.</S.Hint>
            </S.TradeExample>
          </S.Section>

          <S.Transfers aria-labelledby="external-heading" id="guide-external">
            <h2 id="external-heading">Deposits and withdrawals</h2>
            <p>
              Only currencies with an external network have these options in your wallet. Each transfer costs {FEE}{' '}
              coin.
            </p>
            <S.Directions>
              <S.Direction>
                <h3>
                  <ArrowDownLeft aria-hidden size={21} /> Deposit
                </h3>
                <p>
                  Send coins from the external network to your deposit address. Refresh the deposit balance, then select{' '}
                  <strong>Move to wallet</strong>.
                </p>
                <S.FeeExample>
                  Deposit 100 coins <ArrowRight aria-hidden size={16} /> Receive {100 - FEE}
                </S.FeeExample>
              </S.Direction>
              <S.Direction>
                <h3>
                  <ArrowUpRight aria-hidden size={21} /> Withdraw
                </h3>
                <p>
                  Enter the amount to send and the account number on the external network. Check the total, including
                  the fee, before you confirm.
                </p>
                <S.FeeExample>
                  Withdraw 100 coins <ArrowRight aria-hidden size={16} /> Pay {100 + FEE}
                </S.FeeExample>
              </S.Direction>
            </S.Directions>
          </S.Transfers>

          <S.Questions aria-labelledby="questions-heading" id="guide-questions">
            <S.Copy>
              <h2 id="questions-heading">Frequently asked questions</h2>
              <a href="#guide-top">
                Back to top <ArrowUp aria-hidden size={16} />
              </a>
            </S.Copy>
            <S.Answers>
              {QUESTIONS.map(({answer, question}) => (
                <details key={question}>
                  <summary>
                    {question}
                    <ChevronDown aria-hidden size={19} />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </S.Answers>
          </S.Questions>
        </S.Content>
      </S.Container>
      {currencyModalIsOpen && <CurrencyModal close={toggleCurrencyModal} />}
    </>
  );
};

export default LearnMore;
