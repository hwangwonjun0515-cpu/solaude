import { PASSENGER_COLUMNS, PassengerTable } from "../_components/passenger-table";

// test.csv에는 생존 여부(Survived) 열이 없어서 빼고 보여 준다
const TEST_COLUMNS = PASSENGER_COLUMNS.filter(({ key }) => key !== "survived");

// 테스트 데이터(418명) 카드를 누르면 오는 test.csv 목록 페이지
export default function TitanicTestPage() {
  return <PassengerTable title="테스트 데이터" description="test.csv 승객 목록" columns={TEST_COLUMNS} />;
}
