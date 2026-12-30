"use client";

import { useState } from "react";
import { profitColor } from "@/app/colors";
import RailList, { RailItem } from "@/components/elements/RailList";
import StatStrip from "@/components/elements/StatStrip";
import TileHeader from "@/components/elements/TileHeader";
import { currencyFormat, profitPercentageOrDash, walletName } from "@/utils/Formatter";
import AllWalletsDetail from "./AllWalletsDetail";
import { assetTypeColors, colorAt, ColoredProfitRow, overallProfit, ProfitAmount, profitRow, totalRow, yearToYearProfit } from "./figures";
import styles from "./page.module.css";
import { useInvestmentsData } from "./useInvestmentsData";
import { useWallets } from "./useWallets";
import WalletDetail from "./WalletDetail";

// the rail item of all wallets; no wallet label is empty
const ALL_WALLETS = "";

const amountWithPercent = (profit: ProfitAmount | null) =>
  profit ? `${currencyFormat(profit.amount)} (${profit.percent.toFixed(1)}%)` : "no data";

export default function Investments() {
  const [selectedWallet, setSelectedWallet] = useState(ALL_WALLETS);
  const [selectedInvestmentId, setSelectedInvestmentId] = useState<string | undefined>(undefined);

  const { wallets } = useWallets();
  const data = useInvestmentsData(selectedWallet, selectedInvestmentId);
  const isAllWallets = selectedWallet === ALL_WALLETS;

  const walletNames = wallets?.wallets ?? [];
  const perWallet = (data.depositedVsValuePerWallet ?? []).map(item => profitRow(walletName(item.wallet), item));
  // wallet colours follow the rail order, money without a wallet comes after the wallets
  const walletRows: ColoredProfitRow[] = [...walletNames, walletName(null)].flatMap((name, index) =>
    perWallet.filter(row => row.label === name).map(row => ({ ...row, color: colorAt(index) })));

  const typeColor = assetTypeColors([
    ...(data.depositedVsValue ?? []).map(item => item.type),
    ...(data.investmentTypeDistributionPerWallet?.data ?? []).map(item => item.type),
    ...Object.values(data.depositedVsValueHistoryByTypePerWallet?.wallets ?? {}).flatMap(Object.keys),
  ]);

  // All wallets leaves out investments excluded from Wealth, as the top figures do; a wallet counts everything in it
  const allWallets = totalRow((data.depositedVsValue ?? []).map(item => profitRow(item.type, item)));
  const isLoadingCurrent = isAllWallets ? data.isFetchingDepositedVsValue : data.isFetchingDepositedVsValuePerWallet;
  // a wallet with nothing but savings accounts has no row
  const current = isAllWallets
    ? allWallets
    : walletRows.find(row => row.label === selectedWallet) ?? profitRow(selectedWallet, { deposited: 0, value: 0 });
  const timeWeightedReturn = isAllWallets ? data.timeWeightedReturn?.overall : data.timeWeightedReturn?.wallets?.[selectedWallet];

  const loading = (isFetching: boolean, value: string) => isFetching ? "Loading..." : value;
  const profit = overallProfit(data.depositedVsValueHistory);
  const yearly = yearToYearProfit(data.depositedVsValueHistory);

  const railItem = (key: string, title: string, row: { value: number; profit: number; share: number | null } | undefined, isLoading: boolean, dotColor?: string): RailItem => ({
    key,
    title,
    dotColor,
    value: isLoading ? "…" : currencyFormat(row?.value ?? 0),
    secondary: isLoading ? "" : profitPercentageOrDash(row?.share ?? null),
    secondaryColor: profitColor(row?.profit),
  });
  const railItems = [
    railItem(ALL_WALLETS, "All wallets", allWallets, data.isFetchingDepositedVsValue),
    // the dots are the legend of the wallets pie, so they are only shown next to it
    ...walletNames.map((name, index) =>
      railItem(name, name, walletRows.find(row => row.label === name), data.isFetchingDepositedVsValuePerWallet,
        isAllWallets ? colorAt(index) : undefined)),
  ];

  function selectWallet(wallet: string) {
    setSelectedWallet(wallet);
    setSelectedInvestmentId(undefined);
  }

  return (
    <main className="mainContainer">
      <div className="gridItem span4Columns">
        <h1>Investments</h1>
        <p>View a summary of all your investments—bonds, ETFs, stocks, gold, savings accounts, and wallets—in one place.</p>
      </div>

      <div className="gridItem span4Columns">
        <StatStrip stats={[
          { label: "Total Investments", value: loading(data.isFetchingInvIndicators, currencyFormat(data.indicators?.totalInvestments)) },
          { label: "Total Profit (all time)", value: amountWithPercent(profit), color: profitColor(profit?.amount) },
          { label: "Total Profit (year-to-year)", value: amountWithPercent(yearly), color: profitColor(yearly?.amount) },
          { label: "Time-weighted return (all time)", value: loading(data.isFetchingTimeWeightedReturn, profitPercentageOrDash(data.timeWeightedReturn?.overall ?? null)) },
        ]} />
      </div>

      <div className={`gridItem span4Columns ${styles.masterDetail}`}>
        <div>
          <TileHeader headline="Wallets" subHeadline="Pick one to see its details." />
          <RailList items={railItems} selectedKey={selectedWallet} onSelect={selectWallet} />
        </div>

        <div>
          <TileHeader
            headline={isAllWallets ? "All wallets" : selectedWallet}
            subHeadline={isAllWallets ? "Every wallet together, without savings accounts and investments excluded from Wealth." : `The '${selectedWallet}' wallet, without savings accounts.`}
          />
          <div className="mainContainer">
            <div className="gridItem span4Columns">
              <StatStrip stats={[
                { label: "Current value", value: loading(isLoadingCurrent, currencyFormat(current.value)) },
                { label: "Deposited", value: loading(isLoadingCurrent, currencyFormat(current.deposited)) },
                { label: "Profit", value: loading(isLoadingCurrent, `${currencyFormat(current.profit)} (${profitPercentageOrDash(current.share)})`), color: profitColor(current.profit) },
                { label: "Time-weighted return", value: loading(data.isFetchingTimeWeightedReturn, profitPercentageOrDash(timeWeightedReturn ?? null)) },
              ]} />
            </div>

            {isAllWallets
              ? <AllWalletsDetail
                  wallets={walletRows}
                  isLoadingWallets={data.isFetchingDepositedVsValuePerWallet}
                  types={data.depositedVsValue}
                  isLoadingTypes={data.isFetchingDepositedVsValue}
                  history={data.depositedVsValueHistory}
                  isLoadingHistory={data.isFetchingDepositedVsValueHistory}
                  typeColor={typeColor}
                />
              // the key resets the history toggles and the event modal of the previous wallet
              : <WalletDetail
                  key={selectedWallet}
                  wallet={selectedWallet}
                  typeDistribution={data.investmentTypeDistributionPerWallet?.data ?? []}
                  isLoadingTypeDistribution={data.isFetchingInvestmentTypeDistributionPerWallet}
                  history={data.depositedVsValueHistoryByTypePerWallet}
                  isLoadingHistory={data.isFetchingDepositedVsValueHistoryByTypePerWallet}
                  typeColor={typeColor}
                  investments={data.investmentsInWallet}
                  walletProfit={data.walletProfit}
                  isLoadingInvestments={data.isFetchingInvestmentsInWallet || data.isFetchingWalletProfit}
                  selectedInvestmentId={selectedInvestmentId}
                  onSelectInvestment={setSelectedInvestmentId}
                  // the hook keeps the last fetched ones when nothing is selected
                  transactions={selectedInvestmentId ? data.investmentTransactions : undefined}
                  isLoadingTransactions={data.isFetchingInvestmentTransactions}
                />}
          </div>
        </div>
      </div>
    </main>
  );
}
