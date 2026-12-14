import { PASSENGER_COLUMNS, PassengerTable } from "../_components/passenger-table";

// 학습 데이터 생존자(342명) 카드를 누르면 오는 생존자 목록 페이지
export default function TitanicSurvivorPage() {
  return <PassengerTable title="학습 데이터 생존자" description="train.csv 생존자 목록" columns={PASSENGER_COLUMNS} />;
}
