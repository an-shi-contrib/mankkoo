import dynamic from "next/dynamic";
import type { PieChartData } from "@/components/charts/Piechart";
import Loader from "@/components/elements/Loader";
import styles from "./page.module.css";

const PieChart = dynamic(() => import("@/components/charts/Piechart"), { ssr: false });
const Table = dynamic(() => import("@/components/charts/Table"), { ssr: false });

interface ListWithPieProps {
  pie: PieChartData;
  // of the pie slices, in the order of its data, matching the colour dots of the table
  colors: string[];
  // header row included, the first column holding the colour dots
  data: string[][];
  boldLastRow?: boolean;
  isLoading: boolean;
  pieSize?: number;
}

export default function ListWithPie({ pie, colors, data, boldLastRow = false, isLoading, pieSize }: ListWithPieProps) {
  if (isLoading) return <Loader />;
  return (
    <div className={styles.listWithPie}>
      <PieChart input={pie} colors={colors} size={pieSize} />
      <div className={styles.tableSide}>
        <Table data={data} hasHeader hasRowNumber={false} boldLastRow={boldLastRow} />
      </div>
    </div>
  );
}
