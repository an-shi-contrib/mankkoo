import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import {
  DepositedVsValueHistoryByTypePerWallet, InvestmentStreamResponse, InvestmentTransaction,
  InvestmentTypesDistributionPerWalletItem, ProfitFigures, WalletProfitResponse,
} from "@/api/InvestmentsPageResponses";
import { dotCell } from "@/components/charts/Table";
import Button from "@/components/elements/Button";
import InvestmentEventModal from "@/components/elements/InvestmentEventModal";
import Loader from "@/components/elements/Loader";
import TileHeader from "@/components/elements/TileHeader";
import { currencyFormat, percentage, profitPercentageOrDash } from "@/utils/Formatter";
import HistoryTile from "./HistoryTile";
import ListWithPie from "./ListWithPie";
import styles from "./page.module.css";

const Table = dynamic(() => import("@/components/charts/Table"), { ssr: false });

// a savings account has no Deposited and shows a dash until interest is recorded
const moneyOrDash = (value: number | null) => value === null ? "—" : currencyFormat(value);

interface WalletDetailProps {
  wallet: string;
  typeDistribution: InvestmentTypesDistributionPerWalletItem[];
  isLoadingTypeDistribution: boolean;
  history?: DepositedVsValueHistoryByTypePerWallet;
  isLoadingHistory: boolean;
  typeColor: (type: string) => string;
  investments?: InvestmentStreamResponse[];
  walletProfit?: WalletProfitResponse;
  isLoadingInvestments: boolean;
  selectedInvestmentId?: string;
  onSelectInvestment: (id: string) => void;
  transactions?: InvestmentTransaction[];
  isLoadingTransactions: boolean;
}

export default function WalletDetail({
  wallet, typeDistribution, isLoadingTypeDistribution, history, isLoadingHistory, typeColor,
  investments, walletProfit, isLoadingInvestments, selectedInvestmentId, onSelectInvestment,
  transactions, isLoadingTransactions,
}: WalletDetailProps) {
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  const types = typeDistribution.filter(item => item.wallet === wallet);

  const profitCells = (label: string, figures: ProfitFigures) => [
    label, "",
    currencyFormat(figures.deposited), currencyFormat(figures.value), currencyFormat(figures.profit),
    profitPercentageOrDash(figures.profitPercentage),
  ];
  const investmentsData = [
    ["Name", "Type", "Deposited", "Current Value", "Profit", "Profit %"],
    ...(investments ?? []).map(inv => [
      inv.name, inv.subtype,
      moneyOrDash(inv.deposited), currencyFormat(inv.balance), moneyOrDash(inv.profit), profitPercentageOrDash(inv.profitPercentage),
    ]),
    ...(walletProfit?.closed ? [profitCells("Closed investments", walletProfit.closed)] : []),
    ...(walletProfit ? [profitCells("Total", walletProfit.total)] : []),
  ];
  // the closed investments and total rows have an empty id, so that clicking them selects nothing
  const investmentsRowIds = [
    ...(investments ?? []).map(inv => inv.id),
    ...(walletProfit?.closed ? [""] : []),
    ...(walletProfit ? [""] : []),
  ];

  const selectedInvestment = investments?.find(inv => inv.id === selectedInvestmentId);
  const canAcceptEvents = !!selectedInvestment && ["ETF", "treasury_bonds", "gold"].includes(selectedInvestment.subtype);
  const isGold = selectedInvestment?.subtype === "gold";

  const formatPrice = useCallback((value?: number | null) => {
    if (value === null || value === undefined) return '';
    return value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }, []);

  const formatUnits = useCallback((value?: number | null) => {
    if (value === null || value === undefined) return '';
    const formatted = value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    if (value >= 1000 && value < 10000) {
      return formatted.replace(/\u00A0/g, ' ');
    }
    return formatted;
  }, []);

  const transactionsData = [
    ["Date", "Event Type", isGold ? "Weight (g)" : "Units", isGold ? "Price/g (PLN)" : "Price/Unit", "Total Value", "Balance", "Comment"],
    ...(transactions ?? []).map(t => [
      t.occuredAt,
      t.eventType,
      formatUnits(t.unitsCount),
      formatPrice(t.pricePerUnit),
      formatPrice(t.totalValue),
      formatPrice(t.balance),
      t.comment ?? ''
    ]),
  ];

  return (
    <>
      <HistoryTile dates={history?.dates ?? []} series={history?.wallets?.[wallet] ?? {}} colorFor={typeColor} isLoading={isLoadingHistory} />

      <div className={`gridItem span2Columns ${styles.halfWidth}`}>
        <TileHeader headline="Diversification" subHeadline="Wallet composition by asset type" />
        <ListWithPie
          pieSize={0.75}
          pie={{ labels: types.map(item => item.type), data: types.map(item => item.total) }}
          colors={types.map(item => typeColor(item.type))}
          data={[
            ["", "Type", "Total", "Percentage"],
            ...types.map(item => [dotCell(typeColor(item.type)), item.type, currencyFormat(item.total), percentage(item.percentage)]),
          ]}
          isLoading={isLoadingTypeDistribution}
        />
      </div>

      <div className={`gridItem span2Columns ${styles.halfWidth}`}>
        <TileHeader headline="Investments" subHeadline="Active investments with their Profit. The total covers every investment of the wallet, but not savings accounts." />
        {isLoadingInvestments ? <Loader /> :
          <div className={styles.tableSide}>
            <Table data={investmentsData}
              hasHeader
              hasRowNumber={false}
              // the last row is the wallet total, once it is loaded
              boldLastRow={!!walletProfit}
              rowIds={investmentsRowIds}
              selectedRowId={selectedInvestmentId}
              onRowClick={id => { if (id) onSelectInvestment(id); }}
            />
          </div>
        }
      </div>

      <div className="gridItem span4Columns">
        <TileHeader
          headline="Transactions"
          subHeadline={`Log of all transactions for the selected investment${selectedInvestment ? `: ${selectedInvestment.name}` : ''}.`}
          headlineElement={canAcceptEvents ? (
            <Button onClick={() => setIsEventModalOpen(true)}>Add Transaction</Button>
          ) : undefined}
        />
        {isLoadingTransactions ? <Loader /> :
          <Table hasHeader style={{ width: "90%" }} boldLastRow={false} data={transactionsData} />
        }
      </div>

      <InvestmentEventModal
        isOpen={isEventModalOpen && canAcceptEvents}
        onClose={() => setIsEventModalOpen(false)}
        selectedStream={canAcceptEvents ? selectedInvestment : undefined}
        onEventCreated={() => {
          window.location.reload();
        }}
      />
    </>
  );
}
