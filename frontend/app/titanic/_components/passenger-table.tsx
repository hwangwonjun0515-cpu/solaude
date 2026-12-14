import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// train.csv 스키마를 한글로 옮긴 테이블 헤더. key는 나중에 백엔드 응답 필드(snake_case)와 맞출 이름
export const PASSENGER_COLUMNS = [
  { key: "passenger_id", label: "승객 번호" },
  { key: "survived", label: "생존 여부" },
  { key: "pclass", label: "객실 등급" },
  { key: "name", label: "이름" },
  { key: "gender", label: "성별" },
  { key: "age", label: "나이" },
  { key: "sib_sp", label: "형제자매·배우자 수" },
  { key: "parch", label: "부모·자녀 수" },
  { key: "ticket", label: "티켓 번호" },
  { key: "fare", label: "운임" },
  { key: "cabin", label: "객실 번호" },
  { key: "embarked", label: "탑승 항구" },
] as const;

type PassengerTableProps = {
  title: string;
  description: string;
  columns: readonly (typeof PASSENGER_COLUMNS)[number][];
};

// 승객 목록 테이블: 지금은 헤더만 있고, 바디는 나중에 백엔드 데이터로 채운다
export function PassengerTable({ title, description, columns }: PassengerTableProps) {
  return (
    <main className="flex flex-1 flex-col gap-4">
      <header>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map(({ key, label }) => (
                <TableHead key={key}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody />
        </Table>
      </div>
    </main>
  );
}
