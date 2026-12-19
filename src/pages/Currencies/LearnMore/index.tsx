import {Link} from 'react-router-dom';
import {
  mdiBullhornOutline,
  mdiCartOutline,
  mdiChevronDown,
  mdiCircleMultipleOutline,
  mdiClockOutline,
  mdiFormatListBulleted,
  mdiHandCoinOutline,
  mdiHistory,
  mdiSendOutline,
  mdiSwapHorizontal,
  mdiTagOutline,
  mdiWalletOutline,
} from '@mdi/js';
import MdiIcon from '@mdi/react';

import BannerArt from 'components/BannerArt';
import PageHeader from 'components/PageHeader';
import {MAX_MINT_AMOUNT} from 'constants/general';
import {BannerArtVariant} from 'enums';
import {useRequireAuthentication, useToggle} from 'hooks';
import CurrencyModal from 'modals/CurrencyModal';
import {SFC} from 'types';
import {formatNumber} from 'utils/numbers';

import coinsBeingSent from './assets/coins-being-sent.png';
import coinsFlowingIntoWallet from './assets/coins-flowing-into-wallet.png';
import currencyCreation from './assets/currency-creation.png';
import depositProcess from './assets/deposit-process.png';
import sendingCoinsToFriend from './assets/sending-coins-to-friend.png';
import withdrawalProcess from './assets/withdrawal-process.png';
import * as S from './Styles';

const MAX_MINT_AMOUNT_TEXT = formatNumber(MAX_MINT_AMOUNT);

const FEATURES = [
  {
    description: `Create up to ${MAX_MINT_AMOUNT_TEXT} coins, all at once or a little at a time.`,
    icon: mdiCircleMultipleOutline,
    title: 'Mint coins',
  },
  {
    description: 'Every currency can be bought and sold for TNB, right on its own page.',
    icon: mdiSwapHorizontal,
    title: 'Buy and sell',
  },
  {
    description: 'Send coins instantly to anyone on the platform.',
    icon: mdiSendOutline,
    title: 'Send to anyone',
  },
];

// Deposits and withdrawals, for the currencies that also live on a network of their own
const EXTERNAL_STEPS = [
  {
    description:
      'Your wallet of an external currency has a deposit address. Send coins to it from an app such as tnbOS, then press Deposit: the coins are added to your wallet, minus a fee of 1 coin.',
    illustration: depositProcess,
    illustrationAlt: 'Coins moving from an external network through a deposit into a wallet',
    title: 'Deposit',
  },
  {
    description:
      'Enter the account on the network and an amount. The coins leave your wallet and arrive on the network within seconds, minus a fee of 1 coin.',
    illustration: withdrawalProcess,
    illustrationAlt: 'Coins moving from a wallet through thenewboston to an account on an external network',
    title: 'Withdraw',
  },
];

const QUESTIONS = [
  {
    answer:
      'They are still yours. An offer to sell sets its coins aside until somebody buys them or you cancel, and an offer to buy does the same with the TNB it may cost. Your wallet shows what is available and what is in open orders, and Orders lists every offer with a button to cancel it.',
    question: 'I offered coins for sale. Where did they go?',
  },
  {
    answer:
      'Sending coins, buying and selling are free and instant. Deposits from and withdrawals to an external network cost 1 coin each.',
    question: 'Are there fees?',
  },
  {
    answer:
      "You can update your currency's description, logo, and social links anytime. However, the ticker symbol is permanent and cannot be changed once created.",
    question: 'Can I change my currency details later?',
  },
  {
    answer: `Each currency can have up to ${MAX_MINT_AMOUNT_TEXT} coins in total. You can mint them all at once or in smaller batches over time.`,
    question: 'How many coins can I mint?',
  },
  {
    answer: 'Straight to your wallet. From there you can send them to other members or offer them for sale.',
    question: 'Where do newly minted coins go?',
  },
  {
    answer:
      'A ticker is up to 5 uppercase letters and must be unique, so pick something short and memorable. Logos must be exactly 512 x 512 pixels.',
    question: 'What do I need for a ticker and a logo?',
  },
  {
    answer:
      "Yes. As the owner you can add a whitepaper to your currency's page to explain its purpose and plans, and you can edit or delete it whenever you like.",
    question: 'Can I publish a whitepaper?',
  },
];

// What buying and selling comes down to
const TRADING_TOPICS = [
  {
    description:
      'Enter how many coins you want. You pay the lowest prices that sellers ask, and the coins are in your wallet right away.',
    icon: mdiCartOutline,
    title: 'Buy at the lowest price',
  },
  {
    description:
      'Enter how many coins to sell. They go to the buyer who offers the most, and the TNB is yours right away.',
    icon: mdiHandCoinOutline,
    title: 'Sell at the highest offer',
  },
  {
    description:
      'Name a price and your offer waits until somebody takes it. A trade always happens at the price of the seller, so a buyer who offered more gets the difference back.',
    icon: mdiTagOutline,
    title: 'Or set your own price',
  },
  {
    description:
      'A waiting offer holds what it may need: the coins of a sale, or the TNB of a purchase. Cancel it under Orders and everything it still holds comes back.',
    icon: mdiClockOutline,
    title: 'Open orders set coins aside',
  },
];

