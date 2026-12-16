import { FileUpload } from "./_components/file-upload";

// 피처작업 화면: 고정된 제목은 Server Component, 파일 고르기·업로드는 FileUpload(Client Component)
export default function FeaturePage() {
  return (
    <main className="flex flex-1 flex-col gap-6">
      <header className="flex flex-col gap-1 border-b pb-4">
        <h2 className="text-xl font-bold">피처작업</h2>
        <p className="text-sm text-muted-foreground">
          피처 엔지니어링에 쓸 csv·xls·xlsx 파일을 올리면 행·열 수와 열별 결측치, 앞부분 미리보기를 보여 줍니다.
        </p>
      </header>
      <FileUpload />
    </main>
  );
}
