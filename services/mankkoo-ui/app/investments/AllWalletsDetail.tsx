import { DepositedVsValueHistory, DepositedVsValueItem } from "@/api/InvestmentsPageResponses";
import { dotCell } from "@/components/charts/Table";
import TileHeader from "@/components/elements/TileHeader";
import { currencyFormat, profitPercentageOrDash } from "@/utils/Formatter";
import { ColoredProfitRow, profitRow, ProfitRow, totalRow } from "./figures";
import HistoryTile from "./HistoryTile";
import ListWithPie from "./ListWithPie";

interface AllWalletsDetailProps {
  // in the order of the rail
  wallets: ColoredProfitRow[];
  isLoadingWallets: boolean;
  types?: DepositedVsValueItem[];
  isLoadingTypes: boolean;
  history?: DepositedVsValueHistory;
  isLoadingHistory: boolean;
  typeColor: (type: string) => string;
}

function profitTable(label: string, rows: ColoredProfitRow[]): string[][] {
  const header = ["", label, "Deposited", "Current Value", "Profit", "Profit %"];
  if (rows.length === 0) return [header];
  const cells = (dot: string, row: ProfitRow) => [
    dot, row.label, currencyFormat(row.deposited), currencyFormat(row.value), currencyFormat(row.profit), profitPercentageOrDash(row.share),
  ];
  return [header, ...rows.map(row => cells(dotCell(row.color), row)), cells("", totalRow(rows))];
}

export default function AllWalletsDetail({ wallets, isLoadingWallets, types, isLoadingTypes, history, isLoadingHistory, typeColor }: AllWalletsDetailProps) {
  const typeRows = (types ?? []).map(item => ({ ...profitRow(item.type, item), color: typeColor(item.type) }));

  return (
    <>
      <HistoryTile dates={history?.dates ?? []} series={history?.types ?? {}} colorFor={typeColor} isLoading={isLoadingHistory} />

      <div className="gridItem span4Columns">
        <TileHeader headline="Wallets" subHeadline="Profit by Wallet: deposited vs current market value. The colours match the list of wallets. Each wallet counts everything in it, also investments excluded from Wealth." />
        <ListWithPie
          pie={{ labels: wallets.map(row => row.label), data: wallets.map(row => row.value) }}
          colors={wallets.map(row => row.color)}
          data={profitTable("Wallet", wallets)}
          boldLastRow={wallets.length > 0}
          isLoading={isLoadingWallets}
        />
      </div>

      <div className="gridItem span4Columns">
        <TileHeader headline="Asset types" subHeadline="Deposited vs current market value for each investment type." />
        <ListWithPie
          pie={{ labels: typeRows.map(row => row.label), data: typeRows.map(row => row.value) }}
          colors={typeRows.map(row => row.color)}
          data={profitTable("Type", typeRows)}
          boldLastRow={typeRows.length > 0}
          isLoading={isLoadingTypes}
        />
      </div>
    </>
  );
}