// What the wallet is and does
const WALLET_TOPICS = [
  {
    description:
      'Your wallet holds every currency you own. There is nothing to set up: the first coins you receive, buy or mint of a currency appear in it.',
    icon: mdiWalletOutline,
    title: 'One wallet, every currency',
  },
  {
    description:
      'What you hold is what you can spend plus what waits in your open orders. The wallet shows both, so nothing ever looks like it went missing.',
    icon: mdiFormatListBulleted,
    title: 'Available and in open orders',
  },
  {
    description:
      'Every change is listed with what caused it: coins sent and received, trades, minting, deposits and withdrawals.',
    icon: mdiHistory,
    title: 'Activity',
  },
  {
    description:
      'Coins are sent with a post or a comment, which everybody can see: who sent how much to whom, and the message that came with it.',
    icon: mdiBullhornOutline,
    title: 'Sending coins is public',
  },
];

const STEPS = [
  {
    description:
      'Choose a unique ticker symbol, upload a logo, and add a description. Your ticker is how people will identify your currency across the platform.',
    illustration: currencyCreation,
    illustrationAlt: 'Currency creation form with ticker, logo upload, and description fields',
    items: [
      'A ticker of up to 5 uppercase letters',
      'A 512 x 512 pixel logo',
      'An optional description of up to 500 characters',
    ],
    title: 'Create your currency',
  },
  {
    description:
      'Decide how many coins you want to create. You can mint more later. All minted coins go directly to your wallet.',
    illustration: coinsFlowingIntoWallet,
    illustrationAlt: 'Minting process with coins flowing into a wallet',
    items: [],
    title: 'Mint your coins',
  },
  {
    description: 'Now the fun begins! You can:',
    illustration: coinsBeingSent,
    illustrationAlt: 'Coins being sent to friends and trading on exchange',
    items: [
      'Send coins to friends and community members',
      'Offer your coins for sale, at the price you choose',
      'Watch as others buy and sell your coins',
    ],
    title: 'Distribute & trade',
  },
];

