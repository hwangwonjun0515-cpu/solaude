import { PASSENGER_COLUMNS, PassengerTable } from "../_components/passenger-table";

// 학습 데이터(891명) 카드를 누르면 오는 train.csv 목록 페이지
export default function TitanicTrainPage() {
  return <PassengerTable title="학습 데이터" description="train.csv 승객 목록" columns={PASSENGER_COLUMNS} />;
}
