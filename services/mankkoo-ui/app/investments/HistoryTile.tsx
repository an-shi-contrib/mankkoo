import dynamic from "next/dynamic";
import { DepositedVsValueSeries } from "@/api/InvestmentsPageResponses";
import EmptyState from "@/components/elements/EmptyState";
import Loader from "@/components/elements/Loader";
import TileHeader from "@/components/elements/TileHeader";

const DepositedVsValueLineChart = dynamic(() => import("@/components/charts/DepositedVsValueLineChart"), { ssr: false });

interface HistoryTileProps {
  dates: string[];
  series: Record<string, DepositedVsValueSeries>;
  colorFor: (key: string) => string;
  isLoading: boolean;
}

export default function HistoryTile({ dates, series, colorFor, isLoading }: HistoryTileProps) {
  return (
    <div className="gridItem span4Columns">
      <TileHeader headline="History" subHeadline="Deposited vs market value over time, by investment type." />
      {isLoading
        ? <Loader />
        : dates.length > 0 && Object.keys(series).length > 0
          ? <DepositedVsValueLineChart dates={dates} series={series} colorFor={colorFor} />
          : <EmptyState />}
    </div>
  );
}