const LearnMore: SFC = ({className}) => {
  const [currencyModalIsOpen, toggleCurrencyModal] = useToggle(false);
  const requireAuthentication = useRequireAuthentication();

  const handleCreateCurrencyClick = () => {
    if (!requireAuthentication('create your own currency')) return;
    toggleCurrencyModal();
  };

  const renderExternalSteps = () => {
    return EXTERNAL_STEPS.map(({description, illustration, illustrationAlt, title}, index) => (
      <S.Step $isReversed={index % 2 === 1} key={title}>
        <S.StepCopy>
          <S.StepTitle>{title}</S.StepTitle>
          <S.Paragraph>{description}</S.Paragraph>
        </S.StepCopy>
        <S.Illustration alt={illustrationAlt} src={illustration} />
      </S.Step>
    ));
  };

  const renderFeatures = () => {
    return FEATURES.map(({description, icon, title}) => (
      <S.Feature key={title}>
        <S.FeatureIcon aria-hidden="true">
          <MdiIcon path={icon} size="24px" />
        </S.FeatureIcon>
        <div>
          <S.FeatureTitle>{title}</S.FeatureTitle>
          <S.FeatureDescription>{description}</S.FeatureDescription>
        </div>
      </S.Feature>
    ));
  };

  const renderTopics = (topics: typeof WALLET_TOPICS) => {
    return topics.map(({description, icon, title}) => (
      <S.Topic key={title}>
        <S.FeatureIcon aria-hidden="true">
          <MdiIcon path={icon} size="24px" />
        </S.FeatureIcon>
        <S.FeatureTitle>{title}</S.FeatureTitle>
        <S.FeatureDescription>{description}</S.FeatureDescription>
      </S.Topic>
    ));
  };

  const renderQuestions = () => {
    return QUESTIONS.map(({answer, question}, index) => (
      <S.Question key={question} open={index === 0}>
        <S.QuestionSummary>
          {question}
          <S.QuestionIcon aria-hidden="true" path={mdiChevronDown} size="22px" />
        </S.QuestionSummary>
        <S.Answer>{answer}</S.Answer>
      </S.Question>
    ));
  };

  const renderSteps = () => {
    return STEPS.map(({description, illustration, illustrationAlt, items, title}, index) => (
      <S.Step $isReversed={index % 2 === 1} key={title}>
        <S.StepCopy>
          <S.StepNumber>Step {index + 1}</S.StepNumber>
          <S.StepTitle>{title}</S.StepTitle>
          <S.Paragraph>{description}</S.Paragraph>
          {items.length > 0 && (
            <S.List>
              {items.map((item) => (
                <S.ListItem key={item}>{item}</S.ListItem>
              ))}
            </S.List>
          )}
        </S.StepCopy>
        <S.Illustration alt={illustrationAlt} src={illustration} />
      </S.Step>
    ));
  };

  return (
    <>
      <S.Container className={className}>
        <S.Content>
          <PageHeader
            art={BannerArtVariant.engraving}
            description="Launch a coin for your community, your project, or your next big idea. Mint it, share it with friends, and buy and sell it for TNB."
            eyebrow="Currencies, your wallet and trading, explained"
            title="Create your own currency."
          >
            <Link to="/currencies/home">Browse currencies</Link>
          </PageHeader>

          <S.Contents aria-label="On this page">
            <a href="#guide-currency">Creating a currency</a>
            <a href="#guide-wallet">Your wallet</a>
            <a href="#guide-trading">Buying and selling</a>
            <a href="#guide-external">Deposits and withdrawals</a>
            <a href="#guide-questions">Questions</a>
          </S.Contents>

          <S.Intro aria-labelledby="possibilities-heading">
            <S.IntroCopy>
              <S.SectionLabel>The possibilities</S.SectionLabel>
              <S.SectionTitle id="possibilities-heading">What can you do with your currency?</S.SectionTitle>
              <S.Paragraph>
                Creating your own currency opens up endless possibilities. Here's what you can do once you've created
                yours:
              </S.Paragraph>
              <S.Features>{renderFeatures()}</S.Features>
            </S.IntroCopy>
            <S.Illustration
              alt="Currency creation, minting coins, sending to friends, and trading"
              src={sendingCoinsToFriend}
            />
          </S.Intro>

          <S.Section aria-labelledby="how-it-works-heading" id="guide-currency">
            <S.SectionHeading>
              <S.SectionLabel>How it works</S.SectionLabel>
              <S.SectionTitle id="how-it-works-heading">As easy as 1-2-3.</S.SectionTitle>
              <S.Paragraph>Follow these simple steps to create and use your own currency.</S.Paragraph>
            </S.SectionHeading>
            <S.Steps>{renderSteps()}</S.Steps>
          </S.Section>

          <S.Section aria-labelledby="wallet-heading" id="guide-wallet">
            <S.SectionHeading>
              <S.SectionLabel>Your wallet</S.SectionLabel>
              <S.SectionTitle id="wallet-heading">Everything you hold, in one place.</S.SectionTitle>
              <S.Paragraph>
                The <Link to="/wallets/home">wallet</Link> shows your coins, what they are worth and everything that
                happened to them.
              </S.Paragraph>
            </S.SectionHeading>
            <S.Topics>{renderTopics(WALLET_TOPICS)}</S.Topics>
          </S.Section>

          <S.Section aria-labelledby="trading-heading" id="guide-trading">
            <S.SectionHeading>
              <S.SectionLabel>Buying and selling</S.SectionLabel>
              <S.SectionTitle id="trading-heading">Trade on the page of the currency.</S.SectionTitle>
              <S.Paragraph>
                Open any <Link to="/currencies/home">currency</Link> to buy or sell it for TNB. There is no separate
                exchange to learn.
              </S.Paragraph>
            </S.SectionHeading>
            <S.Topics>{renderTopics(TRADING_TOPICS)}</S.Topics>
          </S.Section>

          <S.Section aria-labelledby="external-heading" id="guide-external">
            <S.SectionHeading>
              <S.SectionLabel>External currencies</S.SectionLabel>
              <S.SectionTitle id="external-heading">Deposits and withdrawals.</S.SectionTitle>
              <S.Paragraph>
                Most currencies live only on thenewboston. A few also run on a network of their own, and their coins can
                be moved in and out. The page of such a currency names its network.
              </S.Paragraph>
            </S.SectionHeading>
            <S.Steps>{renderExternalSteps()}</S.Steps>
          </S.Section>

          <S.Faq aria-labelledby="questions-heading" id="guide-questions">
            <S.FaqCopy>
              <S.SectionLabel>Good to know</S.SectionLabel>
              <S.SectionTitle id="questions-heading">Frequently asked questions</S.SectionTitle>
              <S.Paragraph>The details worth knowing about currencies, your wallet and trading.</S.Paragraph>
            </S.FaqCopy>
            <S.Questions>{renderQuestions()}</S.Questions>
          </S.Faq>

          <S.CallToAction>
            <BannerArt variant={BannerArtVariant.ribbon} />
            <S.CallToActionCopy>
              <S.CallToActionTitle>Ready to launch your currency?</S.CallToActionTitle>
              <S.CallToActionDescription>All it takes is a ticker, a logo, and a minute.</S.CallToActionDescription>
            </S.CallToActionCopy>
            <S.CallToActionButton onClick={handleCreateCurrencyClick} type="button">
              Create Currency
            </S.CallToActionButton>
          </S.CallToAction>
        </S.Content>
      </S.Container>
      {currencyModalIsOpen ? <CurrencyModal close={toggleCurrencyModal} /> : null}
    </>
  );
};

export default LearnMore;
