import { useGetHttp } from "@/hooks/useHttp";
import { InvetsmentsIndicatorsResponse, InvestmentStreamResponse, InvestmentTypesDistributionPerWalletsResponse, InvestmentTransaction, DepositedVsValueHistory, DepositedVsValueHistoryByTypePerWallet, DepositedVsValueItem, DepositedVsValuePerWalletItem, WalletProfitResponse, TimeWeightedReturnResponse } from "@/api/InvestmentsPageResponses";

export function useInvestmentsData(selectedWallet: string, selectedInvestmentId: string | undefined) {
  const {
    isFetching: isFetchingInvIndicators,
    fetchedData: indicators,
  } = useGetHttp<InvetsmentsIndicatorsResponse>("/investments/indicators");

  const {
    fetchedData: investmentsInWallet,
    isFetching: isFetchingInvestmentsInWallet,
  } = useGetHttp<InvestmentStreamResponse[]>(`/investments?wallet=${selectedWallet}&active=true`, !!selectedWallet);

  const {
    fetchedData: walletProfit,
    isFetching: isFetchingWalletProfit,
  } = useGetHttp<WalletProfitResponse>(`/investments/profit?wallet=${selectedWallet}`, !!selectedWallet);

  const {
    fetchedData: timeWeightedReturn,
    isFetching: isFetchingTimeWeightedReturn,
  } = useGetHttp<TimeWeightedReturnResponse>('/investments/twr');

  const {
    fetchedData: investmentTypeDistributionPerWallet,
    isFetching: isFetchingInvestmentTypeDistributionPerWallet,
  } = useGetHttp<InvestmentTypesDistributionPerWalletsResponse>('/admin/views/investment-types-distribution-per-wallet');

  const {
    fetchedData: investmentTransactions,
    isFetching: isFetchingInvestmentTransactions
  } = useGetHttp<InvestmentTransaction[]>(
    `/investments/transactions/${selectedInvestmentId ?? ""}`,
    !!selectedInvestmentId
  );

  const {
    isFetching: isFetchingDepositedVsValue,
    fetchedData: depositedVsValue,
  } = useGetHttp<DepositedVsValueItem[]>('/investments/deposited-vs-value');

  const {
    isFetching: isFetchingDepositedVsValuePerWallet,
    fetchedData: depositedVsValuePerWallet,
  } = useGetHttp<DepositedVsValuePerWalletItem[]>('/investments/deposited-vs-value/per-wallet');

  const {
    isFetching: isFetchingDepositedVsValueHistory,
    fetchedData: depositedVsValueHistory,
  } = useGetHttp<DepositedVsValueHistory>('/investments/deposited-vs-value/history');

  const {
    isFetching: isFetchingDepositedVsValueHistoryByTypePerWallet,
    fetchedData: depositedVsValueHistoryByTypePerWallet,
  } = useGetHttp<DepositedVsValueHistoryByTypePerWallet>('/investments/deposited-vs-value/history/by-type-per-wallet');

  return {
    isFetchingInvIndicators,
    indicators,
    investmentsInWallet,
    isFetchingInvestmentsInWallet,
    walletProfit,
    isFetchingWalletProfit,
    timeWeightedReturn,
    isFetchingTimeWeightedReturn,
    investmentTypeDistributionPerWallet,
    isFetchingInvestmentTypeDistributionPerWallet,
    investmentTransactions,
    isFetchingInvestmentTransactions,
    isFetchingDepositedVsValue,
    depositedVsValue,
    isFetchingDepositedVsValuePerWallet,
    depositedVsValuePerWallet,
    isFetchingDepositedVsValueHistory,
    depositedVsValueHistory,
    isFetchingDepositedVsValueHistoryByTypePerWallet,
    depositedVsValueHistoryByTypePerWallet,
  };
}
